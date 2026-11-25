// Turns a bag into a pending order and starts the payment.
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { insertOrder, insertOrderItem, saveAuthorizationUrl } from '../db/queries/orders.js';
import { findProductsByIds } from '../db/queries/products.js';
import { AppError } from '../errors.js';
import { initializeTransaction } from './paystack.js';

const soldOut = (name) => new AppError(409, 'SOLD_OUT', `${name} is sold out.`);

function priceItems(items, products) {
  return items.map(({ productId, quantity }) => {
    const product = products.find((candidate) => candidate.id === productId);
    if (!product) throw new AppError(409, 'SOLD_OUT', 'A watch in your bag is no longer sold.');
    if (product.stock < quantity) throw soldOut(product.name);
    return { productId, quantity, productName: product.name, unitPriceKobo: product.priceKobo };
  });
}

// NAIVE: the stock check and the insert are separate steps, and nothing is held.
async function createPendingOrder({ customer, items }) {
  const products = await findProductsByIds(
    pool,
    items.map((item) => item.productId),
  );
  const pricedItems = priceItems(items, products);
  const totalKobo = pricedItems.reduce((sum, item) => sum + item.unitPriceKobo * item.quantity, 0);
  const order = await insertOrder(pool, {
    reference: `aaron-${randomUUID()}`,
    customer,
    totalKobo,
  });
  for (const item of pricedItems) await insertOrderItem(pool, order.id, item);
  return order;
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
    throw new AppError(
      502,
      'PAYMENT_UNAVAILABLE',
      'Paystack did not answer. Try again in a minute.',
    );
  }
}

export async function checkout(request) {
  const order = await createPendingOrder(request);
  const authorizationUrl = await startPayment(order);
  await saveAuthorizationUrl(pool, order.id, authorizationUrl);
  return { reference: order.reference, authorizationUrl };
}
