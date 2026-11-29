// One watch in the catalogue: a field of its stone's colour with the watch on it, and its name,
// price and case below, on the page background.
import { Link } from 'react-router-dom';
import { formatPrice } from '../lib/format.js';
import './ProductTile.css';

const METAL_NAMES = { steel: 'Steel', gold: 'Gold' };

export function ProductTile({ product }) {
  const metal = METAL_NAMES[product.caseMetal] ?? product.caseMetal;
  return (
    <Link to={`/watches/${product.slug}`} className="tile">
      <span className="tile-ground" style={{ backgroundColor: product.groundColor }}>
        <img src={product.imageFront} alt="" width="960" height="1200" loading="lazy" />
      </span>
      <span className="tile-caption">
        <span className="tile-name display">{product.name}</span>
        <span className="tile-price">
          {product.available > 0 ? formatPrice(product.priceKobo) : 'Sold out'}
        </span>
        <span className="tile-detail">
          {metal} · {product.caseSizeMm} mm
        </span>
      </span>
    </Link>
  );
}
