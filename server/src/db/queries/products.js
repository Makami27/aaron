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

export async function findAllProducts(db) {
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS}, ${AVAILABLE} AS available FROM products p ORDER BY p.id`,
  );
  return rows;
}

const INSERT_PRODUCT = `
  INSERT INTO products AS p (slug, name, description, price_kobo, stock, case_metal, case_size_mm,
                             strap, ground_color, image_front, image_side, image_stone, is_active)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`;

const insertValues = (product) => [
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
  product.isActive,
];

export async function insertProduct(db, product) {
  const { rows } = await db.query(
    `${INSERT_PRODUCT} RETURNING ${PRODUCT_COLUMNS}`,
    insertValues(product),
  );
  return rows[0];
}

export async function insertProductIfMissing(db, product) {
  await db.query(`${INSERT_PRODUCT} ON CONFLICT (slug) DO NOTHING`, insertValues(product));
}

// Stock is left out on purpose: see changeStock in services/adminProducts.js.
export async function updateProduct(db, id, product) {
  const { rows } = await db.query(
    `UPDATE products p
        SET slug = $2, name = $3, description = $4, price_kobo = $5, case_metal = $6,
            case_size_mm = $7, strap = $8, ground_color = $9, image_front = $10,
            image_side = $11, image_stone = $12, is_active = $13
      WHERE p.id = $1
      RETURNING ${PRODUCT_COLUMNS}`,
    [
      id,
      product.slug,
      product.name,
      product.description,
      product.priceKobo,
      product.caseMetal,
      product.caseSizeMm,
      product.strap,
      product.groundColor,
      product.imageFront,
      product.imageSide,
      product.imageStone,
      product.isActive,
    ],
  );
  return rows[0];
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

export async function addStock(client, productId, change) {
  await client.query('UPDATE products SET stock = stock + $2 WHERE id = $1', [productId, change]);
}
