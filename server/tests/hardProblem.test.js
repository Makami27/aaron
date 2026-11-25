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

beforeEach(emptyDatabase);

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
