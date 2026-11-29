// S6 text (STORYBOARD.md §8, v2.7): the live price, the product line and the action. Visitors get
// the "Shop AARON" button and a link to the watch; ?record gets "Link in bio" and plain text.
// The price comes from GET /api/products and is hidden if the API fails: never a stale number.
// Opacity, rise and scale come from the rig on GSAP's ticker, never from React state.
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Link } from 'react-router-dom';
import { Header } from '../components/Header.jsx';
import { api } from '../lib/api.js';
import { useBag } from '../lib/bag.jsx';
import { formatPrice } from '../lib/format.js';
import { S6 } from './storyboard.js';

// In production a failed price load tries again at these delays (ms after the first try). The
// API may still be waking up from sleep when the page opens; S6 is ~25 s into the 30 s cut, so a
// retry usually lands in time. On the dev server one try is enough, which keeps captures stable.
const PRICE_RETRIES_MS = import.meta.env.PROD ? [15_000, 35_000] : [];

async function loadPrice() {
  const { products } = await api('/products');
  const watch = products.find((product) => product.slug === S6.slug);
  if (!watch) throw new Error(`no ${S6.slug}`);
  return formatPrice(watch.priceKobo);
}

// `rig.price` tells the capture scripts when the first try has settled, either way.
function useLivePrice(rig) {
  const [price, setPrice] = useState(null);
  useEffect(() => {
    let isCurrent = true;
    const timers = [];
    const attempt = () =>
      loadPrice().then(
        (text) => {
          if (!isCurrent) return;
          setPrice(text);
          timers.forEach(clearTimeout);
        },
        () => {},
      );
    rig.price = 'loading';
    attempt().finally(() => {
      if (isCurrent) rig.price = 'settled';
    });
    for (const delay of PRICE_RETRIES_MS) {
      timers.push(setTimeout(() => isCurrent && attempt(), delay));
    }
    return () => {
      isCurrent = false;
      timers.forEach(clearTimeout);
    };
  }, [rig]);
  return price;
}

export function Finale({ rig, isRecordMode }) {
  const price = useLivePrice(rig);
  const { items } = useBag();
  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const priceRef = useRef(null);
  const product = useRef(null);
  const action = useRef(null);
  const header = useRef(null);

  useEffect(() => {
    const { finale } = rig;
    const show = (element, { opacity, y }) => {
      if (!element) return;
      element.style.opacity = String(opacity);
      element.style.setProperty('--rise', String(y));
    };
    const update = () => {
      show(priceRef.current, finale.price);
      show(product.current, finale.product);
      if (product.current) {
        product.current.style.pointerEvents = finale.product.opacity > 0.5 ? 'auto' : 'none';
      }
      if (action.current) {
        const { opacity, scale } = finale.action;
        action.current.style.opacity = String(opacity);
        action.current.style.setProperty('--scale', String(scale));
        // Clickable only while it can be seen.
        action.current.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
      }
      if (header.current) {
        header.current.style.opacity = String(finale.header);
        header.current.style.pointerEvents = finale.header > 0.5 ? 'auto' : 'none';
        header.current.style.visibility = finale.header > 0 ? 'visible' : 'hidden';
      }
    };
    gsap.ticker.add(update);
    update();
    window.__aaron?.register({
      dom: {
        price: priceRef.current,
        product: product.current,
        [isRecordMode ? 'bio' : 'cta']: action.current,
        // The full header's content (brand, nav); opacity comes from the wrapper.
        ...(header.current && {
          headerBrand: header.current.querySelector('.header-brand'),
          headerNav: header.current.querySelector('.header-nav'),
        }),
      },
    });
    return () => gsap.ticker.remove(update);
  }, [rig, isRecordMode, price]);

  return (
    <>
      {!isRecordMode && (
        <div className="landing-header" ref={header}>
          <Header bagCount={bagCount} />
        </div>
      )}
      <div className="landing-finale">
        {price && (
          <p className="landing-finale-price" ref={priceRef}>
            {price}
          </p>
        )}
        {isRecordMode ? (
          <p className="landing-finale-product" ref={product}>
            {S6.product}
          </p>
        ) : (
          <Link className="landing-finale-product" ref={product} to={`/watches/${S6.slug}`}>
            {S6.product}
          </Link>
        )}
        {isRecordMode ? (
          <p className="landing-finale-bio" ref={action}>
            {S6.bio}
          </p>
        ) : (
          <Link className="landing-finale-cta" ref={action} to={S6.cta.to}>
            {S6.cta.text}
          </Link>
        )}
      </div>
    </>
  );
}
