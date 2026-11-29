// Dev-only "eyes" for the landing page: window.__aaron. Loaded from main.jsx only when
// import.meta.env.DEV is true, so it never reaches the production bundle.
//
// The 3D scene hands things in with __aaron.register({ camera, renderer, scene, parts, target,
// sections, lenis, scrollLength, dom }). `dom` maps names to DOM text elements, so dump() can
// report where the overlay text sits. Anything not registered falls back to plain page scrolling,
// so the hooks also work on today's page.
//
//   __aaron.setProgress(p)                     scroll to progress p (0-1), resolves with dump()
//   __aaron.dump()                             camera, part offsets, renderer.info, fps, section
//   __aaron.autoplay(seconds, from?, to?)      smooth scripted scroll for recording (sections are 1-based)
//   __aaron.range(from?, to?), __aaron.ramp(f) the same path, for scripts/record.mjs
//   __aaron.stop()                             stop an autoplay
//   __aaron.whenReady(timeoutMs)               resolves true once the canvas has drawn 2 frames
//   __aaron.freezeTime(seconds | null)         the scene clock reads __aaron.frozenTime when set

import * as THREE from 'three';

const FPS_WINDOW = 60;
const AUTOPLAY_RAMP = 0.1; // share of an autoplay spent speeding up, and again slowing down
const SLOW_FRAME_MS = 20;

const registry = {};
const frameTimes = [];
let autoplayRun = null;

const round = (value) => Math.round(value * 1000) / 1000;
const roundAll = (values) => values.map(round);
const toDegrees = (radians) => round((radians * 180) / Math.PI);
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

// A rolling frame timer, so dump() can report fps without the scene doing anything.
function trackFrames(previous) {
  requestAnimationFrame((now) => {
    if (previous !== undefined) {
      frameTimes.push(now - previous);
      if (frameTimes.length > FPS_WINDOW) frameTimes.shift();
    }
    trackFrames(now);
  });
}

function maxScroll() {
  if (registry.scrollLength) return registry.scrollLength();
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function scrollToY(y) {
  if (registry.lenis) registry.lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: 'instant' });
}

function currentProgress() {
  const length = maxScroll();
  const y = registry.lenis ? registry.lenis.scroll : window.scrollY;
  return length === 0 ? 0 : clamp01(y / length);
}

// Registered sections are { name, start, end } in progress units. Without them, every
// <main> > <section> on the page is one section.
function listSections() {
  if (registry.sections) {
    return registry.sections.map((section, i) => ({ index: i + 1, ...section }));
  }
  const length = maxScroll();
  const elements = [...document.querySelectorAll('main > section')];
  const starts = elements.map((element) =>
    length === 0 ? 0 : (element.getBoundingClientRect().top + window.scrollY) / length,
  );
  return elements.map((element, i) => ({
    index: i + 1,
    name: element.className.split(' ')[0] || `section-${i + 1}`,
    start: round(clamp01(starts[i])),
    end: round(i + 1 < elements.length ? clamp01(starts[i + 1]) : 1),
  }));
}

function sectionAt(progress) {
  const sections = listSections();
  const section = sections.findLast((candidate) => progress >= candidate.start) ?? sections[0];
  if (!section) return null;
  const span = section.end - section.start;
  return { ...section, t: round(span > 0 ? clamp01((progress - section.start) / span) : 0) };
}

const box = new THREE.Box3();
const corner = new THREE.Vector3();

// Grows `extent` ([x0, y0, x1, y1] in % of the viewport) by one world-space point.
function addPoint(extent, point, camera) {
  corner.copy(point).project(camera);
  const x = ((corner.x + 1) / 2) * 100;
  const y = ((1 - corner.y) / 2) * 100;
  extent[0] = Math.min(extent[0], x);
  extent[1] = Math.min(extent[1], y);
  extent[2] = Math.max(extent[2], x);
  extent[3] = Math.max(extent[3], y);
}

function addBoxCorners(extent, worldBox, camera) {
  for (let i = 0; i < 8; i++) {
    const point = new THREE.Vector3(
      i & 1 ? worldBox.max.x : worldBox.min.x,
      i & 2 ? worldBox.max.y : worldBox.min.y,
      i & 4 ? worldBox.max.z : worldBox.min.z,
    );
    addPoint(extent, point, camera);
  }
}

