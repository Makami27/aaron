// Review stills of the landing watch model (STORYBOARD §0.1, answer 1: front, back and exploded
// views before the GLB is exported), rendered in the landing scene at 360x640 @3x = 1080x1920.
// Each view poses the rig directly (camera, watchRoot, part offsets) and measures, per part:
//   - screen box (every vertex projected, % of the viewport), from __aaron.dump();
//   - how much of it shows: CSS px² where the part is the front-most surface, from an ID render
//     (glass doesn't hide what's under it), against the part rendered alone;
//   - whether that reads: mean L* of those pixels in the real frame against the background around
//     the part (ΔL*), and the spread of L* inside the part (detail).
//
// Needs the Vite dev server. Usage: node scripts/review-model.mjs [--url http://localhost:5173/]
//   [--model source|glb] [--out captures/s4-model]
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { PORTRAIT, openChrome, openLanding } from './lib/browser.mjs';
import { S4 } from '../client/src/landing/storyboard.js';

// sharp lives in the asset tools' dependencies.
const sharp = createRequire(new URL('../tools/package.json', import.meta.url))('sharp');

const { values: options } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:5173/' },
    model: { type: 'string', default: 'glb' },
    out: { type: 'string', default: 'captures/s4-model' },
    time: { type: 'string', default: '4.5' },
    // e.g. --env-sweep 0,60,120: extra exploded-hold stills with these env rotations (°)
    'env-sweep': { type: 'string' },
    // e.g. --views exploded-hold,bezel-p0.2: only these views
    views: { type: 'string' },
    // e.g. --at 0.6,0.66: the timeline's own frames at these progress values (no pose)
    at: { type: 'string' },
    // e.g. --offsets '{"crystal":50}': exploded offsets that override §2's
    offsets: { type: 'string' },
  },
});

// STORYBOARD §2: assembled centre (local z) of every part.
const PART_Z = {
  crystal: 4.5,
  bezel: 3.2,
  hands: 2.8,
  dial: 2.2,
  case: -1.2,
  mainplate: 0.6,
  gears: -0.4,
  bridges: -1.6,
  rotor: -3.2,
  caseback: -5.3,
};
// §2 / §6 (v2.5), from the page's own numbers; --offsets overrides them for trials.
const EXPLODED = { ...S4.offsets, ...(options.offsets ? JSON.parse(options.offsets) : {}) };
// §6 labels: label → part it points at.
const LABELS = Object.fromEntries(S4.labels.map(({ text, part }) => [text, part]));

// The landing look at S4's hold (§6 t 1.0, v2.5: env 420° = 60°), for the back and exploded views.
const S4_HOLD_LOOK = {
  background: { inner: '#dfe4ec', outer: '#aeb6c6', radius: 0.65 },
  light: { envRotationY: 420, envIntensity: 0.9, exposure: 1.0 },
  post: { vignette: 0.4, threshold: 0.88 },
};

const VIEWS = [
  // S1 t 0 exactly as the page shows it: the front 3/4 hero frame.
  { name: 'front-3q', progress: 0 },
  // S2 Bezel hold, where a crystal glare would lie over the dial.
  { name: 'bezel-p0.2', progress: 0.2 },
  {
    name: 'back',
    progress: 0.45,
    pose: {
      camera: [0, 0, 230],
      target: [0, 0, 0],
      position: [0, 0, 0],
      orientation: [0, 180, 0],
      strap: false,
      ...S4_HOLD_LOOK,
      light: { envRotationY: 20, envIntensity: 1.0, exposure: 1.0 },
    },
  },
  {
    name: 'back-3q',
    progress: 0.45,
    pose: {
      camera: [0, 0, 230],
      target: [0, 0, 0],
      position: [0, 0, 0],
      orientation: [20, 155, 0],
      strap: false,
      ...S4_HOLD_LOOK,
      light: { envRotationY: 20, envIntensity: 1.0, exposure: 1.0 },
    },
  },
  {
    name: 'exploded-t0.70',
    progress: 0.45,
    pose: {
      camera: [0, 292, 343],
      target: [0, -17, 0],
      position: [0, 0, 0],
      orientation: [-90, 0, 30],
      strap: false,
      offsets: EXPLODED,
      ...S4_HOLD_LOOK,
      light: { envRotationY: 346.5, envIntensity: 0.9, exposure: 1.0 },
      post: { vignette: 0.35, threshold: 0.88 },
    },
  },
  {
    name: 'exploded-hold',
    progress: 0.45,
    pose: {
      camera: [66, 271, 313],
      target: [0, -17, 0],
      position: [0, 0, 0],
      orientation: [-90, 0, 42],
      strap: false,
      offsets: EXPLODED,
      ...S4_HOLD_LOOK,
    },
  },
];

