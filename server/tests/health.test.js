// The smallest test: the app answers and can reach PostgreSQL.
import request from 'supertest';
import { expect, test } from 'vitest';
import { app } from '../src/app.js';

test('health check reports ok when the database is reachable', async () => {
  const response = await request(app).get('/api/health');
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});
