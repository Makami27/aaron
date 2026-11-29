// Everything that moves, as plain mutable objects. The GSAP timeline writes here; the scene reads
// it every frame in useFrame and the overlay reads it on the GSAP ticker. Nothing here goes through
// React state, so scrolling never re-renders React.
import * as THREE from 'three';
import { S1, S2, S3, S4, S6 } from './storyboard.js';

const DEG = Math.PI / 180;

export function quaternionFromDegrees([x, y, z]) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(x * DEG, y * DEG, z * DEG, 'XYZ'));
}

export function createRig() {
  return {
    progress: 0,
    startedAt: null, // performance.now() seconds when the scene clock started
    stop: null, // reduced motion: the still pose currently shown
    camera: {
      position: new THREE.Vector3(...S1.start.cameraPosition),
      target: new THREE.Vector3(...S1.start.cameraTarget),
    },
    watch: {
      position: new THREE.Vector3(...S1.watchPosition),
      quaternion: quaternionFromDegrees(S1.start.orientation),
      idleWeight: 1,
    },
    strap: { offset: new THREE.Vector3(), opacity: 1 }, // offset in world space (§1.1)
    // S4 (§6): each part's exploded offset along local Z (mm) and twist about it (degrees).
    explode: Object.fromEntries(Object.keys(S4.offsets).map((name) => [name, { z: 0, twist: 0 }])),
    // S4 labels: opacity and horizontal offset in CSS px.
    labels: S4.labels.map(() => ({ opacity: 0, x: -S4.labelRise })),
    light: {
      envRotationY: S1.start.envRotationY,
      envIntensity: S1.start.envIntensity,
      exposure: S1.start.exposure,
      key: S1.keyLight.intensity,
      warm: 0, // S5 rim lights (§7)
      cool: 0,
      steel: 1, // S5: share of the steel plates' colour (§7, v2.6)
      keyPosition: new THREE.Vector3(...S1.keyLight.position),
    },
    background: {
      inner: new THREE.Color(S1.background.inner),
      outer: new THREE.Color(S1.background.outer),
      centre: new THREE.Vector2(...S1.background.centre),
      radius: S1.background.radius,
      crosshair: 0,
      crosshairCentre: new THREE.Vector2(...S2.crosshairCentre),
    },
    post: {
      bloom: S1.bloom.intensity,
      threshold: S1.bloom.threshold,
      smoothing: S1.bloom.smoothing,
      radius: S1.bloom.radius,
      vignette: S1.vignette.darkness,
    },
    ring: { opacity: 1, arcOpacity: 1 },
    // Scroll-driven visibility (1 = shown). The S1 intro (time-driven) multiplies on top. Each word
    // has its own, because S6 brings them back at different times.
    text: { lapis: 1, lazuli: 1, line: 1, cue: 1 },
    // S2 copy blocks (§4): opacity and vertical offset in CSS px.
    copy: S2.copy.map(() => ({ opacity: 0, y: S2.copyRise })),
    // S3 (§5): the giant vertical AARON. `y` = ink centre, as a share of the viewport height at the
    // hold camera; the scene turns it into a world position.
    vertical: { y: S3.vertical.y.enter, opacity: 0 },
    // S3 "Slim profile" copy: opacity and vertical offset in CSS px, as the S2 blocks.
    profileCopy: { opacity: 0, y: S2.copyRise },
    // S5 (§7). `exit.u` = how far the outer parts are along their world-space exit (eased 0-1),
    // `exit.opacity` their fade. `movement.motion` scales rotor/gear speed and balance amplitude;
    // `rotorScroll` is the rotor's scroll-driven turn (radians).
    exit: { u: 0, opacity: 1 },
    movement: { motion: 0, rotorScroll: 0 },
    // Particle opacity and the scroll-driven part of their angle (radians).
    particles: { opacity: 0, spin: 0 },
    // S5 text: title, counter (number + unit) and the visitors' spec line.
    movementText: {
      title: { opacity: 0, y: S2.copyRise },
      counter: { opacity: 0, y: S2.copyRise, value: 0 },
      spec: { opacity: 0, y: S2.copyRise },
    },
    // S6 (§8): how far each outer part is on its way home (0 = still where S5 left it, 1 = home).
    land: Object.fromEntries(S6.landing.map(([name]) => [name, 0])),
    // S6 DOM: price, product line, action (CTA or "Link in bio"), and the visitors' full header.
    finale: {
      price: { opacity: 0, y: S6.rise },
      product: { opacity: 0, y: S6.rise },
      action: { opacity: 0, y: S6.rise, scale: 0.96 },
      header: 0,
    },
    // Visitors: 1 = the minimal header is hidden (S5, live-site fix B1).
    miniHeader: { hidden: 0 },
  };
}

const easeOutQuad = (x) => 1 - (1 - x) ** 2; // GSAP power2.out

// The S1 word intro (§3): 0 → 1 over S1.wordIntro.seconds, `delay` seconds after the clock starts.
export function introAmount(seconds, delay) {
  const share = (seconds - delay) / S1.wordIntro.seconds;
  return easeOutQuad(Math.min(1, Math.max(0, share)));
}

// The scene clock (§1.4): frozen by the capture/record scripts, otherwise seconds since the
// landing started (loader gone, or assets ready in ?record). 0 until then.
export function sceneSeconds(startedAt) {
  const frozen = window.__aaron?.frozenTime;
  if (frozen !== null && frozen !== undefined) return frozen;
  return startedAt === null ? 0 : Math.max(0, performance.now() / 1000 - startedAt);
}