// Runs in the page: sets the rig and the parts to a pose. The timeline only writes the rig when
// the playhead moves, so the pose holds until the next scroll.
function applyPose({ pose, partZ }) {
  const { rig } = window.__aaron.registry;
  const half = Math.PI / 360;
  const quaternion = ([x, y, z]) => {
    const [c1, c2, c3] = [Math.cos(x * half), Math.cos(y * half), Math.cos(z * half)];
    const [s1, s2, s3] = [Math.sin(x * half), Math.sin(y * half), Math.sin(z * half)];
    return [
      s1 * c2 * c3 + c1 * s2 * s3,
      c1 * s2 * c3 - s1 * c2 * s3,
      c1 * c2 * s3 + s1 * s2 * c3,
      c1 * c2 * c3 - s1 * s2 * s3,
    ];
  };
  // Views without a pose show the timeline's own frame at their progress.
  if (!pose) return;
  // The scene applies these every frame (scene/Watch.jsx).
  for (const name of Object.keys(partZ)) {
    rig.explode[name].z = pose.offsets?.[name] ?? 0;
    rig.explode[name].twist = 0;
  }
  rig.strap.opacity = pose.strap === false ? 0 : 1;
  rig.strap.offset.set(0, 0, 0);
  rig.labels.forEach((label) => (label.opacity = 0));
  rig.camera.position.set(...pose.camera);
  rig.camera.target.set(...pose.target);
  rig.watch.position.set(...pose.position);
  rig.watch.quaternion.set(...quaternion(pose.orientation));
  rig.watch.idleWeight = 0;
  rig.text.words = 0;
  rig.text.line = 0;
  rig.vertical.opacity = 0;
  rig.profileCopy.opacity = 0;
  rig.ring.opacity = 0;
  rig.ring.arcOpacity = 0;
  rig.background.inner.set(pose.background.inner);
  rig.background.outer.set(pose.background.outer);
  rig.background.radius = pose.background.radius;
  rig.background.crosshair = 0;
  Object.assign(rig.light, pose.light);
  rig.post.vignette = pose.post.vignette;
  rig.post.threshold = pose.post.threshold;
}

