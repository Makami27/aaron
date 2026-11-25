// The hard problem: never sell a watch twice, never process a payment twice.
// These were written against the naive version and failed. See interview/04-hard-problem.md.
import { beforeEach, describe, expect, test } from 'vitest';
import * as helpers from './helpers.js';

const { checkoutBody, createProduct, emptyDatabase, paidEvent, postCheckout, postWebhook } =
  helpers;
const { readOrderStatus, readStock } = helpers;

const times = (count, work) => Promise.all(Array.from({ length: count }, work));
const countStatus = (responses, status) =>
  responses.filter((response) => response.status === status).length;

beforeEach(async () => {
  await emptyDatabase();
  await helpers.warmUpPool();
});

describe('two buyers, one watch', () => {
  test('ten buyers check out the last watch at once: one gets it', async () => {
    const watch = await createProduct({ stock: 1 });
    const responses = await times(10, () =>
      postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }])),
    );
    expect(countStatus(responses, 201)).toBe(1);
    expect(countStatus(responses, 409)).toBe(9);
  });

  test('the last watch is held while the first buyer is still paying', async () => {
    const watch = await createProduct({ stock: 1 });
    const body = () => checkoutBody([{ productId: watch.id, quantity: 1 }]);
    expect((await postCheckout(body())).status).toBe(201);
    expect((await postCheckout(body())).status).toBe(409);
  });
});

describe('one payment, many webhooks', () => {
  let watch;
  let event;

  beforeEach(async () => {
    watch = await createProduct({ stock: 5 });
    const { body } = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    event = paidEvent({ reference: body.reference, amount: watch.priceKobo });
  });

  test('the same webhook twice takes the stock once', async () => {
    await postWebhook(event);
    await postWebhook(event);
    expect(await readStock(watch.id)).toBe(4);
  });

  test('the same webhook five times at once takes the stock once', async () => {
    const responses = await times(5, () => postWebhook(event));
    expect(countStatus(responses, 200)).toBe(5);
    expect(await readStock(watch.id)).toBe(4);
    expect(await readOrderStatus(event.data.reference)).toBe('paid');
  });

  test('a copy that arrives after shipping does not move the order back', async () => {
    await postWebhook(event);
    await helpers.setOrderStatus(event.data.reference, 'shipped');
    await postWebhook(event);
    expect(await readOrderStatus(event.data.reference)).toBe('shipped');
  });
});

test('two paid orders at once both take their stock', async () => {
  const watch = await createProduct({ stock: 5 });
  const orders = [];
  for (let i = 0; i < 4; i++) {
    const { body } = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    orders.push(body.reference);
  }
  await Promise.all(
    orders.map((reference) => postWebhook(paidEvent({ reference, amount: watch.priceKobo }))),
  );
  expect(await readStock(watch.id)).toBe(1);
});

describe('money that arrives in the wrong way', () => {
  let watch;
  let slowBuyer;

  beforeEach(async () => {
    watch = await createProduct({ stock: 1 });
    slowBuyer = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
  });

  const pay = (reference, overrides = {}) =>
    postWebhook(paidEvent({ reference, amount: watch.priceKobo, ...overrides }));

  test('late, but the watch is still free: the order is paid', async () => {
    const { reference } = slowBuyer.body;
    await helpers.expireHold(reference);
    await pay(reference);
    expect(await readOrderStatus(reference)).toBe('paid');
    expect(await readStock(watch.id)).toBe(0);
  });

  test('late, and another buyer holds the watch: refund, and the other buyer keeps it', async () => {
    const { reference } = slowBuyer.body;
    await helpers.expireHold(reference);
    const quickBuyer = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));

    await pay(reference);
    expect(await readOrderStatus(reference)).toBe('refund_due');

    await pay(quickBuyer.body.reference);
    expect(await readOrderStatus(quickBuyer.body.reference)).toBe('paid');
    expect(await readStock(watch.id)).toBe(0);
  });

  test('late, and the watch was sold: refund', async () => {
    const { reference } = slowBuyer.body;
    await helpers.expireHold(reference);
    const quickBuyer = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    await pay(quickBuyer.body.reference);
    await pay(reference);
    expect(await readOrderStatus(reference)).toBe('refund_due');
    expect(await readStock(watch.id)).toBe(0);
  });

  test('too little money: refund, and the stock is not taken', async () => {
    const { reference } = slowBuyer.body;
    await pay(reference, { amount: 100 });
    expect(await readOrderStatus(reference)).toBe('refund_due');
    expect(await readStock(watch.id)).toBe(1);
  });

  test('the right number in the wrong currency: refund', async () => {
    const { reference } = slowBuyer.body;
    await pay(reference, { currency: 'GHS' });
    expect(await readOrderStatus(reference)).toBe('refund_due');
  });
});

test('a crash halfway leaves nothing behind, so the retry works', async () => {
  const watch = await createProduct({ stock: 1 });
  const { body } = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
  const event = paidEvent({ reference: body.reference, amount: watch.priceKobo });

  await helpers.breakStockUpdates();
  expect((await postWebhook(event)).status).toBe(500);
  await helpers.repairStockUpdates();
  expect(await readOrderStatus(body.reference)).toBe('pending');

  expect((await postWebhook(event)).status).toBe(200);
  expect(await readOrderStatus(body.reference)).toBe('paid');
  expect(await readStock(watch.id)).toBe(0);
});

test('a hold that runs out while the webhook waits for a lock counts as late', async () => {
  const watch = await createProduct({ stock: 1 });
  const slowBuyer = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
  const { reference } = slowBuyer.body;
  await helpers.expireHold(reference, '0.4 seconds');

  // Someone else has the product locked when the webhook arrives. By the time they let go, the
  // hold has run out and they have taken the watch.
  const rival = await helpers.lockProductAsRival(watch.id);
  const webhook = postWebhook(paidEvent({ reference, amount: watch.priceKobo })).then((r) => r);
  await helpers.sleep(800);
  await rival.holdWatchAndCommit();
  await webhook;

  expect(await readOrderStatus(reference)).toBe('refund_due');
  expect(await readOrderStatus(rival.reference)).toBe('pending');
});
