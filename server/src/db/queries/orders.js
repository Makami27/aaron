// All SQL about orders and their items.

// A pending order becomes "expired" the moment its hold runs out, without anyone updating the row.
const CURRENT_STATUS = `
  CASE WHEN o.status = 'pending' AND o.hold_expires_at <= clock_timestamp()
       THEN 'expired' ELSE o.status END`;

const ORDER_COLUMNS = `
  o.id, o.reference, ${CURRENT_STATUS} AS status, o.status_note AS "statusNote",
  o.customer_name AS "customerName", o.email, o.phone, o.address, o.city, o.state,
  o.total_kobo AS "totalKobo", o.request_hash AS "requestHash",
  o.hold_expires_at AS "holdExpiresAt", o.authorization_url AS "authorizationUrl",
  o.paid_at AS "paidAt", o.created_at AS "createdAt"`;

export async function insertOrder(db, order) {
  const { rows } = await db.query(
    `INSERT INTO orders AS o (reference, checkout_key, request_hash, customer_name, email, phone,
                              address, city, state, total_kobo, hold_expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
             clock_timestamp() + make_interval(mins => $11))
     RETURNING ${ORDER_COLUMNS}`,
    [
      order.reference,
      order.checkoutKey,
      order.requestHash,
      order.customer.name,
      order.customer.email,
      order.customer.phone,
      order.customer.address,
      order.customer.city,
      order.customer.state,
      order.totalKobo,
      order.holdMinutes,
    ],
  );
  return rows[0];
}

export async function insertOrderItem(db, orderId, item) {
  await db.query(
    `INSERT INTO order_items (order_id, product_id, product_name, unit_price_kobo, quantity)
     VALUES ($1, $2, $3, $4, $5)`,
    [orderId, item.productId, item.productName, item.unitPriceKobo, item.quantity],
  );
}

export async function findOrderByReference(db, reference) {
  const { rows } = await db.query(`SELECT ${ORDER_COLUMNS} FROM orders o WHERE o.reference = $1`, [
    reference,
  ]);
  return rows[0];
}

export async function findOrderItems(db, orderId) {
  const { rows } = await db.query(
    `SELECT product_id AS "productId", product_name AS "productName",
            unit_price_kobo AS "unitPriceKobo", quantity
       FROM order_items
      WHERE order_id = $1
      ORDER BY product_id`,
    [orderId],
  );
  return rows;
}

// Makes requests for the same bag wait for each other until the transaction ends.
export async function lockCheckoutKey(client, checkoutKey) {
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [checkoutKey]);
}

export async function findPendingOrderByCheckoutKey(client, checkoutKey) {
  const { rows } = await client.query(
    `SELECT ${ORDER_COLUMNS}
       FROM orders o
      WHERE o.checkout_key = $1 AND o.status = 'pending'
        FOR UPDATE`,
    [checkoutKey],
  );
  return rows[0];
}

export async function saveAuthorizationUrl(db, orderId, authorizationUrl) {
  await db.query('UPDATE orders SET authorization_url = $2 WHERE id = $1', [
    orderId,
    authorizationUrl,
  ]);
}

// Gives the stock back. Only touches pending orders, so it can't undo a payment.
export async function expireOrder(db, orderId) {
  await db.query(`UPDATE orders SET status = 'expired' WHERE id = $1 AND status = 'pending'`, [
    orderId,
  ]);
}

export async function lockOrderByReference(client, reference) {
  const { rows } = await client.query('SELECT id FROM orders WHERE reference = $1 FOR UPDATE', [
    reference,
  ]);
  return rows[0]?.id;
}

export async function markOrderPaid(client, orderId) {
  await client.query(`UPDATE orders SET status = 'paid', paid_at = now() WHERE id = $1`, [orderId]);
  return 'paid';
}

export async function markRefundDue(client, orderId, reason) {
  await client.query(
    `UPDATE orders SET status = 'refund_due', paid_at = now(), status_note = $2 WHERE id = $1`,
    [orderId, reason],
  );
  return `refund due (${reason})`;
}

const RECENT_ORDERS = 200;

export async function findRecentOrders(db) {
  const { rows } = await db.query(
    `SELECT ${ORDER_COLUMNS},
            (SELECT json_agg(json_build_object('productName', i.product_name, 'quantity', i.quantity)
                             ORDER BY i.product_id)
               FROM order_items i WHERE i.order_id = o.id) AS items
       FROM orders o
      ORDER BY o.id DESC
      LIMIT ${RECENT_ORDERS}`,
  );
  return rows;
}

// The old status is part of the WHERE, so two admins clicking at once can't skip a step.
export async function moveOrder(db, orderId, fromStatus, toStatus) {
  const { rows } = await db.query(
    `UPDATE orders o SET status = $3
      WHERE o.id = $1 AND o.status = $2
      RETURNING ${ORDER_COLUMNS}`,
    [orderId, fromStatus, toStatus],
  );
  return rows[0];
}
