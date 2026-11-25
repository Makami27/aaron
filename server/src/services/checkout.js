// Turns a bag into a pending order, which holds the stock, and starts the payment.
import { createHash, randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { pool, withTransaction } from '../db/pool.js';
import * as orders from '../db/queries/orders.js';
import { findProductsByIds, lockProducts } from '../db/queries/products.js';
import { AppError } from '../errors.js';
import { initializeTransaction } from './paystack.js';

const soldOut = (message) => new AppError(409, 'SOLD_OUT', message);

function priceItems(items, products) {
  return items.map(({ productId, quantity }) => {
    const product = products.find((candidate) => candidate.id === productId);
    if (!product?.isActive) throw soldOut('A watch in your bag is no longer sold.');
    if (product.available === 0) {
      throw soldOut(`${product.name} is sold out, or another buyer is paying for the last one.`);
    }
    if (product.available < quantity) {
      throw soldOut(`Only ${product.available} of ${product.name} left.`);
    }
    return { productId, quantity, productName: product.name, unitPriceKobo: product.priceKobo };
  });
}

// The lock must come first: once we hold it, nobody can take these products between our check and
// our insert, and the availability query sees every hold that was saved before us.
async function holdStock(client, { checkoutKey, customer, items, requestHash }) {
  const productIds = items.map((item) => item.productId);
  await lockProducts(client, productIds);
  const pricedItems = priceItems(items, await findProductsByIds(client, productIds));

  const order = await orders.insertOrder(client, {
    reference: `aaron-${randomUUID()}`,
    checkoutKey,
    requestHash,
    customer,
    totalKobo: pricedItems.reduce((sum, item) => sum + item.unitPriceKobo * item.quantity, 0),
    holdMinutes: config.holdMinutes,
  });
  for (const item of pricedItems) await orders.insertOrderItem(client, order.id, item);
  return order;
}

// Same bag, same details: give back the order we already made (a double click, a retry).
// Same bag, different details: drop the old hold first, so shoppers don't block themselves.
async function findOrCreateOrder(client, request) {
  const { customer, items, checkoutKey } = request;
  const requestHash = createHash('sha256')
    .update(JSON.stringify({ customer, items }))
    .digest('hex');

  await orders.lockCheckoutKey(client, checkoutKey);
  const existing = await orders.findPendingOrderByCheckoutKey(client, checkoutKey);
  if (existing?.status === 'pending' && existing.requestHash === requestHash) {
    return { order: existing, isNew: false };
  }
  if (existing) await orders.expireOrder(client, existing.id);
  return { order: await holdStock(client, { ...request, requestHash }), isNew: true };
}

async function startPayment(order) {
  try {
    return await initializeTransaction({
      email: order.email,
      amountKobo: order.totalKobo,
      reference: order.reference,
      callbackUrl: `${config.appUrl}/order/${order.reference}`,
    });
  } catch (error) {
    console.error(`Could not start payment for ${order.reference}:`, error.message);
    await orders.expireOrder(pool, order.id);
    throw new AppError(
      502,
      'PAYMENT_UNAVAILABLE',
      'Paystack did not answer. Try again in a minute.',
    );
  }
}

export async function checkout(request) {
  const { order, isNew } = await withTransaction((client) => findOrCreateOrder(client, request));
  if (!isNew) {
    if (order.authorizationUrl) {
      return { reference: order.reference, authorizationUrl: order.authorizationUrl };
    }
    throw new AppError(409, 'CHECKOUT_IN_PROGRESS', 'Your checkout is already being prepared.');
  }
  // Outside the transaction: a slow Paystack must not keep product rows locked.
  const authorizationUrl = await startPayment(order);
  await orders.saveAuthorizationUrl(pool, order.id, authorizationUrl);
  return { reference: order.reference, authorizationUrl };
}
