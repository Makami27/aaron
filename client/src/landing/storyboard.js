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
    fact: '11 mm, crystal to caseback', // v2.5: was 9.6 mm; the model with its caseback is 10.95
    in: [0.3, 0.36],
    out: [0.74, 0.8],
  },
};

// §6. S4 Exploded view (v2.5). Phase A (t 0-0.22): strap drops and fades, the head tips dial-up.
// Phase B (t 0.18-0.74): the parts explode along local +Z with a stagger. Phase C: hold.
const S3_END = S3.end;
export const S4 = {
  // Keyframes at local t. Camera/target/watch position power2.inOut up to t 0.70, then linear.
  keys: [
    {
      t: 0,
      cameraPosition: S3_END.cameraPosition, // (0, 0, 290)
      cameraTarget: S3_END.cameraTarget, // (0, -4, 0)
      watchPosition: S3_END.watchPosition, // (-22, 0, 0)
      orientation: S3_END.orientation, // (0, -96, 0)
      envIntensity: 0.95,
      exposure: 0.98,
      vignette: 0.25,
      threshold: 0.92,
    },
    {
      t: 0.22,
      cameraPosition: [0, 197, 223], // elevation 42°, d 300
      cameraTarget: [0, -4, 0],
      watchPosition: [0, 0, 0],
      orientation: [-90, 0, 0], // dial up, 12 o'clock away from the camera
      envIntensity: 0.95,
      exposure: 1.0,
      vignette: 0.3,
      threshold: 0.92,
    },
    {
      t: 0.7,
      cameraPosition: [0, 292, 343], // elevation 42°, d 462
      cameraTarget: [0, -17, 0],
      watchPosition: [0, 0, 0],
      orientation: [-90, 0, 30],
      envIntensity: 0.9,
      exposure: 1.0,
      vignette: 0.35,
      threshold: 0.88,
    },
    {
      t: 1,
      cameraPosition: [66, 271, 313], // azimuth +12°, d 430
      cameraTarget: [0, -17, 0],
      watchPosition: [0, 0, 0],
      orientation: [-90, 0, 42],
      envIntensity: 0.9,
      exposure: 1.0,
      vignette: 0.4,
      threshold: 0.88,
    },
  ],
  // v2.5: env rotates forward from S3's 175° to 420° (= 60°), linear over the whole section;
  // was 175 → 210, where steel mirrored the top softbox and read white on the chalk background.
  envRotationY: [175, 420],
  // Key light direction: S1's (-35, 60, 90) → (-20, 120, 60) by t 0.22 (power2.inOut).
  keyPosition: [-20, 120, 60],
  keyFrom: 0.22,
  // Strap: world y 0 → -140 and opacity 1 → 0 over t 0-0.18 (power2.in), then hidden.
  strap: { drop: -140, out: [0, 0.18] },
  // Background: t 0.22 → 0.70, power1.inOut.
  background: { from: 0.22, to: 0.7, inner: '#dfe4ec', outer: '#aeb6c6', radius: 0.65 },
  // v2.5 exploded offsets (local z, mm; §2). The top closes up (hands 4 mm under the bezel, inside
  // its ring and clear of the dial; the crystal 9 mm over it, not over the hands, which it would
  // dull) and the room goes to the movement layers.
  offsets: {
    crystal: 54,
    bezel: 45,
    hands: 41,
    dial: 24,
    case: 0,
    mainplate: -18,
    gears: -29,
    bridges: -44,
    rotor: -54,
    caseback: -64,
  },
  // Each part flies 0 → offset over `flight` of the section (power3.inOut), from its start. Odd
  // parts in this order twist +18° about local Z, even ones -18°, peaking mid-flight.
  stagger: [
    ['crystal', 0.18],
    ['caseback', 0.21],
    ['bezel', 0.24],
    ['rotor', 0.27],
    ['hands', 0.3],
    ['bridges', 0.33],
    ['dial', 0.36],
    ['gears', 0.39],
    ['mainplate', 0.42],
  ],
  flight: 0.32,
  twistDegrees: 18,
  // Labels (names only, v2.5): DOM 14/18 px wght 500 #10173a, right edge at x 27% (desktop 34%),
  // a 1 px leader at 40% from x 28.5% to the part's projected left rim; y = the part's projected
  // centre. Each fades in (opacity 0 → 1, x -6 px → 0, power2.out) over `labelIn` once its part
  // reaches 90% of its offset; `case` (which stays) once the mainplate below it has. All out in
  // S5 t 0-0.08.
  // `rim` = circles (x, y, r in the part's frame) whose leftmost projected point the leader meets.
  labels: [
    { text: 'Crystal', part: 'crystal', rim: [[0, 0, 16.95]] },
    { text: 'Dial · Lapis', part: 'dial', rim: [[0, 0, 16.6]] },
    { text: 'Case', part: 'case', rim: [[0, 0, 20]], after: 'mainplate' },
    {
      text: 'Movement',
      part: 'gears',
      // the three wheels (tools/assets/watch.js WHEELS)
      rim: [
        [-3.75, -6.495, 4.2],
        [3.045, -7.693, 3.0],
        [-9.482, -4.409, 2.2],
      ],
    },
    { text: 'Rotor', part: 'rotor', rim: [[0, 0, 15]] },
  ],
  labelIn: 0.04,
  labelRise: 6, // CSS px, from the left
  // Text right edge, and the gap to the leader's start, as shares of the viewport width (§6, §9).
  labelColumn: { portrait: 0.27, desktop: 0.34, gap: 0.015 },
  leaderOpacity: 0.4,
  labelsOut: [0, 0.08], // S5 local t
};

