// Stock holds: they count, they end, and a shopper can't block themselves.
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { app } from '../src/app.js';
import * as helpers from './helpers.js';

const { checkoutBody, createProduct, emptyDatabase, expireHold, postCheckout } = helpers;
const { readOrderStatus, readStock } = helpers;

async function readAvailable(slug) {
  const response = await request(app).get(`/api/products/${slug}`);
  return response.body.product.available;
}

describe('stock holds', () => {
  let watch;
  let body;

  beforeEach(async () => {
    await emptyDatabase();
    await helpers.warmUpPool();
    watch = await createProduct({ stock: 1 });
    body = checkoutBody([{ productId: watch.id, quantity: 1 }]);
  });

  test('a hold lowers what others can buy but not the real stock', async () => {
    await postCheckout(body);
    expect(await readAvailable(watch.slug)).toBe(0);
    expect(await readStock(watch.id)).toBe(1);
  });

  test('an expired hold gives the watch back by itself', async () => {
    const first = await postCheckout(body);
    await expireHold(first.body.reference);
    expect(await readAvailable(watch.slug)).toBe(1);
    expect(await readOrderStatus(first.body.reference)).toBe('expired');
    const second = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    expect(second.status).toBe(201);
  });

  test('a double click gives one order, not two', async () => {
    await helpers.setStock(watch.id, 5);
    const responses = await Promise.all([postCheckout(body), postCheckout(body)]);
    const created = responses.filter(({ status }) => status === 201);
    const references = new Set(created.map((response) => response.body.reference));
    expect(references.size).toBe(1);
    // The other click either gets the same page or is told to wait. It must never crash.
    expect(responses.every(({ status }) => status === 201 || status === 409)).toBe(true);
  });

  test('sending the same checkout again returns the same payment page', async () => {
    const first = await postCheckout(body);
    const second = await postCheckout(body);
    expect(second.body).toEqual(first.body);
  });

  test('changing the bag replaces the old hold', async () => {
    const first = await postCheckout(body);
    const corrected = { ...body, customer: { ...body.customer, city: 'Abuja' } };
    const second = await postCheckout(corrected);
    expect(second.status).toBe(201);
    expect(second.body.reference).not.toBe(first.body.reference);
    expect(await readOrderStatus(first.body.reference)).toBe('expired');
  });

  test('a failed start of payment gives the watch back', async () => {
    const email = 'paystack-down@example.com';
    await postCheckout({ ...body, customer: { ...body.customer, email } });
    expect(await readAvailable(watch.slug)).toBe(1);
  });

  test('buyers with the same watches in a different order do not deadlock', async () => {
    const other = await createProduct({ slug: 'other-watch', stock: 50 });
    await helpers.setStock(watch.id, 50);
    const lines = [
      { productId: watch.id, quantity: 1 },
      { productId: other.id, quantity: 1 },
    ];
    const responses = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        postCheckout(checkoutBody(i % 2 ? lines : lines.toReversed())),
      ),
    );
    expect(responses.every((response) => response.status === 201)).toBe(true);
  });
});
