// The first screen. The headline sits at 9 and 3 o'clock, with the watch between.
import { Link } from 'react-router-dom';
import WatchCanvas from './WatchCanvas.jsx';
import './Hero.css';

export function Hero() {
  return (
    <section className="hero">
      <h1 className="hero-title">
        <span>Twelve stones,</span> <span>twelve watches.</span>
      </h1>
      <div className="hero-watch">
        <WatchCanvas isOnScreen onReady={() => performance.mark('hero-3d-ready')} />
      </div>
      <p className="hero-text">
        Every AARON dial is cut from one piece of natural stone, so the watch on your wrist has no
        twin.
      </p>
      <div className="hero-action">
        <Link to="/watches" className="button button-light">
          See the twelve
        </Link>
      </div>
    </section>
  );
}
