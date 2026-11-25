// Adds the live 3D watch over the poster, if the visitor's device and connection can take it.
// Any failure (slow download, missing WebGL, broken model) leaves the poster in place.
import { Component, lazy, Suspense, useEffect, useState } from 'react';
import { shouldLoad3d, whenPageIsIdle } from './shouldLoad3d.js';

const WatchCanvas = lazy(() => import('./WatchCanvas.jsx'));
const GIVE_UP_AFTER_MS = 12_000;

// React only lets class components catch errors from their children.
class KeepPosterOnError extends Component {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}

function useIsOnScreen(elementRef) {
  const [isOnScreen, setIsOnScreen] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsOnScreen(entry.isIntersecting));
    observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, [elementRef]);
  return isOnScreen;
}

export function Hero3d({ boxRef, posterUrl, isPaused, isReady, onReady }) {
  const [isAllowed, setIsAllowed] = useState(false);
  const isOnScreen = useIsOnScreen(boxRef);

  useEffect(() => {
    if (posterUrl) whenPageIsIdle(() => setIsAllowed(shouldLoad3d(posterUrl)));
  }, [posterUrl]);

  useEffect(() => {
    if (!isAllowed || isReady) return;
    const timer = setTimeout(() => setIsAllowed(false), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, [isAllowed, isReady]);

  if (!isAllowed) return null;
  return (
    <div className={isReady ? 'hero-3d hero-3d-ready' : 'hero-3d'}>
      <KeepPosterOnError>
        <Suspense fallback={null}>
          <WatchCanvas isPaused={isPaused} isOnScreen={isOnScreen} onReady={onReady} />
        </Suspense>
      </KeepPosterOnError>
    </div>
  );
}
