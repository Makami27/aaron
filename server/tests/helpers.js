// Small helpers shared by the tests.
import { pool } from '../src/db/pool.js';
import { insertProductIfMissing } from '../src/db/queries/products.js';

export async function emptyDatabase() {
  await pool.query('TRUNCATE products RESTART IDENTITY CASCADE');
}

export async function createProduct(overrides = {}) {
  const product = {
    slug: 'test-watch',
    name: 'Test watch',
    description: 'A watch for tests.',
    priceKobo: 5_000_000,
    stock: 1,
    caseMetal: 'steel',
    caseSizeMm: 40,
    strap: 'Leather',
    groundColor: '#123456',
    imageFront: '/front.webp',
    imageSide: '/side.webp',
    imageStone: '/stone.webp',
    ...overrides,
  };
  await insertProductIfMissing(pool, product);
  const { rows } = await pool.query('SELECT id FROM products WHERE slug = $1', [product.slug]);
  return { ...product, id: rows[0].id };
}
