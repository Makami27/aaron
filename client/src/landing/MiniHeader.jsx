// The minimal transparent header visitors see on the landing page (§3), below TikTok's top 8%.
// It steps aside during the S5 title, and in S6 the full header replaces it (§8).
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Link } from 'react-router-dom';
import { BagLink } from '../components/BagLink.jsx';
import { useBag } from '../lib/bag.jsx';

export function MiniHeader({ rig }) {
  const { items } = useBag();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const header = useRef(null);

  useEffect(() => {
    const update = () => {
      const shown = (1 - rig.finale.header) * (1 - rig.miniHeader.hidden);
      header.current.style.opacity = String(shown);
      header.current.style.visibility = shown > 0 ? 'visible' : 'hidden';
    };
    gsap.ticker.add(update);
    update();
    // Its content, not the full-width band: text may sit in the band's empty middle.
    window.__aaron?.register({
      dom: {
        miniHeaderBrand: header.current.querySelector('.mini-header-brand'),
        miniHeaderNav: header.current.querySelector('.mini-header-nav'),
      },
    });
    return () => gsap.ticker.remove(update);
  }, [rig]);

  return (
    <header className="mini-header" ref={header}>
      <Link to="/" className="mini-header-brand">
        AARON
      </Link>
      <nav className="mini-header-nav">
        <Link to="/watches">Watches</Link>
        <BagLink count={count} />
      </nav>
    </header>
  );
}