// §7. S5 Movement, dark. It starts from S4's hold exactly (S4's v2.5 offsets, not the v2.4 ones
// still printed in §7's t 0 column). The outer parts leave (t 0-0.3), the head flips so the rotor
// faces the camera, the movement closes up on the origin, the light goes lapis-black with rim
// lights and strong bloom, and the rotor, balance and gears start moving.
const S4_END = S4.keys[S4.keys.length - 1];
export const S5 = {
  // Camera and target: power2.inOut to t 0.3, then linear. Orientation: slerp power2.inOut on both
  // legs (the short way, through dial-away).
  keys: [
    {
      t: 0,
      cameraPosition: S4_END.cameraPosition, // (66, 271, 313), d 430
      cameraTarget: S4_END.cameraTarget, // (0, -17, 0)
      orientation: S4_END.orientation, // (-90, 0, 42)
    },
    // v2.6: both keys 10% further back (d 189 → 207, 180 → 199) and panned 7% of the width to
    // the camera's right, so the movement stays at x ≤ 84% over t 0.5-1 (was up to 93.7%).
    {
      t: 0.3,
      cameraPosition: [3.5, 66.5, 194.7], // elevation 20°, d 207 (v2.5: (0, 60, 177), d 189)
      cameraTarget: [3.5, -5, 0], // v2.5: (0, -5, 0)
      orientation: [140, 0, 60], // back up and towards the camera, rotor on top
    },
    {
      t: 1,
      cameraPosition: [-104, 63.2, 154.8], // azimuth -35°, d 199 (v2.5: (-97, 57, 139), d 180)
      cameraTarget: [2.7, -5, 1.9], // v2.5: (0, -5, 0)
      orientation: [105, 0, 120], // flatter
    },
  ],
  // v2.5: forward from S4's 420°, linear per leg: 420 → 450 (t 0.3) → 480.
  envRotationY: [
    [0, 420],
    [0.3, 450],
    [1, 480],
  ],
  // Light, bloom and vignette over t 0-0.3 (power1.inOut, §1.8).
  lightIn: [0, 0.3],
  from: {
    envIntensity: S4_END.envIntensity,
    exposure: S4_END.exposure,
    key: S1.keyLight.intensity,
    warm: 0,
    cool: 0,
    steel: 1,
    bloom: S1.bloom.intensity,
    threshold: S4_END.threshold,
    smoothing: S1.bloom.smoothing,
    radius: S1.bloom.radius,
    vignette: S4_END.vignette,
  },
  to: {
    envIntensity: 0.35,
    exposure: 0.9,
    key: 0,
    warm: 3.0,
    cool: 1.6,
    // v2.6: the steel plates (mainplate, bridges) reflect at 0.55 of their colour, so they read
    // as lit metal (p 0.8 mainplate L* ≈ 177, was a flat 232) and the gold rotor (204) is the
    // brightest part. The environment caused the white-out, not the rim lights or the bloom.
    steel: 0.55,
    // Strong bloom: S5 only (§1.7).
    bloom: 1.1,
    threshold: 0.55,
    smoothing: 0.2,
    radius: 0.75,
    vignette: 0.6,
  },
  rimLights: {
    warm: { colour: '#ffcf8a', position: [-80, 60, -90] },
    cool: { colour: '#7f9cff', position: [90, 20, -70] },
  },
  // Lapis-black, t 0-0.25, power1.inOut.
  background: {
    to: 0.25,
    inner: '#0b1330',
    outer: '#020309',
    centre: [0.5, 0.44],
    radius: 0.6,
  },
  // The outer parts leave: the top four up, case and caseback down, to ±260 mm over t 0-0.3
  // (power2.in), fading 1 → 0 over t 0.15-0.3. The exit runs in WORLD space (straight up/down on
  // screen, like the strap in S4); the parts keep their S4 local offsets while the head flips.
  // Read as local Z (§1.1), the flip would turn the top parts round through the frame and out of
  // the bottom (proposal to the user, S5 session).
  exit: {
    up: ['crystal', 'bezel', 'hands', 'dial'],
    down: ['case', 'caseback'],
    to: 260,
    move: [0, 0.3],
    fade: [0.15, 0.3],
  },
  // The movement closes up on the origin: local z offsets, power3.inOut over t 0.05-0.35.
  movement: {
    offsets: { mainplate: 1, gears: -1, bridges: -3, rotor: -6 },
    range: [0.05, 0.35],
  },
  // Time-based motion (§1.4) eases in over t 0-0.3 (power1.inOut): rotor and gear SPEEDS and the
  // balance AMPLITUDE, so nothing jumps.
  motionIn: [0, 0.3],
  rotor: { radiansPerSecond: 2.2, radiansPerSection: 2 * Math.PI },
  balance: { degrees: 150, hz: 1.5 }, // readable, not the real 4 Hz
  gears: { gearLarge: 0.5, gearMedium: -1.2, gearSmall: 2.6 }, // rad/s
  particles: {
    count: 9000,
    colours: [
      ['#e2b866', 0.85], // pyrite
      ['#8796c8', 0.15],
    ],
    radius: [18, 60], // mm from the world Y axis; densest near `peak`
    peak: 25,
    height: [-90, 90],
    size: [0.5, 1.5], // CSS px at `sizeDistance` mm from the camera; attenuates with distance
    sizeDistance: 180, // ≈ the camera's distance to the movement over t 0.3-1
    radiansPerSecond: 0.12,
    radiansPerSection: 2.4,
    risePerSecond: 6, // mm/s, wrapping in `height`
    fadeIn: [0.1, 0.3],
    seed: 5,
  },
  // DOM text. Rise: +8 px → 0 in (power2.out), 0 → -8 px out (power2.in), as S2.
  title: { lines: ['The heart', 'under the stone'], in: [0.25, 0.35], out: [0.92, 1.0] },
  // Visitors (live-site fix B1): the minimal header fades out before the title comes in and back
  // as it leaves, so the title never sits under "AARON" / "Watches".
  headerHidden: { out: [0.15, 0.25], back: [0.92, 1.0] },
  // The counter (number + unit line) comes in and leaves with the title; the number counts
  // linearly over `count`, then holds.
  counter: { value: 28800, unit: 'vph · 4 Hz', count: [0.3, 0.9] },
  // Visitors only (§1.9), never in ?record.
  spec: { text: 'Seen through the sapphire caseback.', in: [0.4, 0.5], out: [0.95, 1.0] },
};

