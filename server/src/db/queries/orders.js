// All SQL about orders and their items.

const ORDER_COLUMNS = `
  o.id, o.reference, o.status, o.customer_name AS "customerName", o.email, o.phone, o.address,
  o.city, o.state, o.total_kobo AS "totalKobo", o.authorization_url AS "authorizationUrl",
  o.paid_at AS "paidAt", o.created_at AS "createdAt"`;

export async function insertOrder(db, order) {
  const { rows } = await db.query(
    `INSERT INTO orders AS o (reference, customer_name, email, phone, address, city, state, total_kobo)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${ORDER_COLUMNS}`,
    [
      order.reference,
      order.customer.name,
      order.customer.email,
      order.customer.phone,
      order.customer.address,
      order.customer.city,
      order.customer.state,
      order.totalKobo,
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

export async function saveAuthorizationUrl(db, orderId, authorizationUrl) {
  await db.query('UPDATE orders SET authorization_url = $2 WHERE id = $1', [
    orderId,
    authorizationUrl,
  ]);
}

export async function markOrderPaid(db, orderId) {
  await db.query(`UPDATE orders SET status = 'paid', paid_at = now() WHERE id = $1`, [orderId]);
}
