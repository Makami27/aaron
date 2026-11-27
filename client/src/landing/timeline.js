// One master GSAP timeline, scrubbed by one ScrollTrigger over the scroll spacer. Its duration is 1,
// so a tween's position IS the global progress p. Each section adds its tweens under its label.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { quaternionFromDegrees } from './rig.js';
import * as THREE from 'three';
import { S1, S2, S3, S4, S5, SECTIONS, at } from './storyboard.js';

gsap.registerPlugin(ScrollTrigger);

// Tweens a slerp between two orientations. GSAP renders tweens in order when the playhead jumps,
// so the latest segment always wins, scrubbing forwards or backwards.
function addTurn(timeline, rig, fromDegrees, toDegrees, start, end, ease) {
  const from = quaternionFromDegrees(fromDegrees);
  const to = quaternionFromDegrees(toDegrees);
  const turn = { k: 0 };
  timeline.fromTo(
    turn,
    { k: 0 },
    {
      k: 1,
      ease,
      duration: end - start,
      immediateRender: false,
      onUpdate: () => rig.watch.quaternion.slerpQuaternions(from, to, turn.k),
    },
    start,
  );
}

// fromTo on plain numbers or vector-like objects, between two global progress values.
function addTween(timeline, target, from, to, start, end, ease = 'none') {
  timeline.fromTo(
    target,
    from,
    { ...to, ease, duration: end - start, immediateRender: false },
    start,
  );
}

function addS1(timeline, rig) {
  const moveStart = at('s1', S1.moveFrom);
  const end = at('s1', 1);
  const [sx, sy, sz] = S1.start.cameraPosition;
  const [ex, ey, ez] = S1.end.cameraPosition;
  addTween(
    timeline,
    rig.camera.position,
    { x: sx, y: sy, z: sz },
    { x: ex, y: ey, z: ez },
    moveStart,
    end,
    'power2.inOut',
  );
  addTurn(timeline, rig, S1.start.orientation, S1.end.orientation, moveStart, end, 'power2.inOut');
  addTween(
    timeline,
    rig.watch,
    { idleWeight: 1 },
    { idleWeight: 0 },
    at('s1', S1.idle.fadeFrom),
    at('s1', S1.idle.fadeTo),
    'power1.inOut',
  );
  addTween(
    timeline,
    rig.light,
    {
      envRotationY: S1.start.envRotationY,
      envIntensity: S1.start.envIntensity,
      exposure: S1.start.exposure,
    },
    {
      envRotationY: S1.end.envRotationY,
      envIntensity: S1.end.envIntensity,
      exposure: S1.end.exposure,
    },
    at('s1', 0),
    end,
  );
  const fadeOut = (key, [from, to]) =>
    addTween(
      timeline,
      rig.text,
      { [key]: 1 },
      { [key]: 0 },
      at('s1', from),
      at('s1', to),
      'power2.in',
    );
  fadeOut('words', S1.wordsOut);
  fadeOut('line', S1.lineOut);
  fadeOut('cue', S1.cueOut);
}

const xyz = ([x, y, z]) => ({ x, y, z });
const LIGHT_KEYS = ['envRotationY', 'envIntensity', 'exposure'];
// A hex colour as plain { r, g, b } in three's working (linear) space, so GSAP tweens only those.
const rgb = (hex) => {
  const { r, g, b } = new THREE.Color(hex);
  return { r, g, b };
};
const pick = (values, keys) => Object.fromEntries(keys.map((key) => [key, values[key]]));

// One S2 move between two poses (§4): watch position, camera, target and orientation with
// `cameraEase`; light, bloom threshold and crosshair with `lightEase`.
function addMove(timeline, rig, from, to, start, end, { cameraEase, lightEase }) {
  const { camera } = rig;
  const move = (target, a, b, ease) => addTween(timeline, target, a, b, start, end, ease);
  move(rig.watch.position, xyz(from.watchPosition), xyz(to.watchPosition), cameraEase);
  move(camera.position, xyz(from.cameraPosition), xyz(to.cameraPosition), cameraEase);
  move(camera.target, xyz(from.cameraTarget), xyz(to.cameraTarget), cameraEase);
  addTurn(timeline, rig, from.orientation, to.orientation, start, end, cameraEase);
  move(rig.light, pick(from, LIGHT_KEYS), pick(to, LIGHT_KEYS), lightEase);
  move(rig.post, { threshold: from.threshold }, { threshold: to.threshold }, lightEase);
  move(rig.background, { crosshair: from.crosshair }, { crosshair: to.crosshair }, lightEase);
}