// §8 S6 Reassemble, price, loop (v2.7). Light returns over t 0-0.2, the parts land bottom-up, the
// strap slides back, price + action hold. Visitors end there (price, "Shop AARON", full header; no
// LAPIS/LAZULI). ?record crossfades price + "Link in bio" out over the last 0.04 of p while the
// watch settles into S1 t = 0 and LAPIS/LAZULI come back: frame p 1 = frame p 0, so a video loops.
const S5_END = S5.keys[S5.keys.length - 1];
export const S6 = {
  // Camera, target, watch position and orientation keys; power2.inOut per leg, except the hold
  // drift (t 0.45-0.75, linear). `settle` is ?record only: visitors hold the t 0.75 pose to the end.
  keys: [
    {
      t: 0,
      cameraPosition: S5_END.cameraPosition, // (-104, 63.2, 154.8)
      cameraTarget: S5_END.cameraTarget, // (2.7, -5, 1.9)
      watchPosition: [0, 0, 0],
      orientation: S5_END.orientation, // (105, 0, 120)
      idleWeight: 0,
    },
    {
      t: 0.2,
      cameraPosition: [0, 30, 240],
      cameraTarget: [0, -10, 0],
      watchPosition: [0, 0, 0],
      orientation: [-60, 0, 30],
      idleWeight: 0,
    },
    {
      t: 0.45,
      cameraPosition: [0, 0, 300],
      cameraTarget: [0, -18, 0], // watch centre at y 36%
      watchPosition: [0, 0, 0],
      orientation: [8, -18, 0],
      idleWeight: 0.5,
    },
    {
      t: 0.75, // v2.7: was 0.78
      cameraPosition: [0, 0, 300],
      cameraTarget: [0, -18, 0],
      watchPosition: [0, 0, 0],
      orientation: [8, -22, 0], // linear drift from t 0.45
      idleWeight: 0.5,
      drift: true,
    },
    {
      t: 1, // v2.7: was 0.95 → 1.0. ?record only: exactly S1 t = 0.
      cameraPosition: S1.start.cameraPosition, // (0, 0, 340)
      cameraTarget: S1.start.cameraTarget, // (0, -6, 0)
      watchPosition: S1.watchPosition, // (-3, 0, 0)
      orientation: S1.start.orientation, // (9, -24, 0)
      idleWeight: 1,
      settle: true,
    },
  ],
  // Env rotation, forward (linear per leg): 720° = 0° = S1 t 0.
  envRotationY: [
    [0, 480],
    [0.2, 560],
    [0.45, 640],
    [0.78, 693],
    [0.95, 720],
  ],
  // Light, bloom, vignette and background: power1.inOut per leg.
  lightKeys: [
    { t: 0, ...S5.to, key: 0, steel: S5.to.steel, motion: 1 },
    {
      t: 0.2,
      envIntensity: 1.0,
      exposure: 1.0,
      key: S1.keyLight.intensity,
      warm: 0,
      cool: 0,
      steel: 1, // v2.6/v2.7: the steel plates back to their own colour over t 0-0.2
      motion: 0, // rotor, wheels and balance stop as the light returns
      bloom: S1.bloom.intensity,
      threshold: S1.bloom.threshold,
      smoothing: S1.bloom.smoothing,
      radius: S1.bloom.radius,
      vignette: 0.3,
    },
    { t: 0.45, envIntensity: 1.05, vignette: S1.vignette.darkness },
    { t: 0.75, envIntensity: 1.05 }, // v2.7: was 0.78
    { t: 1, envIntensity: S1.start.envIntensity }, // v2.7: was 0.95 → 1.0
  ],
  // v2.7 (added for the loop): the key light returns to S1's direction with the light.
  keyPosition: S1.keyLight.position,
  background: {
    // Lapis-black → chalk over t 0-0.2; the centre goes back to S1's over the ?record settle.
    toChalk: [0, 0.2],
    inner: S1.background.inner,
    outer: S1.background.outer,
    radius: S1.background.radius,
    centre: [0.5, 0.36],
  },
  particlesOut: [0, 0.15],
  // ?record: the S1 base ring comes back (arc hidden, as at p 0).
  ringIn: [0.8, 0.95],
  // Landing (bottom-up): each part from its S5 end state home over `flight`, power3.out. The
  // crystal lands last in two steps (v2.7): power3.out to `hover` mm over the bezel, then a short
  // back.out(1.4) "click" home (7% overshoot = 0.42 mm, clear of the hands' cap 0.55 mm below).
  landing: [
    ['caseback', 0.08],
    ['rotor', 0.1],
    ['bridges', 0.12],
    ['gears', 0.14],
    ['mainplate', 0.16],
    ['case', 0.18],
    ['dial', 0.22],
    ['hands', 0.25],
    ['bezel', 0.28],
    ['crystal', 0.31],
  ],
  flight: 0.12,
  crystal: { hover: 6, approach: [0.31, 0.39], click: [0.39, 0.43], clickEase: 'back.out(1.4)' },
  strap: { in: [0.3, 0.45] }, // world y -140 → 0, opacity 0 → 1, power2.out
  // DOM (§8). Price: live priceKobo for `slug`, hidden if the API fails.
  slug: 'lapis-lazuli',
  product: 'Lapis lazuli · 40 mm steel',
  cta: { text: 'Shop AARON', to: '/watches' }, // visitors
  bio: 'Link in bio', // v2.7 (?record): was the "aaron.store" URL line
  priceIn: [0.45, 0.52],
  productIn: [0.47, 0.54],
  actionIn: [0.49, 0.56],
  // v2.7: ?record only (was out t 0.74-0.80 in both modes); visitors keep price + CTA to the end.
  finaleOut: [0.78, 0.88],
  headerIn: [0.5, 0.58], // visitors: the full header replaces the minimal one
  // ?record (v2.7; power2.out). The settling camera carries LAPIS out of the top zone at t ≈ 0.877
  // and LAZULI inside x 85% at t ≈ 0.902, so each stays under 0.4 opacity until then. LAPIS
  // crossfades with the price block (far apart on screen); LAZULI and the line share the block's
  // band, so they start once it has gone (t 0.88).
  wordsIn: { lapis: [0.865, 0.97], lazuli: [0.89, 0.98] }, // v2.6: 0.84-0.95, 0.86-0.97
  lineIn: [0.9, 0.98],
  rise: S2.copyRise, // CSS px, as the S2 copy
};

