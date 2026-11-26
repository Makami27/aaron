// Shared by capture.mjs and record.mjs: opens the installed Chrome (no Playwright browser download)
// and a page with window.__aaron ready to drive.
import { chromium } from 'playwright';

const DEFAULT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GPU_ARGS = [
  '--enable-gpu',
  '--ignore-gpu-blocklist',
  '--use-angle=default',
  '--enable-webgl',
];

// The TikTok portrait frame: 360x640 CSS px at 3x = 1080x1920 output (STORYBOARD.md §1.5).
export const PORTRAIT = { width: 360, height: 640, scale: 3 };
export const DESKTOP = { width: 1440, height: 900, scale: 1 };

export const openChrome = () =>
  chromium.launch({ executablePath: process.env.CHROME_PATH ?? DEFAULT_CHROME, args: GPU_ARGS });

// Captures and recordings always render at full quality (STORYBOARD.md §1.10): ?record implies it,
// and visitor-mode captures ask for it with ?quality=full. Pass isFullQuality false to measure what
// live visitors get (adaptive resolution, cheaper post-processing).
export function landingUrl(base, isRecordMode, isFullQuality = true) {
  const url = new URL(base);
  if (isRecordMode) url.searchParams.set('record', '');
  else if (isFullQuality) url.searchParams.set('quality', 'full');
  return url;
}

// Opens the page, waits for window.__aaron and the first drawn frames, and collects console
// warnings and errors into `problems`.
export async function openLanding(browser, viewport, url, readyMs) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.scale,
  });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      problems.push({ type: message.type(), text: message.text() });
    }
  });
  page.on('pageerror', (error) => problems.push({ type: 'pageerror', text: error.message }));

  await page.goto(url.href, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__aaron, null, { timeout: 15_000 });
  } catch {
    throw new Error(`window.__aaron not found on ${url.href}. Is this the Vite dev server?`);
  }
  const isReady = await page.evaluate((ms) => window.__aaron.whenReady(ms), readyMs);
  return { context, page, problems, isReady };
}

export function webglRendererName() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'no WebGL2';
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}
