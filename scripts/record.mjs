// Records the landing page frame by frame, so no frame is ever dropped however slow the machine is.
// For frame i it freezes the scene clock at i / fps, sets the scroll progress along the same eased
// path as __aaron.autoplay, screenshots the frame, and at the end asks ffmpeg for an MP4.
// Portrait 360x640 @3x = 1080x1920, in ?record mode (STORYBOARD.md §13).
//
// Needs the Vite dev server: npm run dev:client
// Usage: node scripts/record.mjs [--seconds 30] [--fps 60] [--from 1] [--to 6] [--name full]
//          [--url http://localhost:5173/] [--out recordings]
//   Short clip of the exploded view: node scripts/record.mjs --seconds 12 --from 4 --to 4 --name s4
import { spawnSync } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { PORTRAIT, landingUrl, openChrome, openLanding } from './lib/browser.mjs';

const { values: options } = parseArgs({
  options: {
    url: { type: 'string', default: process.env.CAPTURE_URL ?? 'http://localhost:5173/' },
    out: { type: 'string', default: 'recordings' },
    seconds: { type: 'string', default: '30' },
    fps: { type: 'string', default: '60' },
    from: { type: 'string', default: '1' },
    to: { type: 'string' },
    name: { type: 'string' },
    ready: { type: 'string', default: '30000' },
  },
});

const SCREENSHOT_TIMEOUT_MS = 120_000;
const fps = Number(options.fps);
const frameCount = Math.round(Number(options.seconds) * fps);
const fromSection = Number(options.from);
const toSection = options.to ? Number(options.to) : undefined;
const name = options.name ?? `s${fromSection}-${toSection ?? 'end'}-${options.seconds}s`;
const dir = resolve(options.out, name);
const framesDir = resolve(dir, 'frames');
const videoPath = resolve(dir, `${name}.mp4`);

const ffmpegArgs = [
  '-y',
  '-framerate',
  String(fps),
  '-i',
  resolve(framesDir, '%05d.png'),
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '14',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
  videoPath,
];

await rm(framesDir, { recursive: true, force: true });
await mkdir(framesDir, { recursive: true });

const browser = await openChrome();
let problems = [];
try {
  const url = landingUrl(options.url, true);
  const landing = await openLanding(browser, PORTRAIT, url, Number(options.ready));
  const { page } = landing;
  problems = landing.problems;
  if (!landing.isReady) console.warn('The canvas did not report ready; recording anyway.');

  const { from, to } = await page.evaluate(
    ([a, b]) => window.__aaron.range(a, b),
    [fromSection, toSection],
  );
  console.log(`Recording ${frameCount} frames, progress ${from} → ${to}, into ${framesDir}`);
  const startedAt = Date.now();

  for (let i = 0; i < frameCount; i++) {
    const f = frameCount === 1 ? 0 : i / (frameCount - 1);
    await page.evaluate(
      async ({ time, f, from, to }) => {
        window.__aaron.freezeTime(time);
        await window.__aaron.setProgress(from + (to - from) * window.__aaron.ramp(f));
      },
      { time: i / fps, f, from, to },
    );
    // Nothing here is real time, so a slow frame on a busy machine just waits (2 min, then one
    // retry) instead of aborting a 20-minute recording.
    const path = resolve(framesDir, `${String(i).padStart(5, '0')}.png`);
    try {
      await page.screenshot({ path, timeout: SCREENSHOT_TIMEOUT_MS });
    } catch (error) {
      console.warn(`frame ${i}: ${error.message.split('\n')[0]}; retrying once`);
      await page.screenshot({ path, timeout: SCREENSHOT_TIMEOUT_MS });
    }
    if (i % fps === 0) {
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(0);
      console.log(`frame ${i}/${frameCount} (${seconds} s so far)`);
    }
  }
} finally {
  await browser.close();
}

if (problems.length > 0) console.log('Console warnings/errors:', problems);

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
if (!hasFfmpeg) {
  console.log(`ffmpeg is not installed. Frames are in ${framesDir}. Make the MP4 with:`);
  console.log(
    `ffmpeg ${ffmpegArgs.map((arg) => (arg.includes(' ') ? `"${arg}"` : arg)).join(' ')}`,
  );
} else {
  const result = spawnSync('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(`Video: ${videoPath}`);
}
