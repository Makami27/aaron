// Puts the opening collection in the database. Safe to run twice: existing products are left alone.
import { pool } from './pool.js';
import { insertProductIfMissing } from './queries/products.js';
import { seedProducts } from './seedProducts.js';

for (const product of seedProducts) await insertProductIfMissing(pool, product);
console.log(`Seeded ${seedProducts.length} products`);
await pool.end();
