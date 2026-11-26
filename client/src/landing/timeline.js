// One master GSAP timeline, scrubbed by one ScrollTrigger over the scroll spacer. Its duration is 1,
// so a tween's position IS the global progress p. Each section adds its tweens under its label.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { quaternionFromDegrees } from './rig.js';
import { S1, SECTIONS, at } from './storyboard.js';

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

export function buildTimeline(rig) {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  for (const section of SECTIONS) timeline.addLabel(section.name, section.start);
  addS1(timeline, rig);
  // Later sections (S2-S6) add their tweens here.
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
