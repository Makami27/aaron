// Builds the Express app: middleware and route wiring. It does not start a server.
import express from 'express';
import { healthRouter } from './routes/health.js';
import { errorHandler, routeNotFound } from './middleware/errorHandler.js';

export const app = express();

app.use(express.json());

app.use('/api/health', healthRouter);

app.use('/api', routeNotFound);
app.use(errorHandler);
