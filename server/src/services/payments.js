// Decides what a Paystack webhook means for an order.
import { pool } from '../db/pool.js';
import { findOrderByReference, findOrderItems, markOrderPaid } from '../db/queries/orders.js';
import { findProductsByIds, setStock } from '../db/queries/products.js';

// NAIVE: trusts that every event arrives exactly once and that stock does not change meanwhile.
export async function handlePaystackEvent({ event, data }) {
  if (event !== 'charge.success') return;
  const order = await findOrderByReference(pool, data.reference);
  if (!order) return;

  for (const { productId, quantity } of await findOrderItems(pool, order.id)) {
    const [product] = await findProductsByIds(pool, [productId]);
    await setStock(pool, productId, product.stock - quantity);
  }
  await markOrderPaid(pool, order.id);
}
