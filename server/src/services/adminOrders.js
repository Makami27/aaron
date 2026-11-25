// What the admin can do with orders: look, and move a paid order forward one step.
import { pool } from '../db/pool.js';
import { findRecentOrders, moveOrder } from '../db/queries/orders.js';
import { AppError } from '../errors.js';

// Each step can only follow the one before it. "paid" is missing on purpose: only a webhook may do that.
const STEP_BEFORE = { packed: 'paid', shipped: 'packed', delivered: 'shipped' };

export const listOrders = () => findRecentOrders(pool);

export async function advanceOrder(orderId, nextStatus) {
  const requiredStatus = STEP_BEFORE[nextStatus];
  const order = await moveOrder(pool, orderId, requiredStatus, nextStatus);
  if (!order) {
    const message = `Only a ${requiredStatus} order can become ${nextStatus}.`;
    throw new AppError(409, 'INVALID_TRANSITION', message);
  }
  return order;
}