// Where an object lands on screen, as % of the viewport (x from the left, y from the top),
// so safe-zone and framing checks are numbers, not eyeballing. Meshes project every vertex
// (exact, even for tilted parts, where a bounding box would read too big).
function screenBox(object) {
  const { camera } = registry;
  if (!camera || !object.visible) return null;
  object.updateWorldMatrix(true, true);
  const extent = [Infinity, Infinity, -Infinity, -Infinity];
  // troika text draws instanced glyph quads, so its geometry says nothing; use the ink box.
  const inkBounds = object.textRenderInfo?.visibleBounds;
  if (inkBounds) {
    const [minX, minY, maxX, maxY] = inkBounds;
    box.set(new THREE.Vector3(minX, minY, 0), new THREE.Vector3(maxX, maxY, 0));
    addBoxCorners(extent, box.applyMatrix4(object.matrixWorld), camera);
  } else {
    const vertex = new THREE.Vector3();
    object.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      if (mesh.isInstancedMesh) {
        addBoxCorners(extent, box.setFromObject(mesh, true), camera);
        return;
      }
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        vertex.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        addPoint(extent, vertex, camera);
      }
    });
  }
  if (extent[0] === Infinity) return null;
  const [x0, y0, x1, y1] = extent;
  return { x0: round(x0), x1: round(x1), y0: round(y0), y1: round(y1) };
}

function describeObject(object) {
  const material = Array.isArray(object.material) ? object.material[0] : object.material;
  const world = object.getWorldPosition(object.position.clone());
  return {
    position: roundAll(object.position.toArray()),
    world: roundAll(world.toArray()),
    rotationDeg: [object.rotation.x, object.rotation.y, object.rotation.z].map(toDegrees),
    scale: roundAll(object.scale.toArray()),
    visible: object.visible,
    screen: screenBox(object),
    opacity: material ? round(material.opacity) : null,
    ...(object.fillOpacity !== undefined && { fillOpacity: round(object.fillOpacity) }),
    ...(object.fontSize !== undefined && { fontSize: round(object.fontSize) }),
  };
}

// Registered parts win. Otherwise list named objects, or failing that every mesh, so today's
// unnamed GLB still shows up.
function describeParts() {
  if (registry.parts) {
    return Object.fromEntries(
      Object.entries(registry.parts).map(([name, object]) => [name, describeObject(object)]),
    );
  }
  if (!registry.scene) return null;
  const named = [];
  const meshes = [];
  registry.scene.traverse((object) => {
    if (object === registry.scene) return;
    if (object.name) named.push(object);
    else if (object.isMesh) meshes.push(object);
  });
  const chosen = named.length > 0 ? named : meshes;
  return Object.fromEntries(
    chosen.slice(0, 50).map((object, i) => [object.name || `mesh[${i}]`, describeObject(object)]),
  );
}

// What the viewer actually sees: the element's opacity times every ancestor's, and 0 when any of
// them is visibility: hidden or display: none.
function effectiveOpacity(element) {
  let opacity = 1;
  for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return 0;
    opacity *= Number(style.opacity);
  }
  return opacity;
}

// Registered DOM text: its box as % of the viewport and its effective opacity.
function describeDom() {
  if (!registry.dom) return null;
  const entries = Object.entries(registry.dom).filter(([, element]) => element?.isConnected);
  return Object.fromEntries(
    entries.map(([name, element]) => {
      const rect = element.getBoundingClientRect();
      const width = window.innerWidth;
      const height = window.innerHeight;
      return [
        name,
        {
          opacity: round(effectiveOpacity(element)),
          screen: {
            x0: round((rect.left / width) * 100),
            x1: round((rect.right / width) * 100),
            y0: round((rect.top / height) * 100),
            y1: round((rect.bottom / height) * 100),
          },
        },
      ];
    }),
  );
}

function describeCamera() {
  const { camera } = registry;
  if (!camera) return null;
  const direction = camera.getWorldDirection(camera.position.clone());
  const target = registry.target?.() ?? null;
  return {
    type: camera.type,
    position: roundAll(camera.position.toArray()),
    rotationDeg: [camera.rotation.x, camera.rotation.y, camera.rotation.z].map(toDegrees),
    direction: roundAll(direction.toArray()),
    target: target ? roundAll(target.toArray()) : null,
    fov: camera.fov ?? null,
    aspect: camera.aspect ? round(camera.aspect) : null,
    near: camera.near,
    far: camera.far,
  };
}

