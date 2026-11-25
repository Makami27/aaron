// The webhook: what it accepts, what it refuses, and that nothing else can confirm a payment.
import { createHmac } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { app } from '../src/app.js';
import * as helpers from './helpers.js';

const { checkoutBody, createProduct, emptyDatabase, paidEvent, postCheckout, postWebhook } =
  helpers;
const { readOrderStatus, readStock } = helpers;

describe('paystack webhook', () => {
  let product;
  let reference;

  beforeEach(async () => {
    await emptyDatabase();
    product = await createProduct({ stock: 3 });
    const { body } = await postCheckout(checkoutBody([{ productId: product.id, quantity: 1 }]));
    reference = body.reference;
  });

  test('a genuine payment marks the order paid and takes the stock', async () => {
    const response = await postWebhook(paidEvent({ reference, amount: product.priceKobo }));
    expect(response.status).toBe(200);
    expect(await readOrderStatus(reference)).toBe('paid');
    expect(await readStock(product.id)).toBe(2);
  });

  test('a forged signature changes nothing', async () => {
    const event = paidEvent({ reference, amount: product.priceKobo });
    const response = await postWebhook(event, { 'x-paystack-signature': 'a'.repeat(128) });
    expect(response.status).toBe(401);
    expect(await readOrderStatus(reference)).toBe('pending');
  });

  test('a missing signature changes nothing', async () => {
    const response = await postWebhook(paidEvent({ reference, amount: product.priceKobo }), {});
    expect(response.status).toBe(401);
    expect(await readOrderStatus(reference)).toBe('pending');
  });

  test('a body changed after signing is refused', async () => {
    const signed = JSON.stringify(paidEvent({ reference, amount: 1 }));
    const signature = createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
      .update(signed)
      .digest('hex');
    const changed = paidEvent({ reference, amount: product.priceKobo });
    const response = await postWebhook(changed, { 'x-paystack-signature': signature });
    expect(response.status).toBe(401);
  });

  test('coming back from Paystack does not mark the order paid', async () => {
    await request(app).get(`/api/orders/${reference}?reference=${reference}&trxref=${reference}`);
    expect(await readOrderStatus(reference)).toBe('pending');
  });

  test('other events and unknown references are accepted and ignored', async () => {
    const other = { event: 'transfer.success', data: { id: 1, reference } };
    expect((await postWebhook(other)).status).toBe(200);
    const unknown = paidEvent({ reference: 'aaron-nobody', amount: 100 });
    expect((await postWebhook(unknown)).status).toBe(200);
    expect(await readOrderStatus(reference)).toBe('pending');
  });

  describe('newer Paystack-Signature header', () => {
    const signNew = (event, timestamp, secret = process.env.PAYSTACK_WEBHOOK_SECRET) => {
      const signature = createHmac('sha512', secret)
        .update(`${timestamp}.${JSON.stringify(event)}`)
        .digest('hex');
      return { 'paystack-signature': `t=${timestamp},v1=${signature}` };
    };
    const now = () => Math.floor(Date.now() / 1000);

    test('is accepted when the webhook secret matches', async () => {
      const event = paidEvent({ reference, amount: product.priceKobo });
      expect((await postWebhook(event, signNew(event, now()))).status).toBe(200);
      expect(await readOrderStatus(reference)).toBe('paid');
    });

    test('is refused with the wrong secret', async () => {
      const event = paidEvent({ reference, amount: product.priceKobo });
      expect((await postWebhook(event, signNew(event, now(), 'wrong'))).status).toBe(401);
    });

    test('is refused when it is old', async () => {
      const event = paidEvent({ reference, amount: product.priceKobo });
      expect((await postWebhook(event, signNew(event, now() - 3600))).status).toBe(401);
    });
  });
});
