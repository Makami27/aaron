// Measures the landing page in real Chrome on a throttled connection.
// Usage: node measure-hero.mjs <label> [--pretend-fast]
//   --pretend-fast tells the page it is on 4G, so the 3D loads even though the network is slow.
import { appendFile } from 'node:fs/promises';
import { openChrome } from './assets/browser.mjs';

const URL_TO_MEASURE = process.env.MEASURE_URL ?? 'http://localhost:3000/';
const RUNS = 3;
const SETTLE_MS = 4_000;
const GIVE_UP_MS = 90_000;
// The same numbers Chrome DevTools uses for these presets. Throughput is bytes per second.
const NETWORKS = {
  'Slow 3G': { downloadThroughput: 50_000, uploadThroughput: 50_000, latency: 2_000 },
  'Fast 3G': { downloadThroughput: 180_000, uploadThroughput: 84_375, latency: 562.5 },
  Unthrottled: { downloadThroughput: -1, uploadThroughput: -1, latency: 0 },
};
const CPU_SLOWDOWN = 4;

const [label = 'run', flag] = process.argv.slice(2);

function watchLargestPaint() {
  window.largestPaint = 0;
  new PerformanceObserver((list) => {
    window.largestPaint = list.getEntries().at(-1).startTime;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
}

function readTimings() {
  const mark = (name) => performance.getEntriesByName(name)[0]?.startTime ?? null;
  return {
    firstPaint: mark('first-contentful-paint'),
    largestPaint: window.largestPaint,
    poster: mark('hero-poster-ready'),
    watch3d: mark('hero-3d-ready'),
    effectiveType: navigator.connection?.effectiveType,
  };
}

async function measureOnce(browser, network) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await page.evaluateOnNewDocument(watchLargestPaint);
  if (flag === '--pretend-fast') {
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g', saveData: false },
      });
    });
  }
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...network });

  let bytes = 0;
  let bytesAtLoad = 0;
  cdp.on('Network.loadingFinished', (event) => (bytes += event.encodedDataLength));
  page.once('load', () => (bytesAtLoad = bytes));
  await page.goto(URL_TO_MEASURE, { waitUntil: 'networkidle0', timeout: GIVE_UP_MS });
  await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
  const timings = await page.evaluate(readTimings);
  await context.close();
  return { ...timings, totalKb: bytes / 1024, kbAtLoad: bytesAtLoad / 1024 };
}

const median = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const seconds = (ms) => (ms === null ? 'not loaded' : `${(ms / 1000).toFixed(1)} s`);

const browser = await openChrome();
const rows = [];
for (const [name, network] of Object.entries(NETWORKS)) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await measureOnce(browser, network));
  const pick = (key) => (runs[0][key] === null ? null : median(runs.map((run) => run[key])));
  rows.push(
    `| ${label} | ${name} | ${seconds(pick('firstPaint'))} | ${seconds(pick('largestPaint'))} | ${seconds(pick('poster'))} | ${seconds(pick('watch3d'))} | ${pick('totalKb').toFixed(0)} KB | ${runs[0].effectiveType} |`,
  );
  console.log(rows.at(-1));
}
await browser.close();
if (process.env.MEASURE_OUTPUT)
  await appendFile(process.env.MEASURE_OUTPUT, `${rows.join('\n')}\n`);