function describeRenderer() {
  const { renderer } = registry;
  if (!renderer) return null;
  const { render, memory, programs } = renderer.info;
  return {
    render: { ...render },
    memory: { ...memory },
    programs: programs?.length ?? null,
    pixelRatio: renderer.getPixelRatio(),
    toneMapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure,
    shadowMapType: renderer.shadowMap.enabled ? renderer.shadowMap.type : null,
  };
}

function frameStats(times) {
  if (times.length === 0) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const average = times.reduce((sum, ms) => sum + ms, 0) / times.length;
  return {
    frames: times.length,
    fps: round(1000 / average),
    p95FrameMs: round(sorted[Math.floor(sorted.length * 0.95)]),
    slowFrames: times.filter((ms) => ms > SLOW_FRAME_MS).length,
  };
}

function dump() {
  const progress = currentProgress();
  return {
    progress: round(progress),
    scrollY: Math.round(window.scrollY),
    maxScroll: Math.round(maxScroll()),
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio,
    },
    section: sectionAt(progress),
    quality: registry.quality ?? null,
    time: round(now()),
    frozenTime: api.frozenTime,
    frames: frameStats(frameTimes),
    camera: describeCamera(),
    parts: describeParts(),
    dom: describeDom(),
    renderer: describeRenderer(),
  };
}

async function setProgress(progress) {
  scrollToY(clamp01(progress) * maxScroll());
  await nextFrame();
  await nextFrame();
  return dump();
}

// Constant speed in the middle, with a short ease in and out so the recording doesn't jolt.
function rampedPosition(f) {
  const peakSpeed = 1 / (1 - AUTOPLAY_RAMP);
  if (f < AUTOPLAY_RAMP) return (peakSpeed * f * f) / (2 * AUTOPLAY_RAMP);
  if (f > 1 - AUTOPLAY_RAMP) return 1 - (peakSpeed * (1 - f) ** 2) / (2 * AUTOPLAY_RAMP);
  return peakSpeed * (f - AUTOPLAY_RAMP / 2);
}

// The progress range from the start of one section to the end of another (1-based, inclusive).
function range(fromSection = 1, toSection) {
  const sections = listSections();
  const first = sections[fromSection - 1];
  const last = sections[(toSection ?? sections.length) - 1];
  return { from: first?.start ?? 0, to: last?.end ?? 1 };
}

function autoplay(seconds = 30, fromSection = 1, toSection) {
  stop();
  const { from, to } = range(fromSection, toSection);
  const times = [];
  const run = { cancelled: false };
  autoplayRun = run;

  return new Promise((resolve) => {
    let startedAt;
    let previous;
    function step(timestamp) {
      if (run.cancelled) return resolve({ cancelled: true, ...frameStats(times) });
      startedAt ??= timestamp;
      if (previous !== undefined) times.push(timestamp - previous);
      previous = timestamp;
      const f = clamp01((timestamp - startedAt) / (seconds * 1000));
      scrollToY((from + (to - from) * rampedPosition(f)) * maxScroll());
      if (f < 1) return requestAnimationFrame(step);
      autoplayRun = null;
      resolve({ cancelled: false, seconds, from, to, ...frameStats(times) });
    }
    scrollToY(from * maxScroll());
    requestAnimationFrame(step);
  });
}

function stop() {
  if (autoplayRun) autoplayRun.cancelled = true;
  autoplayRun = null;
}

async function whenReady(timeoutMs = 15_000) {
  const startedAt = performance.now();
  while (performance.now() - startedAt < timeoutMs) {
    // A page that knows when it is ready says so; otherwise two drawn frames will do.
    const isReady = registry.isReady
      ? registry.isReady()
      : (registry.renderer?.info.render.frame ?? 0) >= 2;
    if (isReady) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

function now() {
  return api.frozenTime ?? performance.now() / 1000;
}

const api = {
  frozenTime: null,
  // The live objects, for experiments from the console or a script (dev only).
  registry,
  // `parts` and `dom` merge, so several components can each hand in their own parts.
  register({ parts, dom, ...entries }) {
    Object.assign(registry, entries);
    if (parts) registry.parts = { ...registry.parts, ...parts };
    if (dom) registry.dom = { ...registry.dom, ...dom };
  },
  unregister(...keys) {
    for (const key of keys) delete registry[key];
  },
  sections: listSections,
  range,
  ramp: rampedPosition,
  progress: currentProgress,
  setProgress,
  dump,
  autoplay,
  stop,
  whenReady,
  now,
  freezeTime(seconds) {
    api.frozenTime = seconds;
  },
};

export function installAaron() {
  window.__aaron = api;
  trackFrames();
}
