// Records the landing page frame by frame, so no frame is ever dropped however slow the machine is.
// For frame i it freezes the scene clock at i / fps, sets the scroll progress along the same eased
// path as __aaron.autoplay, screenshots the frame, and at the end asks ffmpeg for an MP4.
// Portrait 360x640 @3x = 1080x1920, in ?record mode (STORYBOARD.md §13).
//
// Needs the Vite dev server: npm run dev:client
// Usage: node scripts/record.mjs [--seconds 30] [--fps 60] [--from 1] [--to 6] [--name full]
//          [--url http://localhost:5173/] [--out recordings] [--start-time <s>] [--resume]
//   Short clip of the exploded view: node scripts/record.mjs --seconds 12 --from 4 --to 4 --name s4
//
// A full run (S1 to the end) is a loop (STORYBOARD §8, v2.7): its last frame (p 1) must equal its
// first (p 0). p 1 renders exactly p 0 at the same scene clock, but the clock moves on by
// (frames - 1) / fps over the video, and two things read it at p 0: the S1 word intro and the idle
// sway (§3). So the clock starts after the intro, at the time where the sway (yaw 9 s, pitch 13 s
// periods) is the same on the first and the last frame. Clips start at 0, with the intro.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { PORTRAIT, landingUrl, openChrome, openLanding } from './lib/browser.mjs';
import { S1 } from '../client/src/landing/storyboard.js';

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
    'start-time': { type: 'string' },
    resume: { type: 'boolean', default: false },
  },
});

// The S1 idle sway in degrees (Watch.jsx), at weight 1.
function sway(seconds) {
  const { yawDegrees, yawPeriod, pitchDegrees, pitchPeriod } = S1.idle;
  return [
    yawDegrees * Math.sin((2 * Math.PI * seconds) / yawPeriod),
    pitchDegrees * Math.sin((2 * Math.PI * seconds) / pitchPeriod),
  ];
}

// The first clock time after the word intro where the sway matches `span` seconds later.
function loopStartTime(span) {
  const introEnd = Math.max(...S1.words.map((word) => word.delay)) + S1.wordIntro.seconds;
  const repeat = S1.idle.yawPeriod * S1.idle.pitchPeriod; // the sway pattern repeats after this
  const mismatch = (t) => {
    const [a, b] = [sway(t), sway(t + span)];
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  };
  let best = introEnd;
  for (let t = introEnd; t < introEnd + repeat; t += 0.0005) {
    if (mismatch(t) < mismatch(best)) best = t;
  }
  // Golden-section refinement around the grid minimum.
  let [lo, hi] = [best - 0.0005, best + 0.0005];
  for (let i = 0; i < 60; i++) {
    const m1 = hi - (hi - lo) / 1.618;
    const m2 = lo + (hi - lo) / 1.618;
    if (mismatch(m1) < mismatch(m2)) hi = m2;
    else lo = m1;
  }
  const time = (lo + hi) / 2;
  return { time, mismatchDegrees: mismatch(time) };
}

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

// --resume keeps the frames already written (every frame depends only on its clock time and
// progress, so the rest of the run renders exactly as it would have).
if (!options.resume) await rm(framesDir, { recursive: true, force: true });
await mkdir(framesDir, { recursive: true });
const framePath = (i) => resolve(framesDir, `${String(i).padStart(5, '0')}.png`);
let firstFrame = 0;
while (options.resume && firstFrame < frameCount && existsSync(framePath(firstFrame))) firstFrame++;

const browser = await openChrome();
const url = landingUrl(options.url, true);
let problems = [];
let landing = null;

// Opens (or reopens) the page. The dev server's client reloads the page if its connection drops,
// for example when the machine sleeps and wakes; the run then reopens it and carries on.
async function open() {
  await landing?.context.close().catch(() => {});
  landing = await openLanding(browser, PORTRAIT, url, Number(options.ready));
  problems.push(...landing.problems);
  if (!landing.isReady) console.warn('The canvas did not report ready; recording anyway.');
  return landing.page;
}

const isPageGone = (error) =>
  /Execution context was destroyed|Target (page, context or browser )?closed|navigat/i.test(
    error.message,
  );

try {
  let page = await open();
  const { from, to } = await page.evaluate(
    ([a, b]) => window.__aaron.range(a, b),
    [fromSection, toSection],
  );
  const isLoop = from === 0 && to === 1;
  let startTime = 0;
  if (options['start-time'] !== undefined) startTime = Number(options['start-time']);
  else if (isLoop && frameCount > 1) {
    const loop = loopStartTime((frameCount - 1) / fps);
    startTime = loop.time;
    console.log(
      `Loop: scene clock starts at ${startTime.toFixed(6)} s (sway mismatch first/last frame ${loop.mismatchDegrees.toExponential(2)}°)`,
    );
  }
  console.log(
    `Recording ${frameCount} frames from frame ${firstFrame}, progress ${from} → ${to}, into ${framesDir}`,
  );
  const startedAt = Date.now();

  const renderFrame = async (i) => {
    const f = frameCount === 1 ? 0 : i / (frameCount - 1);
    await page.evaluate(
      async ({ time, f, from, to }) => {
        window.__aaron.freezeTime(time);
        await window.__aaron.setProgress(from + (to - from) * window.__aaron.ramp(f));
      },
      { time: startTime + i / fps, f, from, to },
    );
    // Nothing here is real time, so a slow frame on a busy machine just waits (2 min, then one
    // retry) instead of aborting a long recording.
    try {
      await page.screenshot({ path: framePath(i), timeout: SCREENSHOT_TIMEOUT_MS });
    } catch (error) {
      if (isPageGone(error)) throw error;
      console.warn(`frame ${i}: ${error.message.split('\n')[0]}; retrying once`);
      await page.screenshot({ path: framePath(i), timeout: SCREENSHOT_TIMEOUT_MS });
    }
  };

  for (let i = firstFrame; i < frameCount; i++) {
    for (let attempt = 1; ; attempt++) {
      try {
        await renderFrame(i);
        break;
      } catch (error) {
        if (!isPageGone(error) || attempt >= 3) throw error;
        console.warn(`frame ${i}: the page went away (${error.message.split('\n')[0]}); reopening`);
        page = await open();
      }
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
