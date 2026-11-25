// What the admin can do with products and stock.
import { pool, withTransaction } from '../db/pool.js';
import * as products from '../db/queries/products.js';
import { AppError, notFound } from '../errors.js';

const PG_UNIQUE_VIOLATION = '23505';

async function explainTakenSlug(work) {
  try {
    return await work();
  } catch (error) {
    if (error.code !== PG_UNIQUE_VIOLATION) throw error;
    throw new AppError(409, 'SLUG_TAKEN', 'Another watch already uses this address.');
  }
}

export const listAllProducts = () => products.findAllProducts(pool);

export function createProduct(product) {
  return explainTakenSlug(() => products.insertProduct(pool, product));
}

export async function editProduct(id, product) {
  const updated = await explainTakenSlug(() => products.updateProduct(pool, id, product));
  if (!updated) throw notFound('That watch');
  return updated;
}

// Stock changes by a difference ("+3"), never to a total. A total typed from an old page would
// erase any sale made in the meantime.
export function changeStock(id, change) {
  return withTransaction(async (client) => {
    await products.lockProducts(client, [id]);
    const [product] = await products.findProductsByIds(client, [id]);
    if (!product) throw notFound('That watch');
    if (product.available + change < 0) {
      const message = `Only ${product.available} can be removed. The rest are being paid for now.`;
      throw new AppError(409, 'NOT_ENOUGH_STOCK', message);
    }
    await products.addStock(client, id, change);
    const [updated] = await products.findProductsByIds(client, [id]);
    return updated;
  });
}
