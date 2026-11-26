// The numbers from STORYBOARD.md, in one place. Change STORYBOARD.md first, then here.
// Units: millimetres, degrees, progress 0-1.

export const TOTAL_SCREENS = 38;
export const FOV = 24;

// §1.3. Global progress p where each section starts and ends.
export const SECTIONS = [
  { name: 's1', label: 'Hero', start: 0.0, end: 0.1 },
  { name: 's2', label: 'Pinned rotation', start: 0.1, end: 0.32 },
  { name: 's3', label: 'Side profile', start: 0.32, end: 0.45 },
  { name: 's4', label: 'Exploded view', start: 0.45, end: 0.66 },
  { name: 's5', label: 'Movement', start: 0.66, end: 0.84 },
  { name: 's6', label: 'Reassemble', start: 0.84, end: 1.0 },
];

// Converts a section's local t into global progress p.
export function at(sectionName, t) {
  const section = SECTIONS.find((candidate) => candidate.name === sectionName);
  return section.start + (section.end - section.start) * t;
}

export const COLOURS = {
  chalk: '#f4f6f9',
  line: '#d3d9e6',
  lapis: '#1d2f6f',
  ink: '#10173a',
  slate: '#566083',
};

// §3. S1 Hero.
export const S1 = {
  start: {
    cameraPosition: [0, 0, 340], // fix A (v2.1): was 290
    cameraTarget: [0, -6, 0],
    orientation: [9, -24, 0],
    envRotationY: 0,
    envIntensity: 1.0,
    exposure: 1.0,
  },
  end: {
    cameraPosition: [0, -2, 250],
    cameraTarget: [0, -6, 0],
    orientation: [12, -40, 0],
    envRotationY: 20,
    envIntensity: 1.05,
    exposure: 1.0,
  },
  // fix A (v2.1): the whole watch sits 3 mm left through S1, so the strap clears x 85%.
  watchPosition: [-3, 0, 0],
  moveFrom: 0.25, // camera and orientation move over t 0.25-1.0
  idle: {
    yawDegrees: 14,
    yawPeriod: 9,
    pitchDegrees: 2,
    pitchPeriod: 13,
    fadeFrom: 0.3,
    fadeTo: 0.8,
  },
  background: { inner: '#f4f6f9', outer: '#d3d9e6', centre: [0.5, 0.45], radius: 0.75 },
  keyLight: { position: [-35, 60, 90], intensity: 1.1, shadowMapSize: 2048 },
  bloom: { intensity: 0.25, threshold: 0.92, smoothing: 0.05, radius: 0.6 },
  vignette: { offset: 0.35, darkness: 0.25 },
  ring: { radius: 30, tube: 0.15, z: -12 },
  // 3D words. capY = cap centre as a share of the viewport height from the top, at t = 0.
  // capHeight = cap height as a share of the viewport height.
  words: [
    { name: 'lapis', text: 'LAPIS', z: -70, capY: 0.185, capHeight: 0.0844, delay: 0 },
    { name: 'lazuli', text: 'LAZULI', z: 60, capY: 0.71, capHeight: 0.0844, delay: 0.15 },
  ],
  wordIntro: { seconds: 0.9, riseShareOfHeight: 13 / 640 },
  wordsOut: [0.55, 0.9],
  lineOut: [0.3, 0.5],
  cueOut: [0.05, 0.2],
};

// §1.10. Rendering quality. `full` for ?record, recording and captures (frame by frame, so speed
// doesn't matter); `live` for visitors, tuned for real-time frame rate.
export const QUALITY = {
  full: {
    name: 'full',
    adaptive: false,
    multisampling: 4,
    bloomResolutionScale: 1,
    transmissionResolutionScale: 1,
    shadowMapSize: 2048,
  },
  live: {
    name: 'live',
    adaptive: true,
    // PerformanceMonitor's factor (0-1) maps onto this DPR range, capped at the device's own.
    dpr: { min: 0.75, max: 2, start: 0.5 },
    multisampling: 0,
    bloomResolutionScale: 0.5,
    transmissionResolutionScale: 0.5,
    shadowMapSize: 1024,
  },
};

// §11. Reduced motion: one still pose per stop (global p).
export const REDUCED_MOTION_STOPS = [0, 0.141, 0.205, 0.29, 0.4, 0.64, 0.8, 0.935];
export const REDUCED_MOTION_FADE_SECONDS = 0.35;

// Grain on every frame (§1.7).
export const NOISE_OPACITY = 0.03;
