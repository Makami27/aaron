// The minimal transparent header visitors see on the landing page (§3), below TikTok's top 8%.
// In S6 the full header replaces it (§8): it fades out as that one fades in.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Link } from 'react-router-dom';
import { useBag } from '../lib/bag.jsx';

function BagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M4 6.5h12l-1 11H5l-1-11Zm3 0V5a3 3 0 0 1 6 0v1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}

export function MiniHeader({ rig }) {
  const { items } = useBag();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const header = useRef(null);

  useEffect(() => {
    const update = () => {
      const shown = 1 - rig.finale.header;
      header.current.style.opacity = String(shown);
      header.current.style.visibility = shown > 0 ? 'visible' : 'hidden';
    };
    gsap.ticker.add(update);
    update();
    return () => gsap.ticker.remove(update);
  }, [rig]);

  return (
    <header className="mini-header" ref={header}>
      <Link to="/" className="mini-header-brand">
        AARON
      </Link>
      <nav className="mini-header-nav">
        <Link to="/watches">Shop</Link>
        <Link to="/bag" aria-label={count > 0 ? `Bag, ${count} items` : 'Bag'}>
          <BagIcon />
          {count > 0 && <span className="mini-header-count">{count}</span>}
        </Link>
      </nav>
    </header>
  );
}