// S2: turn into each stop (no copy), then hold with a linear drift while its copy shows.
function addS2(timeline, rig) {
  const p = (t) => at('s2', t);
  let pose = S2.start;
  S2.stops.forEach((stop, i) => {
    const arrived = { ...pose, ...stop.from };
    const [turnStart, turnEnd] = stop.turn;
    const [holdStart, holdEnd] = stop.hold;
    addMove(timeline, rig, pose, arrived, p(turnStart), p(turnEnd), {
      cameraEase: 'power2.inOut',
      lightEase: 'power1.inOut',
    });
    pose = { ...arrived, ...stop.to };
    addMove(timeline, rig, arrived, pose, p(holdStart), p(holdEnd), {
      cameraEase: 'none',
      lightEase: 'none',
    });

    addCopy(timeline, rig.copy[i], stop.copy.in.map(p), stop.copy.out.map(p));
  });
}

// Copy in (opacity 0→1, +rise → 0, power2.out) and out (1→0, 0 → -rise, power2.in), as in §4.
function addCopy(timeline, block, [inStart, inEnd], [outStart, outEnd]) {
  const rise = S2.copyRise;
  addTween(
    timeline,
    block,
    { opacity: 0, y: rise },
    { opacity: 1, y: 0 },
    inStart,
    inEnd,
    'power2.out',
  );
  addTween(
    timeline,
    block,
    { opacity: 1, y: 0 },
    { opacity: 0, y: -rise },
    outStart,
    outEnd,
    'power2.in',
  );
}

// S3 (§5): turn side-on with the ring centred, then a slow drift while the giant AARON holds.
function addS3(timeline, rig) {
  const p = (t) => at('s3', t);
  const [turnStart, turnEnd] = S3.turn;
  const move = (from, to, start, end, { cameraEase, turnEase, lightEase }) => {
    const tween = (target, a, b, ease) => addTween(timeline, target, a, b, p(start), p(end), ease);
    tween(rig.watch.position, xyz(from.watchPosition), xyz(to.watchPosition), cameraEase);
    tween(rig.camera.position, xyz(from.cameraPosition), xyz(to.cameraPosition), cameraEase);
    tween(rig.camera.target, xyz(from.cameraTarget), xyz(to.cameraTarget), cameraEase);
    addTurn(timeline, rig, from.orientation, to.orientation, p(start), p(end), turnEase);
    tween(rig.light, pick(from, LIGHT_KEYS), pick(to, LIGHT_KEYS), lightEase);
    tween(rig.post, { threshold: from.threshold }, { threshold: to.threshold }, lightEase);
  };
  // Env rotation is linear throughout (§5); intensity/exposure only change over the hold.
  move(S3.start, S3.side, turnStart, turnEnd, {
    cameraEase: 'power2.inOut',
    turnEase: 'power2.inOut',
    lightEase: 'none',
  });
  move(S3.side, S3.end, turnEnd, 1, {
    cameraEase: 'power2.inOut',
    turnEase: 'none',
    lightEase: 'none',
  });

  const { background } = S3;
  addTween(
    timeline,
    rig.background.inner,
    rgb(S1.background.inner),
    rgb(background.inner),
    p(background.from),
    p(1),
    'power1.inOut',
  );
  addTween(
    timeline,
    rig.background.outer,
    rgb(S1.background.outer),
    rgb(background.outer),
    p(background.from),
    p(1),
    'power1.inOut',
  );
  addTween(
    timeline,
    rig.background,
    { radius: S1.background.radius },
    { radius: background.radius },
    p(background.from),
    p(1),
    'power1.inOut',
  );
  addTween(
    timeline,
    rig.ring,
    { opacity: 1 },
    { opacity: 0 },
    p(S3.ringOut[0]),
    p(S3.ringOut[1]),
    'power1.inOut',
  );

  // The word is off-screen at both ends of its travel: it appears at `travelOpacity` and is hidden
  // again at the end. It inks up to 1 over `inkIn` and back down over `inkOut`.
  const { vertical } = S3;
  const [inStart, inEnd] = vertical.in;
  const [outStart, outEnd] = vertical.out;
  const travel = vertical.travelOpacity;
  timeline.set(rig.vertical, { opacity: travel }, p(inStart));
  addTween(
    timeline,
    rig.vertical,
    { opacity: travel },
    { opacity: 1 },
    p(vertical.inkIn[0]),
    p(vertical.inkIn[1]),
    'power1.inOut',
  );
  addTween(
    timeline,
    rig.vertical,
    { opacity: 1 },
    { opacity: travel },
    p(vertical.inkOut[0]),
    p(vertical.inkOut[1]),
    'power1.inOut',
  );
  timeline.set(rig.vertical, { opacity: 0 }, p(outEnd));
  addTween(
    timeline,
    rig.vertical,
    { y: vertical.y.enter },
    { y: vertical.y.hold },
    p(inStart),
    p(inEnd),
    'power2.out',
  );
  addTween(
    timeline,
    rig.vertical,
    { y: vertical.y.hold },
    { y: vertical.y.leave },
    p(outStart),
    p(outEnd),
    'power2.in',
  );

  addCopy(timeline, rig.profileCopy, S3.copy.in.map(p), S3.copy.out.map(p));
}

