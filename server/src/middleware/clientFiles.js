// Serves the built React app. Unknown addresses get index.html so React Router can handle them.
import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CLIENT_DIST = fileURLToPath(new URL('../../../client/dist', import.meta.url));

export function serveClient(app) {
  if (!existsSync(CLIENT_DIST)) return;
  // Vite puts a content hash in these names, so they can be cached forever.
  app.use('/assets', express.static(`${CLIENT_DIST}/assets`, { immutable: true, maxAge: '1y' }));
  app.use(express.static(CLIENT_DIST, { maxAge: '1h' }));
  app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: CLIENT_DIST, maxAge: 0 }));
}
