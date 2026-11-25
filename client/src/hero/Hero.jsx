// The first screen. The headline sits at 9 and 3 o'clock, with the watch between.
// The poster is always there. The 3D watch fades in over it when it is ready.
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hero3d } from './Hero3d.jsx';
import './Hero.css';

// Must match --watch-box in Hero.css and the preload in index.html.
const POSTER_SIZES = '(max-width: 52rem) min(62svh, 112vw), min(92svh, 56vw)';

function Poster({ isHidden, onLoad }) {
  return (
    <picture>
      <source
        type="image/avif"
        srcSet="/images/hero-poster-640.avif 640w, /images/hero-poster-1200.avif 1200w"
        sizes={POSTER_SIZES}
      />
      <img
        className={isHidden ? 'hero-poster hero-poster-hidden' : 'hero-poster'}
        srcSet="/images/hero-poster-640.webp 640w, /images/hero-poster-1200.webp 1200w"
        sizes={POSTER_SIZES}
        src="/images/hero-poster-640.webp"
        alt="AARON watch with a lapis lazuli dial, steel case and navy strap"
        width="1200"
        height="1200"
        fetchPriority="high"
        onLoad={(event) => onLoad(event.currentTarget.currentSrc)}
      />
    </picture>
  );
}

export function Hero() {
  const boxRef = useRef(null);
  const [posterUrl, setPosterUrl] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // The marks are read by tools/measure-hero.mjs.
  function handlePosterLoad(url) {
    performance.mark('hero-poster-ready');
    setPosterUrl(url);
  }

  function handle3dReady() {
    performance.mark('hero-3d-ready');
    setIsReady(true);
  }

  return (
    <section className="hero">
      <h1 className="hero-title">
        <span>Twelve stones,</span> <span>twelve watches.</span>
      </h1>
      <div className="hero-watch" ref={boxRef}>
        <Poster isHidden={isReady} onLoad={handlePosterLoad} />
        <Hero3d
          boxRef={boxRef}
          posterUrl={posterUrl}
          isPaused={isPaused}
          isReady={isReady}
          onReady={handle3dReady}
        />
      </div>
      <p className="hero-text">
        Every AARON dial is cut from one piece of natural stone, so the watch on your wrist has no
        twin.
      </p>
      <div className="hero-action">
        {isReady && (
          <button type="button" className="text-button" onClick={() => setIsPaused(!isPaused)}>
            {isPaused ? 'Turn the watch' : 'Stop turning'}
          </button>
        )}
        <Link to="/watches" className="button button-light">
          See the twelve
        </Link>
      </div>
    </section>
  );
}
