// Branded loader (§10): chalk screen, wordmark, a counter that follows real loading but never
// runs 0 → 100 faster than 1.2 s, and never stays longer than 3 s.
import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';

const MIN_SECONDS = 1.2;
const MAX_SECONDS = 3.0;
const EXIT_SECONDS = 0.5;
// Until the canvas reports ready (shaders compiled, a frame drawn), downloads fill 90%.
const DOWNLOAD_SHARE = 0.9;

export function Loader({ isReady, isStill, onDone }) {
  const counter = useRef(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isGone, setIsGone] = useState(false);
  const { progress: downloaded } = useProgress();
  const live = useRef({ isReady, downloaded });
  live.current = { isReady, downloaded };

  useEffect(() => {
    const startedAt = performance.now();
    let frame;
    const tick = () => {
      const seconds = (performance.now() - startedAt) / 1000;
      const byTime = isStill ? 1 : Math.min(1, seconds / MIN_SECONDS);
      const byLoad = live.current.isReady ? 1 : (live.current.downloaded / 100) * DOWNLOAD_SHARE;
      const shown = Math.min(byTime, byLoad);
      if (counter.current) counter.current.textContent = String(Math.round(shown * 100));
      if ((shown >= 1 && live.current.isReady) || seconds >= MAX_SECONDS) {
        setIsLeaving(true);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isStill]);

  useEffect(() => {
    if (!isLeaving) return;
    const timer = setTimeout(() => {
      setIsGone(true);
      onDone();
    }, EXIT_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [isLeaving, onDone]);

  if (isGone) return null;
  return (
    <div className={isLeaving ? 'loader loader-leaving' : 'loader'} role="status">
      <span className="loader-wordmark">AARON</span>
      <span className="loader-counter" ref={counter} aria-hidden="true">
        0
      </span>
      <span className="visually-hidden">Loading</span>
    </div>
  );
}
