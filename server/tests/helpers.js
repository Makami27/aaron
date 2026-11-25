// Small helpers shared by the tests.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app.js';
import { chargeSuccessEvent, signWithSecretKey } from '../dev/fake-paystack.js';
import { pool } from '../src/db/pool.js';
import { insertOrder, insertOrderItem } from '../src/db/queries/orders.js';
import { insertProductIfMissing, lockProducts } from '../src/db/queries/products.js';

export async function emptyDatabase() {
  await repairStockUpdates();
  await pool.query(
    'TRUNCATE products, orders, payment_events, admin_sessions RESTART IDENTITY CASCADE',
  );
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
    isActive: true,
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

// Ends a hold now, or after a short time.
export async function expireHold(reference, after = '0 seconds') {
  await pool.query(
    'UPDATE orders SET hold_expires_at = now() + $2::interval WHERE reference = $1',
    [reference, after],
  );
}

// Simulates a failure in the middle of handling a payment.
export async function breakStockUpdates() {
  await pool.query(`
    CREATE OR REPLACE FUNCTION refuse_update() RETURNS trigger LANGUAGE plpgsql
      AS $$ BEGIN RAISE EXCEPTION 'simulated crash'; END $$;
    CREATE TRIGGER refuse_stock_updates BEFORE UPDATE ON products
      FOR EACH ROW EXECUTE FUNCTION refuse_update();`);
}

export async function repairStockUpdates() {
  await pool.query('DROP TRIGGER IF EXISTS refuse_stock_updates ON products');
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A second buyer, played by hand, who holds the product lock until told to finish.
export async function lockProductAsRival(productId) {
  const client = await pool.connect();
  const reference = `aaron-${randomUUID()}`;
  await client.query('BEGIN');
  await lockProducts(client, [productId]);

  async function holdWatchAndCommit() {
    const { customer, checkoutKey } = checkoutBody([]);
    const order = { reference, checkoutKey, customer, requestHash: 'x', totalKobo: 100 };
    const { id } = await insertOrder(client, { ...order, holdMinutes: 15 });
    const item = { productId, productName: 'Test', unitPriceKobo: 100, quantity: 1 };
    await insertOrderItem(client, id, item);
    await client.query('COMMIT');
    client.release();
  }
  return { reference, holdWatchAndCommit };
}

const POOL_SIZE = 10;

// Opens every database connection first. With a cold pool, one open connection handles all the
// requests one after another and nothing really happens at the same time.
export async function warmUpPool() {
  await Promise.all(Array.from({ length: POOL_SIZE }, () => pool.query('SELECT pg_sleep(0.1)')));
}