// Where a power3.inOut flight reaches `share` of its distance, as a share of its duration (§6:
// a label comes in when its part is 90% of the way out).
function power3InOutAt(share) {
  return share < 0.5 ? Math.cbrt(share / 4) : 1 - Math.cbrt(2 * (1 - share)) / 2;
}

// S4 (§6): strap out and tip dial-up (t 0-0.22), staggered explode (t 0.18-0.74), hold.
function addS4(timeline, rig) {
  const p = (t) => at('s4', t);
  const tween = (target, from, to, start, end, ease) =>
    addTween(timeline, target, from, to, p(start), p(end), ease);

  // Camera, target, watch position and orientation: power2.inOut between the keys up to t 0.70,
  // then linear. Env intensity / exposure, vignette and bloom threshold: power1.inOut.
  S4.keys.slice(1).forEach((to, i) => {
    const from = S4.keys[i];
    const ease = to.t > 0.7 ? 'none' : 'power2.inOut';
    tween(
      rig.camera.position,
      xyz(from.cameraPosition),
      xyz(to.cameraPosition),
      from.t,
      to.t,
      ease,
    );
    tween(rig.camera.target, xyz(from.cameraTarget), xyz(to.cameraTarget), from.t, to.t, ease);
    tween(rig.watch.position, xyz(from.watchPosition), xyz(to.watchPosition), from.t, to.t, ease);
    addTurn(timeline, rig, from.orientation, to.orientation, p(from.t), p(to.t), ease);
    const light = (key) => ({ envIntensity: key.envIntensity, exposure: key.exposure });
    tween(rig.light, light(from), light(to), from.t, to.t, 'power1.inOut');
    tween(
      rig.post,
      { vignette: from.vignette },
      { vignette: to.vignette },
      from.t,
      to.t,
      'power1.inOut',
    );
    tween(
      rig.post,
      { threshold: from.threshold },
      { threshold: to.threshold },
      from.t,
      to.t,
      'power1.inOut',
    );
  });
  // v2.5: forward, 175° → 420° (= 60°), linear over the whole section.
  const [envFrom, envTo] = S4.envRotationY;
  tween(rig.light, { envRotationY: envFrom }, { envRotationY: envTo }, 0, 1, 'none');
  tween(
    rig.light.keyPosition,
    xyz(S1.keyLight.position),
    xyz(S4.keyPosition),
    0,
    S4.keyFrom,
    'power2.inOut',
  );

  const [strapFrom, strapTo] = S4.strap.out;
  tween(rig.strap.offset, { y: 0 }, { y: S4.strap.drop }, strapFrom, strapTo, 'power2.in');
  tween(rig.strap, { opacity: 1 }, { opacity: 0 }, strapFrom, strapTo, 'power2.in');

  const { background } = S4;
  const fromBackground = S3.background;
  tween(
    rig.background.inner,
    rgb(fromBackground.inner),
    rgb(background.inner),
    background.from,
    background.to,
    'power1.inOut',
  );
  tween(
    rig.background.outer,
    rgb(fromBackground.outer),
    rgb(background.outer),
    background.from,
    background.to,
    'power1.inOut',
  );
  tween(
    rig.background,
    { radius: fromBackground.radius },
    { radius: background.radius },
    background.from,
    background.to,
    'power1.inOut',
  );

  // Each part flies out along local Z (power3.inOut) and twists ±18° about it, peaking mid-flight.
  const arrivals = {};
  S4.stagger.forEach(([name, start], i) => {
    const offset = S4.offsets[name];
    const sign = i % 2 === 0 ? 1 : -1; // 1st, 3rd, … are the "odd" parts
    const part = rig.explode[name];
    const flight = { u: 0 };
    timeline.fromTo(
      flight,
      { u: 0 },
      {
        u: 1,
        ease: 'power3.inOut',
        duration: p(start + S4.flight) - p(start),
        immediateRender: false,
        onUpdate: () => {
          part.z = offset * flight.u;
          part.twist = sign * S4.twistDegrees * Math.sin(Math.PI * flight.u);
        },
      },
      p(start),
    );
    arrivals[name] = start + power3InOutAt(0.9) * S4.flight;
  });

  // Labels: in once their part is 90% out (`case` with the mainplate below it); out in S5.
  const [outStart, outEnd] = S4.labelsOut;
  S4.labels.forEach((label, i) => {
    const start = arrivals[label.after ?? label.part];
    const target = rig.labels[i];
    const hidden = { opacity: 0, x: -S4.labelRise };
    tween(target, hidden, { opacity: 1, x: 0 }, start, start + S4.labelIn, 'power2.out');
    addTween(
      timeline,
      target,
      { opacity: 1, x: 0 },
      { opacity: 0, x: 0 },
      at('s5', outStart),
      at('s5', outEnd),
      'power2.in',
    );
  });
}

