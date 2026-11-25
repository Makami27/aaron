// Many buyers fight over a few watches, then every payment webhook is delivered several times.
// Start the server with CHECKOUTS_PER_MINUTE=100000 and the fake Paystack, then: npm run load-test
import { pool } from '../src/db/pool.js';
import { insertProduct } from '../src/db/queries/products.js';
import { seedProducts } from '../src/db/seedProducts.js';
import { config } from '../src/config.js';
import { chargeSuccessEvent, signWithSecretKey } from './fake-paystack.js';

const BASE_URL = process.env.LOAD_TEST_URL ?? 'http://localhost:3000';
const BUYERS = 200;
const UNITS = 10;
const COPIES_OF_EACH_WEBHOOK = 5;

const times = (count, work) => Promise.all(Array.from({ length: count }, (_, i) => work(i)));

async function post(path, body, headers = {}) {
  const startedAt = performance.now();
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
  });
  const text = await response.text();
  return { status: response.status, text, ms: performance.now() - startedAt };
}

const buy = (productId) =>
  post(
    '/api/checkout',
    JSON.stringify({
      checkoutKey: crypto.randomUUID(),
      customer: {
        name: 'Load Test',
        email: 'load@example.com',
        phone: '+2348000000000',
        address: 'x',
        city: 'x',
        state: 'x',
      },
      items: [{ productId, quantity: 1 }],
    }),
  );

function sendWebhook(reference, transactionId, amount) {
  const body = JSON.stringify(chargeSuccessEvent({ reference, amount, transactionId }));
  const signature = signWithSecretKey(body, config.paystack.secretKey);
  return post('/api/webhooks/paystack', body, { 'x-paystack-signature': signature });
}

function report(name, responses) {
  const statuses = {};
  for (const { status } of responses) statuses[status] = (statuses[status] ?? 0) + 1;
  const sorted = responses.map(({ ms }) => ms).sort((a, b) => a - b);
  const percentile = (p) => `${Math.round(sorted[Math.ceil(sorted.length * p) - 1])} ms`;
  console.log(name, statuses, `p50 ${percentile(0.5)}, p95 ${percentile(0.95)}`);
}

const slug = `load-test-${Date.now()}`;
const product = await insertProduct(pool, { ...seedProducts[0], slug, stock: UNITS });

const checkouts = await times(BUYERS, () => buy(product.id));
report(`${BUYERS} checkouts for ${UNITS} units:`, checkouts);

const winners = checkouts
  .filter(({ status }) => status === 201)
  .map(({ text }) => JSON.parse(text));
const firstId = Date.now();
const webhooks = await times(winners.length * COPIES_OF_EACH_WEBHOOK, (i) => {
  const winner = i % winners.length;
  return sendWebhook(winners[winner].reference, firstId + winner, product.priceKobo);
});
report(`${webhooks.length} webhooks for ${winners.length} payments:`, webhooks);

const { rows } = await pool.query(
  `SELECT p.stock, count(o.id)::int AS paid
     FROM products p
     LEFT JOIN order_items i ON i.product_id = p.id
     LEFT JOIN orders o ON o.id = i.order_id AND o.status = 'paid'
    WHERE p.id = $1 GROUP BY p.id`,
  [product.id],
);
console.log(`Stock left: ${rows[0].stock}. Paid orders: ${rows[0].paid}.`);
await pool.query('UPDATE products SET is_active = FALSE WHERE id = $1', [product.id]);
await pool.end();
