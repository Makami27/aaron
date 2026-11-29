// Captures the landing page at scroll progress 0, 0.1 … 1.0 plus the storyboard's extra holds,
// in TikTok portrait (360x640 @3x = 1080x1920, ?record mode) and desktop (1440x900, visitor mode).
// For every frame it saves a PNG and what window.__aaron.dump() reported (camera, parts,
// renderer.info), then a contact sheet with the TikTok safe zones drawn on.
// In ?record portrait it also checks STORYBOARD §1.5's zone rules on every frame (text from the
// DOM and 3D text boxes; dial and focal parts from projected vertices) and exits with code 1 if
// anything that must stay clear of TikTok's UI is inside it.
//
// Needs the Vite dev server (window.__aaron only exists in dev): npm run dev:client
// Usage: node scripts/capture.mjs [--url http://localhost:5173/] [--only portrait|desktop|overlap]
//          [--visitor] [--record] [--skip-overlap] [--steps 10] [--extra 0.64,0.935] [--time 0] [--autoplay 8]
//   --visitor   capture portrait in visitor mode instead of ?record
//   --record    capture desktop in ?record mode too
//   --time      frozen scene clock for every still (default 4.5 s: intro done, S1 yaw sway at 0)
//   --autoplay  after the stills, runs __aaron.autoplay(seconds) and records frame timings
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  DESKTOP,
  PORTRAIT,
  landingUrl,
  openChrome,
  openLanding,
  webglRendererName,
} from './lib/browser.mjs';
import {
  EXIT_PASS,
  LAND_PASS,
  SAFE_ZONES,
  ZONE_RULES,
  focalRanges,
} from '../client/src/landing/storyboard.js';

const { values: options } = parseArgs({
  options: {
    url: { type: 'string', default: process.env.CAPTURE_URL ?? 'http://localhost:5173/' },
    out: { type: 'string', default: 'captures' },
    steps: { type: 'string', default: '10' },
    extra: { type: 'string', default: '0.64,0.935' },
    time: { type: 'string', default: '4.5' },
    settle: { type: 'string', default: '400' },
    ready: { type: 'string', default: '30000' },
    only: { type: 'string' },
    autoplay: { type: 'string' },
    visitor: { type: 'boolean', default: false },
    record: { type: 'boolean', default: false },
    'skip-overlap': { type: 'boolean', default: false },
  },
});

const VIEWPORTS = {
  portrait: { ...PORTRAIT, safeZones: true, isRecordMode: !options.visitor },
  desktop: { ...DESKTOP, safeZones: false, isRecordMode: options.record },
};

const steps = Number(options.steps);
const extras = options.extra ? options.extra.split(',').map(Number) : [];
const progressList = [...Array.from({ length: steps + 1 }, (_, i) => i / steps), ...extras].sort(
  (a, b) => a - b,
);
const isStep = (progress) => Math.abs(progress * steps - Math.round(progress * steps)) < 1e-9;
const label = (progress) => (isStep(progress) ? progress.toFixed(1) : String(progress));

// The rectangle (in % of the viewport) that zone-checked things must stay inside.
const SAFE_RECT = {
  x0: 0,
  x1: (1 - SAFE_ZONES.right) * 100,
  y0: SAFE_ZONES.top * 100,
  y1: (1 - SAFE_ZONES.bottom) * 100,
};
const FOCAL = focalRanges();
const EPSILON = 1e-6;