// S5 (§7): outer parts leave, the head flips rotor-up, the movement closes up, the light goes
// lapis-black with rim lights and strong bloom, particles and text come in.
function addS5(timeline, rig) {
  const p = (t) => at('s5', t);
  const tween = (target, from, to, start, end, ease) =>
    addTween(timeline, target, from, to, p(start), p(end), ease);

  // Camera and target: power2.inOut to t 0.3, then linear. Orientation: power2.inOut both legs.
  S5.keys.slice(1).forEach((to, i) => {
    const from = S5.keys[i];
    const ease = from.t === 0 ? 'power2.inOut' : 'none';
    tween(
      rig.camera.position,
      xyz(from.cameraPosition),
      xyz(to.cameraPosition),
      from.t,
      to.t,
      ease,
    );
    tween(rig.camera.target, xyz(from.cameraTarget), xyz(to.cameraTarget), from.t, to.t, ease);
    addTurn(timeline, rig, from.orientation, to.orientation, p(from.t), p(to.t), 'power2.inOut');
  });
  S5.envRotationY.slice(1).forEach(([t, degrees], i) => {
    const [fromT, fromDegrees] = S5.envRotationY[i];
    tween(rig.light, { envRotationY: fromDegrees }, { envRotationY: degrees }, fromT, t, 'none');
  });

  // Light, bloom, vignette.
  const [lightStart, lightEnd] = S5.lightIn;
  const LIGHT = ['envIntensity', 'exposure', 'key', 'warm', 'cool', 'steel'];
  const POST = ['bloom', 'threshold', 'smoothing', 'radius', 'vignette'];
  tween(rig.light, pick(S5.from, LIGHT), pick(S5.to, LIGHT), lightStart, lightEnd, 'power1.inOut');
  tween(rig.post, pick(S5.from, POST), pick(S5.to, POST), lightStart, lightEnd, 'power1.inOut');

  const { background } = S5;
  const fromBackground = S4.background;
  const darken = (target, from, to) => tween(target, from, to, 0, background.to, 'power1.inOut');
  darken(rig.background.inner, rgb(fromBackground.inner), rgb(background.inner));
  darken(rig.background.outer, rgb(fromBackground.outer), rgb(background.outer));
  darken(
    rig.background.centre,
    { x: S1.background.centre[0], y: S1.background.centre[1] },
    { x: background.centre[0], y: background.centre[1] },
  );
  darken(rig.background, { radius: fromBackground.radius }, { radius: background.radius });

  // Outer parts: world-space exit (power2.in) and fade (linear).
  const { exit, movement } = S5;
  tween(rig.exit, { u: 0 }, { u: 1 }, exit.move[0], exit.move[1], 'power2.in');
  tween(rig.exit, { opacity: 1 }, { opacity: 0 }, exit.fade[0], exit.fade[1], 'none');

  // The movement closes up on the origin (local z offsets from S4's).
  const [moveStart, moveEnd] = movement.range;
  for (const [name, offset] of Object.entries(movement.offsets)) {
    tween(
      rig.explode[name],
      { z: S4.offsets[name] },
      { z: offset },
      moveStart,
      moveEnd,
      'power3.inOut',
    );
  }
  tween(rig.movement, { motion: 0 }, { motion: 1 }, ...S5.motionIn, 'power1.inOut');
  tween(
    rig.movement,
    { rotorScroll: 0 },
    { rotorScroll: S5.rotor.radiansPerSection },
    0,
    1,
    'none',
  );

  const { particles } = S5;
  tween(rig.particles, { opacity: 0 }, { opacity: 1 }, ...particles.fadeIn, 'none');
  tween(rig.particles, { spin: 0 }, { spin: particles.radiansPerSection }, 0, 1, 'none');

  // Text. The counter comes in and leaves with the title.
  const text = rig.movementText;
  const { title, counter, spec } = S5;
  addCopy(timeline, text.title, title.in.map(p), title.out.map(p));
  addCopy(timeline, text.counter, title.in.map(p), title.out.map(p));
  addCopy(timeline, text.spec, spec.in.map(p), spec.out.map(p));
  tween(text.counter, { value: 0 }, { value: counter.value }, ...counter.count, 'none');
}

