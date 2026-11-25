// What shoppers can see: the product list and one product.
import { pool } from '../db/pool.js';
import { findProductBySlug, findProducts } from '../db/queries/products.js';
import { notFound } from '../errors.js';

export function listProducts(filters) {
  return findProducts(pool, filters);
}

export async function getProduct(slug) {
  const product = await findProductBySlug(pool, slug);
  if (!product) throw notFound('That watch');
  return product;
}