// Everything in one frame that must stay out of TikTok's zones, by category.
function zoneSubjects(dump, progress) {
  const subjects = [];
  for (const [name, text] of Object.entries(dump.dom ?? {})) {
    if (text.opacity >= ZONE_RULES.textMinOpacity && text.screen) {
      subjects.push({ category: 'text', name, opacity: text.opacity, screen: text.screen });
    }
  }
  for (const [name, part] of Object.entries(dump.parts ?? {})) {
    const opacity = part.fillOpacity;
    if (opacity !== undefined && opacity >= ZONE_RULES.textMinOpacity && part.screen) {
      subjects.push({ category: 'text (3D)', name, opacity, screen: part.screen });
    }
  }
  // v2.6: S5's outer parts may pass through the zones while they leave (S5 t 0-0.3).
  // v2.7: and S6's, while each flies home (the dial lands through the top).
  const isExiting = (name) =>
    (EXIT_PASS.parts.includes(name) &&
      progress >= EXIT_PASS.from - EPSILON &&
      progress <= EXIT_PASS.to + EPSILON) ||
    LAND_PASS.some(
      ({ part, from, to }) =>
        part === name && progress >= from - EPSILON && progress <= to + EPSILON,
    );
  const parts = [
    ...ZONE_RULES.alwaysParts
      .filter((name) => !isExiting(name))
      .map((name) => ({ name, category: 'part' })),
    ...FOCAL.filter(({ from, to }) => progress >= from - EPSILON && progress <= to + EPSILON).map(
      ({ part, stop }) => ({ name: part, category: `focal (${stop})` }),
    ),
  ];
  for (const { name, category } of parts) {
    const part = dump.parts?.[name];
    if (part?.visible && part.screen) subjects.push({ category, name, screen: part.screen });
  }
  return subjects;
}

function zoneViolations(dump, progress) {
  return zoneSubjects(dump, progress).flatMap((subject) => {
    const { x0, x1, y0, y1 } = subject.screen;
    // Entirely outside the frame (S5's outer parts after they leave): not under TikTok's UI.
    if (x1 < 0 || x0 > 100 || y1 < 0 || y0 > 100) return [];
    const breaks = [
      x0 < SAFE_RECT.x0 && `left edge x ${x0}% < 0%`,
      x1 > SAFE_RECT.x1 && `x ${x1}% > ${SAFE_RECT.x1}% (right zone)`,
      y0 < SAFE_RECT.y0 && `y ${y0}% < ${SAFE_RECT.y0}% (top zone)`,
      y1 > SAFE_RECT.y1 && `y ${y1}% > ${SAFE_RECT.y1}% (bottom zone)`,
    ].filter(Boolean);
    return breaks.map((problem) => ({ progress, ...subject, problem }));
  });
}

