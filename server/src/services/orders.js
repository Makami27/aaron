// What a buyer can see about their order.
import { pool } from '../db/pool.js';
import { findOrderByReference, findOrderItems } from '../db/queries/orders.js';
import { notFound } from '../errors.js';

// The link is private but can be forwarded, so contact details stay out of it.
export async function getOrderForBuyer(reference) {
  const order = await findOrderByReference(pool, reference);
  if (!order) throw notFound('That order');
  const items = await findOrderItems(pool, order.id);
  const { status, totalKobo, city, createdAt, holdExpiresAt, authorizationUrl } = order;
  return {
    reference,
    status,
    totalKobo,
    city,
    createdAt,
    holdExpiresAt,
    items,
    authorizationUrl: status === 'pending' ? authorizationUrl : null,
  };
}
