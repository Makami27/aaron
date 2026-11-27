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

// The free API host sleeps after 15 idle minutes and takes up to a minute to wake (DEPLOY.md). The
// landing page calls this as soon as it opens, so the API is awake by the time a visitor reaches
// the price or the shop. /api/health doesn't query the database, so it never wakes that too.
// Production only: on the dev server the API is local and always awake.
export function wakeApi() {
  if (!import.meta.env.PROD) return;
  fetch(`${API_BASE}/api/health`, { cache: 'no-store' }).catch(() => {});
}
