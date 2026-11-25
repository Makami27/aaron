// Health check: proves the server is up and can reach the database.
import { Router } from 'express';
import { pool } from '../db/pool.js';

export const healthRouter = Router();

healthRouter.get('/', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});
