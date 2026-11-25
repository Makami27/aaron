// Serves page.html through Vite and returns the ready page inside headless Chrome.
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { openChrome } from './browser.mjs';

export async function openStudio() {
  const server = await createServer({
    root: fileURLToPath(new URL('.', import.meta.url)),
    logLevel: 'error',
    server: { port: 5199, fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
  });
  await server.listen();
  const browser = await openChrome();
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error('studio page error:', error.message));
  page.setDefaultTimeout(120_000);
  await page.goto('http://localhost:5199/page.html');
  await page.waitForFunction(() => document.title === 'ready', { timeout: 60_000 });
  const close = () => Promise.all([browser.close(), server.close()]);
  return { page, close };
}
