// HTTP for the public catalogue.
import { Router } from 'express';
import { z } from 'zod';
import { parseOrThrow } from '../middleware/validate.js';
import { getProduct, listProducts } from '../services/catalogue.js';

export const productsRouter = Router();

const filtersSchema = z.object({
  metal: z.enum(['steel', 'gold']).optional(),
  size: z.coerce.number().int().optional(),
  inStock: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  sort: z.enum(['collection', 'price-low', 'price-high']).default('collection'),
});

productsRouter.get('/', async (req, res) => {
  const filters = parseOrThrow(filtersSchema, req.query);
  res.json({ products: await listProducts(filters) });
});

productsRouter.get('/:slug', async (req, res) => {
  res.json({ product: await getProduct(req.params.slug) });
});
