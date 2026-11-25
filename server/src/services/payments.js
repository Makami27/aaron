// Decides what a Paystack webhook means for an order. Safe to call twice with the same event.
import { withTransaction } from '../db/pool.js';
import * as orders from '../db/queries/orders.js';
import { insertPaymentEvent } from '../db/queries/paymentEvents.js';
import { findProductsByIds, lockProducts, takeStock } from '../db/queries/products.js';

const CURRENCY = 'NGN';

function amountProblem(data, order) {
  if (data.status !== 'success') return `Paystack reported status ${data.status}`;
  if (data.currency !== CURRENCY) return `Paid in ${data.currency}, expected ${CURRENCY}`;
  if (data.amount !== order.totalKobo) {
    return `Paid ${data.amount} kobo, expected ${order.totalKobo}`;
  }
  return null;
}

// A live hold may use any unit on the shelf, because one of them is its own.
// A late payment may only use units that nobody else is holding now.
async function hasStockFor(client, order, items) {
  const products = await findProductsByIds(
    client,
    items.map((item) => item.productId),
  );
  return items.every(({ productId, quantity }) => {
    const product = products.find(({ id }) => id === productId);
    const usable = order.status === 'pending' ? product.stock : product.available;
    return usable >= quantity;
  });
}

async function settleOrder(client, data) {
  // Every path locks in the same sequence (order, then products), so they can't deadlock.
  const orderId = await orders.lockOrderByReference(client, data.reference);
  if (!orderId) return 'unknown order';
  const items = await orders.findOrderItems(client, orderId);
  await lockProducts(
    client,
    items.map((item) => item.productId),
  );

  // Read the status only now. While we waited for the locks, the hold may have run out.
  const order = await orders.findOrderByReference(client, data.reference);
  if (order.status !== 'pending' && order.status !== 'expired') return `already ${order.status}`;

  const problem = amountProblem(data, order);
  if (problem) return orders.markRefundDue(client, orderId, problem);
  if (!(await hasStockFor(client, order, items))) {
    return orders.markRefundDue(client, orderId, 'Paid after the hold ended and the stock is gone');
  }
  for (const item of items) await takeStock(client, item.productId, item.quantity);
  return orders.markOrderPaid(client, orderId);
}

export async function handlePaystackEvent(webhook) {
  const { event, data } = webhook;
  if (event !== 'charge.success') return;

  // One transaction for the event row and everything it causes: both happen or neither does.
  const outcome = await withTransaction(async (client) => {
    const isNew = await insertPaymentEvent(client, webhook);
    return isNew ? settleOrder(client, data) : 'duplicate event';
  });
  console.log(`Payment ${data.id} for ${data.reference}: ${outcome}`);
}
