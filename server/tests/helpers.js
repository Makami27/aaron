// Small helpers shared by the tests.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app.js';
import { chargeSuccessEvent, signWithSecretKey } from '../dev/fake-paystack.js';
import { pool } from '../src/db/pool.js';
import { insertProductIfMissing } from '../src/db/queries/products.js';

export async function emptyDatabase() {
  await pool.query('TRUNCATE products, orders RESTART IDENTITY CASCADE');
}

export async function createProduct(overrides = {}) {
  const product = {
    slug: 'test-watch',
    name: 'Test watch',
    description: 'A watch for tests.',
    priceKobo: 5_000_000,
    stock: 1,
    caseMetal: 'steel',
    caseSizeMm: 40,
    strap: 'Leather',
    groundColor: '#123456',
    imageFront: '/front.webp',
    imageSide: '/side.webp',
    imageStone: '/stone.webp',
    ...overrides,
  };
  await insertProductIfMissing(pool, product);
  const { rows } = await pool.query('SELECT id FROM products WHERE slug = $1', [product.slug]);
  return { ...product, id: rows[0].id };
}

export function checkoutBody(items, overrides = {}) {
  return {
    checkoutKey: randomUUID(),
    customer: {
      name: 'Ada Buyer',
      email: 'ada@example.com',
      phone: '+234 800 000 0000',
      address: '1 Marina Road',
      city: 'Lagos',
      state: 'Lagos',
    },
    items,
    ...overrides,
  };
}

export const postCheckout = (body) => request(app).post('/api/checkout').send(body);

export async function readStock(productId) {
  const { rows } = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
  return rows[0].stock;
}

export async function readOrderStatus(reference) {
  const response = await request(app).get(`/api/orders/${reference}`);
  return response.body.order.status;
}

let lastTransactionId = 1000;

export function paidEvent({ reference, amount, transactionId = ++lastTransactionId, ...rest }) {
  const event = chargeSuccessEvent({ reference, amount, transactionId });
  Object.assign(event.data, rest);
  return event;
}

export function postWebhook(event, headers) {
  const body = JSON.stringify(event);
  const signature = signWithSecretKey(body, process.env.PAYSTACK_SECRET_KEY);
  return request(app)
    .post('/api/webhooks/paystack')
    .set('Content-Type', 'application/json')
    .set(headers ?? { 'x-paystack-signature': signature })
    .send(body);
}

export async function setOrderStatus(reference, status) {
  await pool.query('UPDATE orders SET status = $2 WHERE reference = $1', [reference, status]);
}

export async function setStock(productId, stock) {
  await pool.query('UPDATE products SET stock = $2 WHERE id = $1', [productId, stock]);
}

export async function expireHold(reference) {
  await pool.query(
    `UPDATE orders SET hold_expires_at = now() - interval '1 second' WHERE reference = $1`,
    [reference],
  );
}
