// Talks to the server. Every failure becomes an ApiError with the server's code and message.

// Where the API lives. Empty (the default) means this site's own /api, which the dev server and the
// production host both proxy to the Express server. Set VITE_API_URL at build time only to call an
// API on another origin; that origin must then be in the server's CORS_ORIGINS.
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'OFFLINE',
      'We could not reach the shop. Check your connection and try again.',
    );
  }
  if (response.status === 204) return null;
  const json = await response.json().catch(() => null);
  if (response.ok) return json;
  const { code = 'SERVER_ERROR', message = 'Something broke on our side. Try again.' } =
    json?.error ?? {};
  throw new ApiError(code, message);
}
