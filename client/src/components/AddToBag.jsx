// The buy button on a product page.
import { Link } from 'react-router-dom';
import { MAX_QUANTITY_PER_WATCH, useBag } from '../lib/bag.jsx';

export function AddToBag({ product }) {
  const { items, setQuantity } = useBag();
  const inBag = items.find((item) => item.productId === product.id)?.quantity ?? 0;
  const limit = Math.min(MAX_QUANTITY_PER_WATCH, product.available);

  return (
    <div className="product-buy">
      <button
        type="button"
        className="button"
        disabled={inBag >= limit}
        onClick={() => setQuantity(product.id, inBag + 1)}
      >
        {product.available === 0 ? 'Sold out' : 'Add to bag'}
      </button>
      <span aria-live="polite">
        {inBag > 0 && (
          <>
            {inBag} in your bag. <Link to="/bag">Open bag</Link>
          </>
        )}
      </span>
    </div>
  );
}
