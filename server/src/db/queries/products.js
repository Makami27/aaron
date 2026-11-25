// All SQL about products.

const PRODUCT_COLUMNS = `
  p.id, p.slug, p.name, p.description, p.price_kobo AS "priceKobo", p.stock,
  p.case_metal AS "caseMetal", p.case_size_mm AS "caseSizeMm", p.strap,
  p.ground_color AS "groundColor", p.image_front AS "imageFront", p.image_side AS "imageSide",
  p.image_stone AS "imageStone", p.is_active AS "isActive"`;

const SORT_ORDER = {
  collection: 'p.id',
  'price-low': 'p.price_kobo, p.id',
  'price-high': 'p.price_kobo DESC, p.id',
};

export async function findProducts(db, { metal, size, inStock, sort }) {
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS}, p.stock AS available
       FROM products p
      WHERE p.is_active
        AND ($1::text IS NULL OR p.case_metal = $1)
        AND ($2::int IS NULL OR p.case_size_mm = $2)
        AND (NOT $3::boolean OR p.stock > 0)
      ORDER BY ${SORT_ORDER[sort]}`,
    [metal ?? null, size ?? null, inStock],
  );
  return rows;
}

export async function findProductBySlug(db, slug) {
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS}, p.stock AS available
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
    `SELECT ${PRODUCT_COLUMNS} FROM products p WHERE p.id = ANY($1) AND p.is_active`,
    [productIds],
  );
  return rows;
}

export async function setStock(db, productId, stock) {
  await db.query('UPDATE products SET stock = $2 WHERE id = $1', [productId, stock]);
}
