// Builds the Express app: middleware and route wiring. It does not start a server.
import compression from 'compression';
import express from 'express';
import { config } from './config.js';
import { healthRouter } from './routes/health.js';
import { adminRouter } from './routes/admin.js';
import { checkoutRouter } from './routes/checkout.js';
import { ordersRouter } from './routes/orders.js';
import { paystackWebhookRouter } from './routes/paystackWebhook.js';
import { productsRouter } from './routes/products.js';
import { serveClient } from './middleware/clientFiles.js';
import { cors } from './middleware/cors.js';
import { errorHandler, routeNotFound } from './middleware/errorHandler.js';

export const app = express();

// Behind a hosting proxy, req.ip must be the visitor, not the proxy, or rate limits are shared.
if (config.trustProxy !== false) app.set('trust proxy', config.trustProxy);

app.use(compression());
app.use('/api', cors);
// Before express.json, because the webhook needs the raw body.
app.use('/api/webhooks/paystack', paystackWebhookRouter);
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/products', productsRouter);
app.use('/api/checkout', checkoutRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);

app.use('/api', routeNotFound);
serveClient(app);
app.use(errorHandler);