export function buildTimeline(rig) {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  for (const section of SECTIONS) timeline.addLabel(section.name, section.start);
  addS1(timeline, rig);
  addS2(timeline, rig);
  addS3(timeline, rig);
  addS4(timeline, rig);
  addS5(timeline, rig);
  // S6 adds its tweens here.
  timeline.set({}, {}, 1); // keeps the duration at exactly 1
  return timeline;
}

const nearest = (stops, progress) =>
  stops.reduce((best, stop) =>
    Math.abs(stop - progress) < Math.abs(best - progress) ? stop : best,
  );

// Lenis + ScrollTrigger wiring, exactly as CLAUDE.md says.
// Reduced motion (§11): native scrolling, and instead of scrubbing, the timeline jumps to the
// nearest still pose, behind a short fade that `onStop(stop, jump)` runs.
export function startScroll({ spacer, timeline, rig, isSmooth, stops, onStop }) {
  let lenis = null;
  let tick = null;
  if (isSmooth) {
    lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
      syncTouch: false,
      autoRaf: false,
    });
    lenis.on('scroll', ScrollTrigger.update);
    tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }

  const showStop = (progress) => {
    const stop = nearest(stops, progress);
    if (stop === rig.stop) return;
    rig.stop = stop;
    onStop(() => {
      timeline.progress(stop);
      rig.progress = stop;
    });
  };

  const trigger = ScrollTrigger.create({
    trigger: spacer,
    start: 'top top',
    end: 'bottom bottom',
    ...(stops ? {} : { scrub: true, animation: timeline }),
    onUpdate: (self) => {
      if (stops) showStop(self.progress);
      else rig.progress = self.progress;
    },
  });
  if (stops) {
    rig.stop = nearest(stops, trigger.progress);
    timeline.progress(rig.stop);
  }
  ScrollTrigger.refresh();

  return {
    lenis,
    trigger,
    stop() {
      trigger.kill();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
    },
  };
}
