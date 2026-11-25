// All SQL about products.

const PRODUCT_COLUMNS = `
  p.id, p.slug, p.name, p.description, p.price_kobo AS "priceKobo", p.stock,
  p.case_metal AS "caseMetal", p.case_size_mm AS "caseSizeMm", p.strap,
  p.ground_color AS "groundColor", p.image_front AS "imageFront", p.image_side AS "imageSide",
  p.image_stone AS "imageStone", p.is_active AS "isActive"`;

// Stock minus the units in orders that are being paid for right now.
// clock_timestamp() is the real time. now() would be the time the transaction began, which is too
// old if the transaction has been waiting for a lock.
const AVAILABLE = `
  GREATEST(0, p.stock - (
    SELECT COALESCE(SUM(i.quantity), 0)
      FROM order_items i
      JOIN orders o ON o.id = i.order_id
     WHERE i.product_id = p.id
       AND o.status = 'pending'
       AND o.hold_expires_at > clock_timestamp()
  ))::int`;

const SORT_ORDER = {
  collection: 'p.id',
  'price-low': 'p.price_kobo, p.id',
  'price-high': 'p.price_kobo DESC, p.id',
};

export async function findProducts(db, { metal, size, inStock, sort }) {
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS}, ${AVAILABLE} AS available
       FROM products p
      WHERE p.is_active
        AND ($1::text IS NULL OR p.case_metal = $1)
        AND ($2::int IS NULL OR p.case_size_mm = $2)
        AND (NOT $3::boolean OR ${AVAILABLE} > 0)
      ORDER BY ${SORT_ORDER[sort]}`,
    [metal ?? null, size ?? null, inStock],
  );
  return rows;
}

export async function findProductBySlug(db, slug) {
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS}, ${AVAILABLE} AS available
       FROM products p
      WHERE p.slug = $1 AND p.is_active`,
    [slug],
  );
  return rows[0];
}

export async function insertProductIfMissing(db, product) {
  await db.query(
    `INSERT INTO products (slug, name, description, price_kobo, stock, case_metal, case_size_mm,
                           strap, ground_color, image_front, image_side, image_stone)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (slug) DO NOTHING`,
    [
      product.slug,
      product.name,
      product.description,
      product.priceKobo,
      product.stock,
      product.caseMetal,
      product.caseSizeMm,
      product.strap,
      product.groundColor,
      product.imageFront,
      product.imageSide,
      product.imageStone,
    ],
  );
}

export async function findProductsByIds(db, productIds) {
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS}, ${AVAILABLE} AS available FROM products p WHERE p.id = ANY($1)`,
    [productIds],
  );
  return rows;
}

// Always locks in id order. If two buyers had the same two watches in a different order, each could
// otherwise hold one lock and wait forever for the other.
export async function lockProducts(client, productIds) {
  await client.query('SELECT id FROM products WHERE id = ANY($1) ORDER BY id FOR UPDATE', [
    productIds,
  ]);
}

// The subtraction happens inside the database, so two sales at once can't overwrite each other.
export async function takeStock(client, productId, quantity) {
  await client.query('UPDATE products SET stock = stock - $2 WHERE id = $1', [productId, quantity]);
}