// Runs in the page: an ID render of the watch at 2 px per CSS px. Returns, per part, the CSS px²
// where it is the front-most surface and the CSS px² it covers when rendered alone. Glass is left
// out of the "front-most" pass, since it hides nothing.
async function measureCoverage({ names, labels }) {
  const { renderer, camera, parts, rig } = window.__aaron.registry;
  const url = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .find((name) => /\/deps\/three\.js/.test(name));
  const THREE = await import(url);
  const width = window.innerWidth * 2;
  const height = window.innerHeight * 2;
  const target = new THREE.WebGLRenderTarget(width, height);
  const root = parts.watchRoot;
  // In the GLB a multi-material mesh is a group of meshes, so glass is found by its ancestors.
  const glassNames = new Set(['crystalGlass', 'casebackWindow']);
  const isGlass = (object) => {
    for (let node = object; node; node = node.parent) if (glassNames.has(node.name)) return true;
    return false;
  };

  const saved = new Map();
  root.traverse((object) =>
    saved.set(object, { material: object.material, visible: object.visible }),
  );
  const ids = new Map(names.map((name, i) => [name, (i + 1) * 12]));
  for (const name of names) {
    const material = new THREE.MeshBasicMaterial({ toneMapped: false });
    material.color.setRGB(ids.get(name) / 255, 0, 0, THREE.LinearSRGBColorSpace);
    parts[name].traverse((object) => {
      if (object.isMesh) object.material = material;
    });
  }
  const clear = new THREE.Color(0, 0, 0);
  const pixels = new Uint8Array(width * height * 4);
  const render = () => {
    renderer.setRenderTarget(target);
    renderer.setClearColor(clear, 0);
    renderer.clear();
    renderer.render(root, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    renderer.setRenderTarget(null);
    const counts = Object.fromEntries(names.map((name) => [name, 0]));
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 0) continue;
      const index = Math.round(pixels[i] / 12) - 1;
      if (names[index]) counts[names[index]] += 1;
    }
    return counts;
  };
  const setVisible = (predicate) =>
    root.traverse((object) => {
      if (object !== root && object.isMesh) object.visible = predicate(object);
    });
  const partOf = (object) => {
    for (let node = object; node; node = node.parent) {
      if (names.includes(node.name)) return node.name;
    }
    return null;
  };

  root.updateMatrixWorld(true);
  const shown = (object) => saved.get(object).visible && object.parent.visible !== false;
  setVisible((object) => shown(object) && !isGlass(object) && partOf(object) !== null);
  // The last render as one byte per pixel, top row first: 0 = nothing, i + 1 = names[i].
  const toMask = () => {
    const mask = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const k = ((height - 1 - y) * width + x) * 4;
        if (pixels[k + 3] !== 0) mask[y * width + x] = Math.round(pixels[k] / 12);
      }
    }
    let binary = '';
    for (let i = 0; i < mask.length; i += 0x8000) {
      binary += String.fromCharCode(...mask.subarray(i, i + 0x8000));
    }
    return { width, height, base64: btoa(binary) };
  };
  const front = render();
  const frontMask = toMask();
  const alone = {};
  for (const name of names) {
    setVisible((object) => shown(object) && partOf(object) === name);
    alone[name] = render()[name];
  }
  setVisible((object) => shown(object) && isGlass(object));
  render();
  const glassMask = toMask();
  for (const [object, state] of saved) {
    object.material = state.material;
    object.visible = state.visible;
  }
  target.dispose();
  renderer.setClearColor(0x000000, 0);

  // Label rows (§6): each labelled part's projected centre, in CSS px from the top.
  const centre = new THREE.Vector3();
  const labelRows = Object.entries(labels).map(([label, name]) => {
    parts[name].getWorldPosition(centre).project(camera);
    return {
      label,
      part: name,
      y: Math.round(((1 - centre.y) / 2) * window.innerHeight * 10) / 10,
    };
  });
  const area = (px) => Math.round(px / 4);
  return {
    rigOrientation: rig.watch.quaternion.toArray().map((v) => Math.round(v * 1000) / 1000),
    parts: Object.fromEntries(
      names.map((name) => [
        name,
        {
          frontCssPx2: area(front[name]),
          aloneCssPx2: area(alone[name]),
          visibleShare: alone[name] ? Math.round((front[name] / alone[name]) * 1000) / 1000 : 0,
        },
      ]),
    ),
    labelRows,
    masks: { front: frontMask, glass: glassMask },
  };
}

// Runs in the page: each part's extent in the watch's own frame (mm), assembled or not, so x/y
// are the footprint and z the thickness along the stack axis.
async function measureSizes(names) {
  const { parts } = window.__aaron.registry;
  const url = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .find((name) => /\/deps\/three\.js/.test(name));
  const THREE = await import(url);
  const head = parts.head;
  head.updateMatrixWorld(true);
  const toHead = new THREE.Matrix4().copy(head.matrixWorld).invert();
  const round = (v) => Math.round(v * 100) / 100;
  return Object.fromEntries(
    names.map((name) => {
      const box = new THREE.Box3();
      const meshBox = new THREE.Box3();
      const instance = new THREE.Matrix4();
      parts[name].traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.geometry.computeBoundingBox();
        const matrix = new THREE.Matrix4().multiplyMatrices(toHead, mesh.matrixWorld);
        const count = mesh.isInstancedMesh ? mesh.count : 1;
        for (let i = 0; i < count; i++) {
          if (mesh.isInstancedMesh) mesh.getMatrixAt(i, instance);
          else instance.identity();
          meshBox.copy(mesh.geometry.boundingBox).applyMatrix4(instance).applyMatrix4(matrix);
          box.union(meshBox);
        }
      });
      const size = box.getSize(new THREE.Vector3());
      return [
        name,
        {
          x: [round(box.min.x), round(box.max.x)],
          y: [round(box.min.y), round(box.max.y)],
          z: [round(box.min.z), round(box.max.z)],
          size: [round(size.x), round(size.y), round(size.z)],
          zCentre: round((box.min.z + box.max.z) / 2),
        },
      ];
    }),
  );
}

