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

// §4. S2 Pinned rotation + copy. Three stops; at each the watch holds (a slow linear drift) while
// its copy shows, then turns to the next stop with no copy on screen. `turn` is the local t range of
// the turn INTO the stop, `hold` the drift range. A stop's `from` values are reached at the end of
// its turn, its `to` values at the end of its hold.
export const S2 = {
  start: {
    cameraPosition: S1.end.cameraPosition,
    cameraTarget: S1.end.cameraTarget,
    orientation: S1.end.orientation,
    watchPosition: S1.watchPosition,
    envRotationY: S1.end.envRotationY,
    envIntensity: S1.end.envIntensity,
    exposure: S1.end.exposure,
    // S1 ends on threshold 0.92 and S2's t 0 column says 0.9; it eases over the first turn
    // instead of jumping at p 0.1.
    threshold: S1.bloom.threshold,
    crosshair: 0,
  },
  stops: [
    {
      name: 'case',
      turn: [0.0, 0.1],
      hold: [0.1, 0.28],
      from: {
        // v2.1: the whole watch re-centres from S1's x -3 mm during the first turn.
        watchPosition: [0, 0, 0],
        cameraPosition: [0, 0, 230],
        cameraTarget: [0, -14, 0],
        orientation: [6, -62, 0],
        // v2.3: was 50 → 60, where the crystal reflected a softbox and the dial read pale.
        envRotationY: 105,
        envIntensity: 1.1,
        exposure: 1.05,
        threshold: 0.9,
        crosshair: 0,
      },
      to: { orientation: [6, -65, 0], envRotationY: 115 },
      copy: { in: [0.1, 0.14], out: [0.24, 0.28] },
    },
    {
      name: 'bezel',
      turn: [0.28, 0.38],
      hold: [0.38, 0.58],
      // v2.3: the crown is this macro shot's focal detail, so it must stay out of TikTok's zones.
      focal: ['crown'],
      from: {
        // v2.3: 6.5 mm left, so the crown ends at x ≤ 83.2% (was 96%).
        watchPosition: [-6.5, 0, 0],
        // v2.2: was (0, 34, 180) → (0, -11, 0); the strap hung behind the copy.
        cameraPosition: [0, 34, 212], // elevation ≈ 14°, d ≈ 218.5
        cameraTarget: [0, -19, 0],
        orientation: [-22, -18, 0],
        envRotationY: 90,
        envIntensity: 1.15,
        exposure: 1.05,
        threshold: 0.88,
        crosshair: 0.6,
      },
      to: { orientation: [-22, -21, 0], envRotationY: 100 },
      copy: { in: [0.38, 0.42], out: [0.54, 0.58] },
    },
    {
      name: 'finishing',
      turn: [0.58, 0.68],
      hold: [0.68, 1.0],
      from: {
        watchPosition: [0, 0, 0],
        cameraPosition: [0, -4, 200],
        cameraTarget: [0, -14, 0],
        orientation: [4, -78, 6],
        // v2.3: was 125 → 140 (pale dial); now drifts back from 180 to S3's 140.
        envRotationY: 180,
        envIntensity: 1.1,
        exposure: 1.05,
        threshold: 0.9,
        crosshair: 0.6,
      },
      to: {
        cameraPosition: [0, -2, 230],
        cameraTarget: [0, -8, 0],
        orientation: [2, -84, 0],
        envRotationY: 140,
        envIntensity: 1.0,
        exposure: 1.0,
        crosshair: 0,
      },
      copy: { in: [0.68, 0.72], out: [0.92, 0.96] },
    },
  ],
  bloom: 0.25,
  // 1 CSS px #d3d9e6 lines through this screen point (x, y from the top), opacity `crosshair`.
  // Through the Bezel stop's bezel centre: v2.2 y 36% → 29.5%; v2.3 x 50% → 36.5% (watch shift).
  crosshairCentre: [0.365, 0.295],
  copyRise: 8, // CSS px: in from +8 px, out to -8 px
  // Copy text (§4). ?record shows title + fact; visitors number + title + sentence.
  copy: [
    {
      number: '01 / 03',
      title: 'Case',
      fact: '40 mm brushed steel',
      sentence: '40 mm of brushed steel, with polished lugs that catch the light.',
    },
    {
      number: '02 / 03',
      title: 'Bezel',
      fact: 'polished, stepped to the stone',
      sentence:
        'A thin polished ring, stepped down to the stone, so nothing sits between you and the dial.',
    },
    {
      number: '03 / 03',
      title: 'Finishing',
      fact: 'brushed and polished',
      sentence:
        'Brushed sides, polished edges and crown. Two finishes you can feel with a thumbnail.',
    },
  ],
};