// §1.5 (v2.3). What must stay out of TikTok's UI zones in ?record portrait frames; the capture
// script checks every frame and fails the run on a violation.
//  - text (DOM and 3D) at opacity ≥ textMinOpacity: it may only pass through a zone faded;
//  - `alwaysParts` (projected vertices) on every frame;
//  - a stop's `focal` parts while that stop holds.
// Strap, case/lug edges and top-zone crops of lugs may pass through.
export const SAFE_ZONES = { top: 0.08, right: 0.15, bottom: 0.2 };
export const ZONE_RULES = { textMinOpacity: 0.4, alwaysParts: ['dial'] };

// v2.6: while S5's outer parts leave (S5 t 0-0.3), they may pass through the zones; anything that
// holds must still stay out.
export const EXIT_PASS = {
  from: at('s5', S5.exit.move[0]),
  to: at('s5', S5.exit.move[1]),
  parts: [...S5.exit.up, ...S5.exit.down],
};

// v2.7: the mirror of EXIT_PASS. While an S6 part flies home from off-frame it may pass through the
// zones (the dial enters through the top); once it has landed it must stay out.
export const LAND_PASS = S6.landing.map(([part, start]) => ({
  part,
  from: at('s6', start),
  to: at('s6', part === 'crystal' ? S6.crystal.click[1] : start + S6.flight),
}));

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
    // Clear glass here too: the transmissive sapphire softened the dial even at full resolution
    // (see withClearGlass in Watch.jsx).
    glass: 'clear',
    multisampling: 4,
    bloomResolutionScale: 1,
    transmissionResolutionScale: 1,
    shadowMapSize: 2048,
  },
  live: {
    name: 'live',
    adaptive: true,
    // PerformanceMonitor's factor (0-1) maps onto this DPR range, capped at the device's own.
    // Desktop floor (live-site fix A): 1.5, even on a 1x screen, as long as the frame stays within
    // `desktopPixelBudget` render pixels (1366x657 at 1.5 ≈ 2.02 MP). Bigger windows get a lower
    // floor, never below 1: at 1920x969 the 1.5 floor ran at ~37 fps on the build laptop.
    dpr: { min: 0.75, desktopMin: 1.5, desktopPixelBudget: 2_020_000, max: 2, start: 0.5 },
    // 'clear': non-transmissive glass (see withClearGlass in Watch.jsx).
    glass: 'clear',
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
