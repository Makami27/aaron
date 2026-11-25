// Checkout: the happy path and the simple refusals.
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { app } from '../src/app.js';
import { checkoutBody, createProduct, emptyDatabase, postCheckout } from './helpers.js';

describe('checkout', () => {
  let product;

  beforeEach(async () => {
    await emptyDatabase();
    product = await createProduct({ stock: 2 });
  });

  test('creates a pending order and returns the Paystack page', async () => {
    const body = checkoutBody([{ productId: product.id, quantity: 2 }]);
    const response = await postCheckout(body);
    expect(response.status).toBe(201);
    expect(response.body.authorizationUrl).toContain(response.body.reference);

    const order = await request(app).get(`/api/orders/${response.body.reference}`);
    expect(order.body.order).toMatchObject({ status: 'pending', totalKobo: 2 * product.priceKobo });
  });

  test('does not show contact details on the order page', async () => {
    const { body } = await postCheckout(checkoutBody([{ productId: product.id, quantity: 1 }]));
    const order = await request(app).get(`/api/orders/${body.reference}`);
    expect(JSON.stringify(order.body)).not.toContain('ada@example.com');
  });

  test('refuses more units than there are', async () => {
    const lastOne = await createProduct({ slug: 'last-one', stock: 1 });
    const response = await postCheckout(checkoutBody([{ productId: lastOne.id, quantity: 2 }]));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SOLD_OUT');
  });

  test('refuses bad input', async () => {
    const empty = await postCheckout(checkoutBody([]));
    expect(empty.status).toBe(400);
    const negative = await postCheckout(checkoutBody([{ productId: product.id, quantity: -1 }]));
    expect(negative.status).toBe(400);
  });

  test('says so when Paystack does not answer', async () => {
    const body = checkoutBody([{ productId: product.id, quantity: 1 }]);
    body.customer.email = 'paystack-down@example.com';
    const response = await postCheckout(body);
    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe('PAYMENT_UNAVAILABLE');
  });
});
