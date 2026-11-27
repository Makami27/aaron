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

// Loads the price once. `rig.price` tells the capture scripts when it has settled either way.
function useLivePrice(rig) {
  const [price, setPrice] = useState(null);
  useEffect(() => {
    let isCurrent = true;
    rig.price = 'loading';
    api('/products')
      .then(({ products }) => {
        const watch = products.find((product) => product.slug === S6.slug);
        if (!watch) throw new Error(`no ${S6.slug}`);
        return formatPrice(watch.priceKobo);
      })
      .then(
        (text) => isCurrent && setPrice(text),
        () => {},
      )
      .finally(() => {
        if (isCurrent) rig.price = 'settled';
      });
    return () => {
      isCurrent = false;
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