// §5. S3 Side profile + giant vertical type. The watch turns side-on (crown at the camera) over
// t 0-0.35 while `watchRoot` slides 22 mm left so the strap ring is centred on x 0; then it drifts.
const S2_END = { ...S2.stops[2].from, ...S2.stops[2].to };
export const S3 = {
  start: {
    cameraPosition: S2_END.cameraPosition, // (0, -2, 230)
    cameraTarget: S2_END.cameraTarget, // (0, -8, 0)
    orientation: S2_END.orientation, // (2, -84, 0)
    watchPosition: S2_END.watchPosition, // (0, 0, 0)
    envRotationY: S2_END.envRotationY, // 140
    envIntensity: 1.0,
    exposure: 1.0,
    // S2 ends on threshold 0.9 and S3's t 0 column says 0.92; it eases over the turn instead of
    // jumping at p 0.32 (as S1 → S2 does).
    threshold: S2_END.threshold,
  },
  side: {
    // t 0.35: the hold pose.
    cameraPosition: [0, 0, 310],
    cameraTarget: [0, -4, 0],
    orientation: [0, -90, 0], // dial faces world -X, crown faces the camera
    watchPosition: [-22, 0, 0], // strap ring centred on x 0
    envRotationY: 160,
    envIntensity: 1.0,
    exposure: 1.0,
    threshold: 0.92,
  },
  end: {
    cameraPosition: [0, 0, 290],
    cameraTarget: [0, -4, 0],
    orientation: [0, -96, 0],
    watchPosition: [-22, 0, 0],
    envRotationY: 175,
    envIntensity: 0.95,
    exposure: 0.98,
    threshold: 0.92,
  },
  turn: [0, 0.35], // camera, target, watch position: power2.inOut; slerp power2.inOut
  // The background darkens over the hold (t 0.35-1, power1.inOut); its centre stays S1's.
  background: { from: 0.35, inner: '#e9edf3', outer: '#c3cad8', radius: 0.7 },
  ringOut: [0, 0.2], // the S1 progress ring fades out (§3)
  // Giant vertical AARON (3D, wght 200, lapis): rotated +90° about Z so it reads bottom → top, at
  // world z 0 inside the strap ring. Placed from screen numbers at the hold camera (t 0.35):
  // `y` = centre of the ink as a share of the viewport height (x is 50%); `length` = the ink
  // length as a share of the height. The cap height follows from the ink length of "AARON" in
  // cap heights: 4.779, measured in troika with the display letter-spacing (-0.01 em).
  vertical: {
    text: 'AARON',
    z: 0,
    length: 0.56, // v2.4: was 0.63 (cap height 20.8% of the width)
    inkCapHeights: 4.779,
    y: { enter: 1.5, hold: 0.49, leave: -0.5 }, // v2.4: hold was 0.47
    in: [0.05, 0.35], // power2.out
    out: [0.75, 1.0], // power2.in
    // v2.4: the word travels faded (below §1.5's 0.4), so it may cross TikTok's zones; it inks up
    // to 1 over `inkIn` as it lands and back down over `inkOut` as it leaves (power1.inOut).
    travelOpacity: 0.35,
    inkIn: [0.3, 0.35],
    inkOut: [0.75, 0.8],
  },
  // v2.4: left 8%; centred on y 13.5% in ?record (was 30%, on the head and the word), y 86% for
  // visitors in portrait (under the minimal header's band otherwise), y 30% on desktop. See landing.css.
  copy: {
    title: 'Slim profile',
    fact: '9.6 mm, crystal to caseback',
    in: [0.3, 0.36],
    out: [0.74, 0.8],
  },
};

// §1.5 (v2.3). What must stay out of TikTok's UI zones in ?record portrait frames; the capture
// script checks every frame and fails the run on a violation.
//  - text (DOM and 3D) at opacity ≥ textMinOpacity: it may only pass through a zone faded;
//  - `alwaysParts` (projected vertices) on every frame;
//  - a stop's `focal` parts while that stop holds.
// Strap, case/lug edges and top-zone crops of lugs may pass through.
export const SAFE_ZONES = { top: 0.08, right: 0.15, bottom: 0.2 };
export const ZONE_RULES = { textMinOpacity: 0.4, alwaysParts: ['dial'] };

// Global p ranges in which a part is a focal detail (from the S2 stops' `focal` lists).
export function focalRanges() {
  return S2.stops.flatMap((stop) =>
    (stop.focal ?? []).map((part) => ({
      part,
      stop: stop.name,
      from: at('s2', stop.hold[0]),
      to: at('s2', stop.hold[1]),
    })),
  );
}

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
