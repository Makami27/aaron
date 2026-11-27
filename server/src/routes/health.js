// Health checks.
//   GET /api/health     the process is up. No database query, so uptime monitors and the host's
//                       own health check never wake a scale-to-zero database.
//   GET /api/health/db  the database is reachable too.
import { Router } from 'express';
import { pool } from '../db/pool.js';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ status: 'ok' });
});

healthRouter.get('/db', async (req, res) => {
  await pool.query('SELECT 1');
  res.set('Cache-Control', 'no-store');
  res.json({ status: 'ok', database: 'ok' });
});