function contactSheetHtml(title, viewport, frames) {
  const thumbWidth = viewport.width > viewport.height ? 340 : 230;
  const zone = viewport.safeZones
    ? `<div class="z" style="left:0;right:0;top:0;height:${SAFE_ZONES.top * 100}%"></div>
       <div class="z" style="top:0;bottom:0;right:0;width:${SAFE_ZONES.right * 100}%"></div>
       <div class="z" style="left:0;right:0;bottom:0;height:${SAFE_ZONES.bottom * 100}%"></div>`
    : '';
  const cells = frames
    .map(
      ({ progress, file, zones }) => `
      <figure><div class="f"><img src="${file}">${zone}</div>
      <figcaption>p ${label(progress)}${zones?.length ? ' <b class="bad">ZONE ✗</b>' : ''}</figcaption></figure>`,
    )
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>${title}</title>
  <style>
    body { margin: 0; padding: 16px; background: #222; color: #ddd; font: 14px system-ui; }
    h1 { font-size: 16px; margin: 0 0 12px; font-weight: 500; }
    main { display: flex; flex-wrap: wrap; gap: 12px; }
    figure { margin: 0; width: ${thumbWidth}px; }
    .f { position: relative; aspect-ratio: ${viewport.width} / ${viewport.height}; }
    img { width: 100%; height: 100%; display: block; }
    .z { position: absolute; background: rgba(255, 0, 60, 0.22); outline: 1px solid rgba(255,0,60,.7); }
    figcaption { padding-top: 4px; }
    .bad { color: #ff5c7a; }
  </style>
  <h1>${title}${viewport.safeZones ? ' — red = TikTok UI zones' : ''}</h1>
  <main>${cells}</main>`;
}

// Desktop text-overlap check (live-site fix F): at these visitor window sizes, no visible DOM text
// box may overlap another, or the header's content (wordmark, nav). The two headers cross-fade in
// S6 (one replaces the other), so a header-header pair doesn't count.
const OVERLAP_SIZES = [
  [980, 535],
  [1366, 657],
  [1440, 789],
  [1920, 969],
];
const VISIBLE_OPACITY = 0.05;
// Header content boxes (brand, nav) of the minimal and the full header.
const isHeader = (name) => /^(miniHeader|header)(Brand|Nav)$/.test(name);
const OVERLAP_SLACK = 0.05; // % of the viewport: boxes that only touch don't count

function textOverlaps(dump) {
  const boxes = Object.entries(dump.dom ?? {}).filter(
    ([, text]) =>
      text.opacity >= VISIBLE_OPACITY &&
      text.screen.x1 - text.screen.x0 > 0 &&
      text.screen.y1 - text.screen.y0 > 0,
  );
  const found = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const [nameA, a] = boxes[i];
      const [nameB, b] = boxes[j];
      if (isHeader(nameA) && isHeader(nameB)) continue;
      const overlapX = Math.min(a.screen.x1, b.screen.x1) - Math.max(a.screen.x0, b.screen.x0);
      const overlapY = Math.min(a.screen.y1, b.screen.y1) - Math.max(a.screen.y0, b.screen.y0);
      if (overlapX > OVERLAP_SLACK && overlapY > OVERLAP_SLACK) {
        found.push({ a: nameA, b: nameB, boxA: a.screen, boxB: b.screen });
      }
    }
  }
  return found;
}

async function checkDesktopOverlaps(browser) {
  const failures = [];
  for (const [width, height] of OVERLAP_SIZES) {
    const viewport = { width, height, scale: 1 };
    const dir = resolve(options.out, 'overlap', `${width}x${height}`);
    await mkdir(dir, { recursive: true });
    const url = landingUrl(options.url, false);
    const { context, page } = await openLanding(browser, viewport, url, Number(options.ready));
    await page.evaluate((seconds) => window.__aaron.freezeTime(seconds), Number(options.time));
    const frames = [];
    for (const progress of progressList) {
      await page.evaluate((p) => window.__aaron.setProgress(p), progress);
      await page.waitForTimeout(Number(options.settle));
      const dump = await page.evaluate(() => window.__aaron.dump());
      const overlaps = textOverlaps(dump);
      frames.push({ progress, dom: dump.dom, overlaps });
      if (overlaps.length > 0) {
        const file = `p${label(progress)}.png`;
        await page.screenshot({ path: resolve(dir, file) });
        for (const overlap of overlaps)
          failures.push({
            size: `${width}x${height}`,
            progress,
            file: resolve(dir, file),
            ...overlap,
          });
      }
    }
    await writeFile(
      resolve(dir, 'overlap.json'),
      JSON.stringify({ url: url.href, viewport, frames }, null, 2),
    );
    await context.close();
    const count = frames.reduce((sum, frame) => sum + frame.overlaps.length, 0);
    console.log(`overlap ${width}x${height}: ${count === 0 ? 'OK' : `${count} overlap(s)`}`);
  }
  return failures;
}

async function captureViewport(browser, name, viewport) {
  const url = landingUrl(options.url, viewport.isRecordMode);
  const size = `${viewport.width * viewport.scale}x${viewport.height * viewport.scale}`;
  const dir = resolve(options.out, size);
  await mkdir(dir, { recursive: true });
  const { context, page, problems, isReady } = await openLanding(
    browser,
    viewport,
    url,
    Number(options.ready),
  );
  await page.evaluate((seconds) => window.__aaron.freezeTime(seconds), Number(options.time));
  // TikTok's UI only covers the recorded video, so only ?record portrait frames are checked.
  const checksZones = viewport.safeZones && viewport.isRecordMode;

  const frames = [];
  for (const progress of progressList) {
    await page.evaluate((p) => window.__aaron.setProgress(p), progress);
    await page.waitForTimeout(Number(options.settle));
    const dump = await page.evaluate(() => window.__aaron.dump());
    const file = `p${label(progress)}.png`;
    await page.screenshot({ path: resolve(dir, file) });
    const zones = checksZones ? zoneViolations(dump, progress) : null;
    frames.push({ progress, file, dump, zones });
    console.log(`${name} p ${label(progress)} → ${file}${zones?.length ? ' ZONE ✗' : ''}`);
  }

  let autoplay = null;
  if (options.autoplay) {
    await page.evaluate(() => window.__aaron.freezeTime(null));
    autoplay = await page.evaluate((s) => window.__aaron.autoplay(s), Number(options.autoplay));
    console.log(`${name} autoplay ${options.autoplay}s:`, autoplay);
  }

  const report = {
    url: url.href,
    viewport,
    output: size,
    capturedAt: new Date().toISOString(),
    browser: browser.version(),
    webglRenderer: await page.evaluate(webglRendererName),
    canvasReady: isReady,
    sceneTime: Number(options.time),
    sections: await page.evaluate(() => window.__aaron.sections()),
    zoneCheck: checksZones
      ? {
          safeRect: SAFE_RECT,
          rules: ZONE_RULES,
          focal: FOCAL,
          exitPass: EXIT_PASS,
          landPass: LAND_PASS,
        }
      : null,
    frames,
    autoplay,
    console: problems,
  };
  await writeFile(resolve(dir, 'capture.json'), JSON.stringify(report, null, 2));
  await context.close();

  // The contact sheet gets its own 1x page, so it isn't three times the size.
  const title = `${name} ${size} (${viewport.width}x${viewport.height} @${viewport.scale}x) — ${url.href}`;
  await writeFile(resolve(dir, 'contact.html'), contactSheetHtml(title, viewport, frames));
  const sheet = await browser.newPage({ viewport: { width: 1660, height: 800 } });
  await sheet.goto(pathToFileURL(resolve(dir, 'contact.html')).href, { waitUntil: 'load' });
  await sheet.screenshot({ path: resolve(dir, 'contact.png'), fullPage: true });
  await sheet.close();
  const violations = frames.flatMap((frame) => frame.zones ?? []);
  return { name, dir, isReady, problems: problems.length, checksZones, violations };
}

const browser = await openChrome();
try {
  const names = options.only ? [options.only] : Object.keys(VIEWPORTS);
  for (const name of names.filter((n) => n !== 'overlap')) {
    const result = await captureViewport(browser, name, VIEWPORTS[name]);
    console.log(
      `${result.name}: ${result.dir} (canvas ready: ${result.isReady}, console warnings/errors: ${result.problems})`,
    );
    if (!result.checksZones) continue;
    if (result.violations.length === 0) {
      console.log(
        `${result.name}: safe zones OK (text, ${ZONE_RULES.alwaysParts.join(', ')}, focal parts)`,
      );
      continue;
    }
    process.exitCode = 1;
    console.error(`${result.name}: ${result.violations.length} safe-zone violation(s):`);
    for (const v of result.violations) {
      console.error(`  p ${label(v.progress)} ${v.category} "${v.name}": ${v.problem}`);
    }
  }
  const runsOverlap = options.only ? options.only === 'overlap' : !options['skip-overlap'];
  if (runsOverlap) {
    const failures = await checkDesktopOverlaps(browser);
    if (failures.length === 0) {
      console.log(`desktop text overlap OK (${OVERLAP_SIZES.map((s) => s.join('x')).join(', ')})`);
    } else {
      process.exitCode = 1;
      console.error(`desktop text overlap: ${failures.length} overlap(s):`);
      for (const f of failures) {
        console.error(`  ${f.size} p ${label(f.progress)} "${f.a}" × "${f.b}" → ${f.file}`);
      }
    }
  }
} finally {
  await browser.close();
}
