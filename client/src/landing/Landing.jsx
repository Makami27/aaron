// The landing page: a fixed 3D canvas behind DOM text, driven by one scroll timeline.
// STORYBOARD.md is the source of every number. Three modes (§1.9): visitor, ?record (TikTok
// capture), and visitor with reduced motion.
import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useLocation } from 'react-router-dom';
import { wakeApi } from '../lib/api.js';
import { readCaptureModes } from '../lib/captureModes.js';
import { CopyBlocks } from './CopyBlocks.jsx';
import { ExplodeLabels } from './ExplodeLabels.jsx';
import { Finale } from './Finale.jsx';
import { Loader } from './Loader.jsx';
import { MiniHeader } from './MiniHeader.jsx';
import { MovementCopy } from './MovementCopy.jsx';
import { createRig, introAmount, sceneSeconds } from './rig.js';
import LandingCanvas from './scene/LandingCanvas.jsx';
import {
  QUALITY,
  REDUCED_MOTION_FADE_SECONDS,
  REDUCED_MOTION_STOPS,
  S1,
  SECTIONS,
  TOTAL_SCREENS,
} from './storyboard.js';
import { buildTimeline, startScroll } from './timeline.js';
import './landing.css';

const LAZULI_DELAY = S1.words[1].delay;

function useModes() {
  const { search } = useLocation();
  return useMemo(
    () => ({
      // ?record and ?quality=full (the capture script) only work in dev builds (captureModes.js).
      ...readCaptureModes(search),
      prefersStill: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    }),
    [search],
  );
}

// Without WebGL2 (or if the model fails), show the still poster instead of the canvas.
class PosterOnError extends Component {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <img
        className="landing-poster"
        src="/images/hero-poster-1200.webp"
        alt="AARON watch with a lapis lazuli dial, steel case and navy strap"
      />
    );
  }
}

// DOM text opacity, updated on GSAP's ticker from the rig (never React state).
function useOverlay(rig, refs, isRecordMode) {
  useEffect(() => {
    const update = () => {
      const seconds = sceneSeconds(rig.startedAt);
      const intro = introAmount(seconds, LAZULI_DELAY);
      const { line, cue } = refs;
      if (line.current) {
        line.current.style.opacity = String(intro * rig.text.line);
        line.current.style.transform = `translate(-50%, calc(-50% + ${(1 - intro) * 13}px))`;
      }
      if (cue.current) cue.current.style.opacity = String(Math.min(intro, rig.text.cue));
    };
    gsap.ticker.add(update);
    window.__aaron?.register({ dom: { line: refs.line.current, cue: refs.cue.current } });
    return () => gsap.ticker.remove(update);
  }, [rig, refs, isRecordMode]);
}

export function Landing() {
  const { isRecordMode, isFullQuality, prefersStill } = useModes();
  const quality = isFullQuality ? QUALITY.full : QUALITY.live;
  const rig = useMemo(createRig, []);
  const timeline = useMemo(() => buildTimeline(rig, { isRecordMode }), [rig, isRecordMode]);
  const spacer = useRef(null);
  const fade = useRef(null);
  const refs = useMemo(() => ({ line: { current: null }, cue: { current: null } }), []);
  // S4 label elements, filled by ExplodeLabels and moved by the scene every frame.
  const labels = useMemo(() => ({ items: [] }), []);
  const [isReady, setIsReady] = useState(false);
  const motionScale = prefersStill ? 0 : 1;

  useOverlay(rig, refs, isRecordMode);

  // Wake the (possibly sleeping) API as soon as the page opens (production only, see wakeApi).
  useEffect(wakeApi, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-recording', isRecordMode);
    return () => document.documentElement.classList.remove('is-recording');
  }, [isRecordMode]);

  useEffect(() => {
    const scroll = startScroll({
      spacer: spacer.current,
      timeline,
      rig,
      isSmooth: !prefersStill,
      stops: prefersStill ? REDUCED_MOTION_STOPS : null,
      onStop: (jump) => {
        const half = REDUCED_MOTION_FADE_SECONDS / 2;
        gsap
          .timeline()
          .to(fade.current, { opacity: 1, duration: half, ease: 'none' })
          .call(jump)
          .to(fade.current, { opacity: 0, duration: half, ease: 'none' });
      },
    });
    window.__aaron?.register({
      rig, // dev experiments only: the timeline overwrites it whenever the playhead moves
      lenis: scroll.lenis,
      sections: SECTIONS.map(({ label, start, end }) => ({ name: label, start, end })),
      scrollLength: () => scroll.trigger.end - scroll.trigger.start,
    });
    return () => {
      scroll.stop();
      window.__aaron?.unregister(
        'lenis',
        'sections',
        'scrollLength',
        'parts',
        'target',
        'dom',
        'rig',
      );
    };
  }, [timeline, rig, prefersStill]);

  const startClock = useCallback(() => {
    rig.startedAt ??= performance.now() / 1000;
  }, [rig]);

  const handleReady = useCallback(() => {
    setIsReady(true);
    rig.isReady = true;
    if (isRecordMode) startClock();
  }, [rig, isRecordMode, startClock]);

  useEffect(() => {
    // Ready for capture = scene compiled and the scene clock running (loader gone for visitors).
    window.__aaron?.register({
      // …and the S6 price either loaded or given up on, so a capture never catches it mid-fetch.
      isReady: () => rig.isReady === true && rig.startedAt !== null && rig.price === 'settled',
      quality: quality.name,
    });
  }, [rig, quality]);

  return (
    <main className="landing">
      <div className="landing-stage">
        <PosterOnError onFail={handleReady}>
          <LandingCanvas
            rig={rig}
            quality={quality}
            motionScale={motionScale}
            labels={labels}
            onReady={handleReady}
          />
        </PosterOnError>
      </div>
      <div className="landing-fade" ref={fade} aria-hidden="true" />

      {!isRecordMode && <MiniHeader rig={rig} />}
      <div className="landing-overlay">
        <h1 className="visually-hidden">Lapis lazuli, by AARON</h1>
        <p className="landing-line" ref={(element) => (refs.line.current = element)}>
          Twelve stones. Twelve watches.
        </p>
        <CopyBlocks rig={rig} isRecordMode={isRecordMode} />
        <ExplodeLabels labels={labels} />
        <MovementCopy rig={rig} isRecordMode={isRecordMode} isStill={prefersStill} />
        <Finale rig={rig} isRecordMode={isRecordMode} />
        {!isRecordMode && (
          <div className="landing-cue" ref={(element) => (refs.cue.current = element)}>
            <span className="landing-cue-line" />
            Scroll
          </div>
        )}
      </div>

      <div
        className="landing-spacer"
        ref={spacer}
        style={{ height: `${TOTAL_SCREENS * 100}svh` }}
        aria-hidden="true"
      />

      {isRecordMode ? (
        !isReady && <div className="landing-blank" />
      ) : (
        <Loader isReady={isReady} isStill={prefersStill} onDone={startClock} />
      )}
    </main>
  );
}

export default Landing;
