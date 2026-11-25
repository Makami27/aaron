// One watch in the catalogue: a field of its stone's colour with the watch on it.
import { Link } from 'react-router-dom';
import { formatPrice, groundStyle } from '../lib/format.js';
import './ProductTile.css';

export function ProductTile({ product }) {
  return (
    <Link to={`/watches/${product.slug}`} className="tile" style={groundStyle(product.groundColor)}>
      <img src={product.imageFront} alt="" width="960" height="1200" loading="lazy" />
      <span className="tile-name">{product.name}</span>
      <span>{product.available > 0 ? formatPrice(product.priceKobo) : 'Sold out'}</span>
    </Link>
  );
}
