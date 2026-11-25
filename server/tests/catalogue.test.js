// The public product list and product page.
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { app } from '../src/app.js';
import { createProduct, emptyDatabase } from './helpers.js';

const slugs = (response) => response.body.products.map((product) => product.slug);

describe('catalogue', () => {
  beforeEach(async () => {
    await emptyDatabase();
    await createProduct({ slug: 'steel-40', priceKobo: 300 });
    await createProduct({ slug: 'gold-36', caseMetal: 'gold', caseSizeMm: 36, priceKobo: 100 });
    await createProduct({ slug: 'sold-out', stock: 0, priceKobo: 200 });
  });

  test('lists every active product', async () => {
    const response = await request(app).get('/api/products');
    expect(slugs(response)).toEqual(['steel-40', 'gold-36', 'sold-out']);
  });

  test('combines filters', async () => {
    const response = await request(app).get('/api/products?metal=steel&size=40&inStock=true');
    expect(slugs(response)).toEqual(['steel-40']);
  });

  test('sorts by price', async () => {
    const response = await request(app).get('/api/products?sort=price-low');
    expect(slugs(response)).toEqual(['gold-36', 'sold-out', 'steel-40']);
  });

  test('rejects an unknown filter value', async () => {
    const response = await request(app).get('/api/products?metal=plastic');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_INPUT');
  });

  test('returns 404 for an unknown watch', async () => {
    const response = await request(app).get('/api/products/nothing-here');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
