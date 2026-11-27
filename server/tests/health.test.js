// The smallest tests: the app answers, and can reach PostgreSQL when asked to.
import request from 'supertest';
import { expect, test, vi } from 'vitest';
import { app } from '../src/app.js';
import { pool } from '../src/db/pool.js';

test('health check answers without touching the database', async () => {
  const query = vi.spyOn(pool, 'query');
  const response = await request(app).get('/api/health');
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
  expect(response.headers['cache-control']).toBe('no-store');
  expect(query).not.toHaveBeenCalled();
  query.mockRestore();
});

test('database health check reports ok when the database is reachable', async () => {
  const response = await request(app).get('/api/health/db');
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok', database: 'ok' });
});
