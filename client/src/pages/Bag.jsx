// The shopping bag.
import { Link } from 'react-router-dom';
import { MAX_QUANTITY_PER_WATCH, bagLines, bagTotal, useBag } from '../lib/bag.jsx';
import { formatPrice, groundStyle } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import './Bag.css';

function QuantityControl({ line, onChange }) {
  const limit = Math.min(MAX_QUANTITY_PER_WATCH, line.product.available);
  return (
    <div className="bag-quantity">
      <button
        type="button"
        aria-label={`One ${line.product.name} fewer`}
        onClick={() => onChange(line.productId, line.quantity - 1)}
      >
        −
      </button>
      <span>{line.quantity}</span>
      <button
        type="button"
        aria-label={`One more ${line.product.name}`}
        disabled={line.quantity >= limit}
        onClick={() => onChange(line.productId, line.quantity + 1)}
      >
        +
      </button>
    </div>
  );
}

function BagLine({ line, onChange }) {
  const { product, quantity } = line;
  return (
    <li className="bag-line">
      <Link to={`/watches/${product.slug}`} style={groundStyle(product.groundColor)}>
        <img src={product.imageFront} alt="" width="960" height="1200" />
      </Link>
      <div>
        <Link to={`/watches/${product.slug}`} className="bag-name">
          {product.name}
        </Link>
        <p className="muted">
          {product.caseMetal === 'gold' ? 'Gold' : 'Steel'}, {product.caseSizeMm} mm
        </p>
        {product.available < quantity && (
          <p className="bag-warning">
            {product.available === 0
              ? 'None free right now. Someone may be paying for the last one.'
              : `Only ${product.available} free right now.`}
          </p>
        )}
        <button type="button" className="text-button" onClick={() => onChange(product.id, 0)}>
          Remove
        </button>
      </div>
      <QuantityControl line={line} onChange={onChange} />
      <p className="bag-price">{formatPrice(product.priceKobo * quantity)}</p>
    </li>
  );
}

export default function Bag() {
  const { items, reference, setQuantity } = useBag();
  const { result, error } = useApi('/products');

  if (error) return <main className="page notice-warning">{error.message}</main>;
  if (!result) return <main className="page muted">Loading your bag…</main>;

  const lines = bagLines(items, result.products);
  if (lines.length === 0) {
    return (
      <main className="page">
        <h1 className="page-title">Your bag is empty</h1>
        <p className="bag-empty">
          <Link to="/watches" className="button">
            See the twelve
          </Link>
        </p>
      </main>
    );
  }
  return (
    <main className="page">
      <h1 className="page-title">Bag</h1>
      {reference && (
        <p className="bag-waiting">
          You started paying for this bag. <Link to={`/order/${reference}`}>Open that order</Link>
        </p>
      )}
      <ul className="bag-lines">
        {lines.map((line) => (
          <BagLine key={line.productId} line={line} onChange={setQuantity} />
        ))}
      </ul>
      <div className="bag-total">
        <p>
          Total <strong>{formatPrice(bagTotal(lines))}</strong>
        </p>
        <Link to="/checkout" className="button">
          Go to checkout
        </Link>
      </div>
    </main>
  );
}