// CIELAB (D65) of an sRGB pixel.
function lab(r, g, b) {
  const linear = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [linear(r), linear(g), linear(b)];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// Per part: mean colour where it is front-most against the mean of the background pixels in a
// band of `margin` px (mask resolution) around it: ΔE (CIE76) and ΔL*, plus the spread of L*
// inside the part (detail). Glass parts are measured where they lie over background.
// Glass reads by what it does to whatever is behind it (refraction, rim, reflections), so for the
// glass parts: the mean per-pixel ΔE (CIE76) between the frame with and without the glass, over
// the glass's own footprint, and the share of those pixels that change by more than ΔE 5;
// plus glare: the mean L* it adds and the share of pixels it lightens by more than L* 10.
async function glassEffect(png, pngWithout, masks, names) {
  const { width, height } = masks.glass;
  const glass = Buffer.from(masks.glass.base64, 'base64');
  const [a, b] = await Promise.all(
    [png, pngWithout].map((image) =>
      sharp(image).resize(width, height).removeAlpha().raw().toBuffer(),
    ),
  );
  const result = {};
  names.forEach((name, i) => {
    let [n, sum, changed, lighter, glare] = [0, 0, 0, 0, 0];
    for (let p = 0; p < glass.length; p++) {
      if (glass[p] !== i + 1) continue;
      const [la, lb] = [
        lab(a[p * 3], a[p * 3 + 1], a[p * 3 + 2]),
        lab(b[p * 3], b[p * 3 + 1], b[p * 3 + 2]),
      ];
      const d = Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
      sum += d;
      if (d > 5) changed += 1;
      lighter += la[0] - lb[0];
      if (la[0] - lb[0] > 10) glare += 1;
      n += 1;
    }
    if (n) {
      result[name] = {
        glassCssPx2: Math.round(n / 4),
        glassMeanDeltaE: Math.round((sum / n) * 10) / 10,
        glassChangedShare: Math.round((changed / n) * 1000) / 1000,
        // Glare: how much lighter the glass makes what's behind it, and where by more than L* 10.
        glassMeanLighterL: Math.round((lighter / n) * 10) / 10,
        glassGlareShare: Math.round((glare / n) * 1000) / 1000,
      };
    }
  });
  return result;
}

async function contrast(png, masks, names, margin = 40) {
  const { width, height } = masks.front;
  const front = Buffer.from(masks.front.base64, 'base64');
  const glass = Buffer.from(masks.glass.base64, 'base64');
  const rgb = await sharp(png).resize(width, height).removeAlpha().raw().toBuffer();
  const colour = (p) => lab(rgb[p * 3], rgb[p * 3 + 1], rgb[p * 3 + 2]);
  const round1 = (v) => Math.round(v * 10) / 10;
  const result = {};
  names.forEach((name, i) => {
    const id = i + 1;
    const isPart = (p) => front[p] === id || (front[p] === 0 && glass[p] === id);
    let [x0, y0, x1, y1, n, sumSq] = [width, height, -1, -1, 0, 0];
    const sum = [0, 0, 0];
    for (let p = 0; p < front.length; p++) {
      if (!isPart(p)) continue;
      const x = p % width;
      const y = (p - x) / width;
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      const c = colour(p);
      c.forEach((v, k) => (sum[k] += v));
      sumSq += c[0] * c[0];
      n += 1;
    }
    if (n === 0) return;
    let bn = 0;
    const bsum = [0, 0, 0];
    for (let y = Math.max(0, y0 - margin); y <= Math.min(height - 1, y1 + margin); y++) {
      for (let x = Math.max(0, x0 - margin); x <= Math.min(width - 1, x1 + margin); x++) {
        const p = y * width + x;
        if (front[p] !== 0 || glass[p] !== 0) continue;
        colour(p).forEach((v, k) => (bsum[k] += v));
        bn += 1;
      }
    }
    const mean = sum.map((v) => v / n);
    const background = bsum.map((v) => v / bn);
    result[name] = {
      measuredCssPx2: Math.round(n / 4),
      meanLab: mean.map(round1),
      backgroundLab: bn ? background.map(round1) : null,
      deltaE: bn ? round1(Math.hypot(...mean.map((v, k) => v - background[k]))) : null,
      deltaL: bn ? round1(mean[0] - background[0]) : null,
      spreadL: round1(Math.sqrt(Math.max(0, sumSq / n - mean[0] ** 2))),
    };
  });
  return result;
}

const PART_NAMES = [...Object.keys(PART_Z), 'strap'];
const hold = VIEWS.find((view) => view.name === 'exploded-hold');
const views = options['env-sweep']
  ? options['env-sweep'].split(',').map((degrees) => ({
      name: `exploded-hold-env${degrees}`,
      progress: hold.progress,
      pose: { ...hold.pose, light: { ...hold.pose.light, envRotationY: Number(degrees) } },
    }))
  : [
      ...VIEWS.filter((view) => !options.views || options.views.split(',').includes(view.name)),
      ...(options.at ?? '')
        .split(',')
        .filter(Boolean)
        .map((progress) => ({ name: `timeline-p${progress}`, progress: Number(progress) })),
    ];
const url = new URL(options.url);
url.searchParams.set('record', '');
if (options.model === 'source') url.searchParams.set('model', 'source');
const dir = resolve(options.out);
await mkdir(dir, { recursive: true });

const browser = await openChrome();
try {
  const { context, page, problems, isReady } = await openLanding(browser, PORTRAIT, url, 60_000);
  await page.evaluate((seconds) => window.__aaron.freezeTime(seconds), Number(options.time));
  const report = { url: url.href, isReady, views: [] };
  // Assembled sizes, measured at load (every part offset 0).
  report.partSizes = await page.evaluate(measureSizes, [
    ...Object.keys(PART_Z),
    'balance',
    'jewels',
    'strap',
  ]);
  for (const view of views) {
    await page.evaluate((p) => window.__aaron.setProgress(p), view.progress);
    await page.waitForTimeout(300);
    await page.evaluate(applyPose, { pose: view.pose ?? null, partZ: PART_Z });
    await page.waitForTimeout(500);
    const dump = await page.evaluate(() => window.__aaron.dump());
    const coverage = await page.evaluate(measureCoverage, { names: PART_NAMES, labels: LABELS });
    const png = await page.screenshot({ path: resolve(dir, `${view.name}.png`) });
    const reads = await contrast(png, coverage.masks, PART_NAMES);
    const setGlass = (isVisible) =>
      page.evaluate((visible) => {
        const { parts } = window.__aaron.registry;
        parts.head.getObjectByName('crystalGlass').visible = visible;
        parts.head.getObjectByName('casebackWindow').visible = visible;
      }, isVisible);
    await setGlass(false);
    await page.waitForTimeout(400);
    const pngWithout = await page.screenshot();
    await setGlass(true);
    await page.waitForTimeout(200);
    const glass = await glassEffect(png, pngWithout, coverage.masks, PART_NAMES);
    report.views.push({
      name: view.name,
      pose: view.pose ?? { progress: view.progress },
      camera: dump.camera,
      parts: Object.fromEntries(
        Object.entries(dump.parts).map(([name, part]) => [
          name,
          {
            position: part.position,
            screen: part.screen,
            ...coverage.parts[name],
            ...reads[name],
            ...glass[name],
          },
        ]),
      ),
      labelRows: coverage.labelRows,
      renderer: dump.renderer,
    });
    console.log(`${view.name} → ${resolve(dir, `${view.name}.png`)}`);
  }
  report.console = problems;
  const reportName = options['env-sweep'] ? 'env-sweep.json' : 'review.json';
  await writeFile(resolve(dir, reportName), JSON.stringify(report, null, 2));
  console.log(`report → ${resolve(dir, reportName)}; console warnings/errors: ${problems.length}`);
  for (const problem of problems.slice(0, 10)) console.log(' ', problem.type, problem.text);
  await context.close();
} finally {
  await browser.close();
}
