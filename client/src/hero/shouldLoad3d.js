// Decides whether this visitor should download the 3D watch. When in doubt, the answer is no,
// because the poster already shows the watch.

const SLOW_CONNECTIONS = ['slow-2g', '2g', '3g'];
// 100 KB per second is roughly the line between 3G and 4G.
const SLOW_BYTES_PER_SECOND = 100_000;
const MS_PER_SECOND = 1000;

function reportsSlowConnection() {
  // Only Chromium browsers have navigator.connection. Others are judged by the poster instead.
  const connection = navigator.connection;
  if (!connection) return false;
  return connection.saveData || SLOW_CONNECTIONS.includes(connection.effectiveType);
}

function posterDownloadedSlowly(posterUrl) {
  const timing = performance.getEntriesByName(posterUrl).find((entry) => entry.transferSize > 0);
  if (!timing) return false; // It came from the cache, so it tells us nothing.
  const tookSeconds = (timing.responseEnd - timing.requestStart) / MS_PER_SECOND;
  return timing.transferSize / tookSeconds < SLOW_BYTES_PER_SECOND;
}

function supportsWebgl() {
  return Boolean(document.createElement('canvas').getContext('webgl2'));
}

export function shouldLoad3d(posterUrl) {
  const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersStill || reportsSlowConnection()) return false;
  return !posterDownloadedSlowly(posterUrl) && supportsWebgl();
}

// Runs `callback` once the page has finished loading and the browser has nothing better to do.
export function whenPageIsIdle(callback) {
  const runWhenIdle = () => (window.requestIdleCallback ?? setTimeout)(callback);
  if (document.readyState === 'complete') runWhenIdle();
  else window.addEventListener('load', runWhenIdle, { once: true });
}
