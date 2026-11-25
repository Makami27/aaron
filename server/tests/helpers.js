// Small helpers shared by the tests.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app.js';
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
