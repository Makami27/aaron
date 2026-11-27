// Cross-origin access is off unless the origin is listed in CORS_ORIGINS (vitest.config.js).
import request from 'supertest';
import { expect, test } from 'vitest';
import { app } from '../src/app.js';

const ALLOWED = 'https://shop.example.test';

test('an allowed origin gets CORS headers, and its preflight is answered', async () => {
  const response = await request(app).get('/api/health').set('Origin', ALLOWED);
  expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
  expect(response.headers.vary).toContain('Origin');

  const preflight = await request(app)
    .options('/api/checkout')
    .set('Origin', ALLOWED)
    .set('Access-Control-Request-Method', 'POST');
  expect(preflight.status).toBe(204);
  expect(preflight.headers['access-control-allow-methods']).toContain('POST');
  expect(preflight.headers['access-control-allow-credentials']).toBeUndefined();
});

test('any other origin gets no CORS headers', async () => {
  const response = await request(app).get('/api/health').set('Origin', 'https://evil.example.test');
  expect(response.status).toBe(200);
  expect(response.headers['access-control-allow-origin']).toBeUndefined();
});
