// HTTP for the admin. Everything below requireAdmin needs a session.
import cookieParser from 'cookie-parser';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { loginLimit } from '../middleware/rateLimits.js';
import { SESSION_COOKIE, requireAdmin } from '../middleware/requireAdmin.js';
import { parseOrThrow } from '../middleware/validate.js';
import { SESSION_HOURS, signIn, signOut } from '../services/adminAuth.js';
import { advanceOrder, listOrders } from '../services/adminOrders.js';
import * as adminProducts from '../services/adminProducts.js';

export const adminRouter = Router();

const HOUR_MS = 3_600_000;

// SameSite=Strict: other websites can't make the admin's browser send this cookie.
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.isProduction,
  path: '/api/admin',
};

const text = z.string().trim().min(1).max(500);
const imagePath = z
  .string()
  .regex(/^(\/|https:\/\/)/, 'Use a path that starts with / or an https address');

const productSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/, 'Use small letters, numbers and dashes'),
  name: text,
  description: text,
  priceKobo: z.int().positive().max(2_000_000_000),
  caseMetal: z.enum(['steel', 'gold']),
  caseSizeMm: z.int().min(28).max(50),
  strap: text,
  groundColor: z.string().regex(/^#[0-9a-f]{6}$/, 'Use a colour like #1d2f6f'),
  imageFront: imagePath,
  imageSide: imagePath,
  imageStone: imagePath,
  isActive: z.boolean(),
});
const newProductSchema = productSchema.extend({ stock: z.int().min(0).max(10_000) });
const stockChangeSchema = z.object({ change: z.int().min(-10_000).max(10_000) });
const advanceSchema = z.object({ to: z.enum(['packed', 'shipped', 'delivered']) });
const loginSchema = z.object({ password: z.string().max(200) });

const readId = (req) => parseOrThrow(z.coerce.number().int().positive(), req.params.id);

adminRouter.use(cookieParser());

adminRouter.post('/login', loginLimit, async (req, res) => {
  const { password } = parseOrThrow(loginSchema, req.body);
  const token = await signIn(password);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_HOURS * HOUR_MS });
  res.sendStatus(204);
});

adminRouter.post('/logout', async (req, res) => {
  await signOut(req.cookies[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.sendStatus(204);
});

adminRouter.use(requireAdmin);

adminRouter.get('/products', async (req, res) => {
  res.json({ products: await adminProducts.listAllProducts() });
});

adminRouter.post('/products', async (req, res) => {
  const product = parseOrThrow(newProductSchema, req.body);
  res.status(201).json({ product: await adminProducts.createProduct(product) });
});

adminRouter.put('/products/:id', async (req, res) => {
  const product = parseOrThrow(productSchema, req.body);
  res.json({ product: await adminProducts.editProduct(readId(req), product) });
});

adminRouter.post('/products/:id/stock', async (req, res) => {
  const { change } = parseOrThrow(stockChangeSchema, req.body);
  res.json({ product: await adminProducts.changeStock(readId(req), change) });
});

adminRouter.get('/orders', async (req, res) => {
  res.json({ orders: await listOrders() });
});

adminRouter.post('/orders/:id/advance', async (req, res) => {
  const { to } = parseOrThrow(advanceSchema, req.body);
  res.json({ order: await advanceOrder(readId(req), to) });
});
