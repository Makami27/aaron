// Lets a browser on an allowed origin call the API from another domain (CORS). Only origins in
// CORS_ORIGINS get the headers; everyone else gets none, so the browser blocks the response.
// Cookies are not allowed cross-origin: the admin cookie is SameSite=Strict, so admin only works
// when the client and API share an origin (the /api proxy on the frontend host).
import { config } from '../config.js';

const ALLOWED_METHODS = 'GET, POST, PATCH, DELETE, OPTIONS';
const PREFLIGHT_CACHE_SECONDS = 600;

export function cors(req, res, next) {
  const origin = req.get('Origin');
  if (!origin || !config.corsOrigins.includes(origin)) return next();

  res.set('Access-Control-Allow-Origin', origin);
  res.append('Vary', 'Origin');
  if (req.method !== 'OPTIONS') return next();

  res.set({
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': String(PREFLIGHT_CACHE_SECONDS),
  });
  res.status(204).end();
}
