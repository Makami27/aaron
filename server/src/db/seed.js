// Puts the opening collection in an empty shop. A shop that already has watches is left alone.
import { pool } from './pool.js';
import { findAllProducts, insertProductIfMissing } from './queries/products.js';
import { seedProducts } from './seedProducts.js';

const existing = await findAllProducts(pool);
if (existing.length === 0) {
  for (const product of seedProducts) await insertProductIfMissing(pool, product);
  console.log(`Seeded ${seedProducts.length} products`);
}
await pool.end();
