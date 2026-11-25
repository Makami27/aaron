// HTTP for checkout.
import { Router } from 'express';
import { z } from 'zod';
import { checkoutLimit } from '../middleware/rateLimits.js';
import { parseOrThrow } from '../middleware/validate.js';
import { checkout } from '../services/checkout.js';

export const checkoutRouter = Router();

const MAX_LINES = 12;
// Keeps one buyer from holding the whole shelf.
const MAX_QUANTITY_PER_WATCH = 2;

const shortText = (label) => z.string().trim().min(1, `${label} is required`).max(200);

const checkoutSchema = z.object({
  checkoutKey: z.uuid(),
  customer: z.object({
    name: shortText('Name'),
    email: z.email('Enter a valid email address').max(200),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ]{7,20}$/, 'Enter a valid phone number'),
    address: shortText('Address'),
    city: shortText('City'),
    state: shortText('State'),
  }),
  items: z
    .array(
      z.object({
        productId: z.int().positive(),
        quantity: z.int().min(1).max(MAX_QUANTITY_PER_WATCH),
      }),
    )
    .min(1, 'Your bag is empty')
    .max(MAX_LINES)
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      'Each watch may appear once',
    ),
});

checkoutRouter.post('/', checkoutLimit, async (req, res) => {
  const request = parseOrThrow(checkoutSchema, req.body);
  res.status(201).json(await checkout(request));
});
