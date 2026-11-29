// The bag icon with its item count, used by every header (shop pages and landing).
import { Link } from 'react-router-dom';
import './BagLink.css';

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

export function BagLink({ count }) {
  return (
    <Link
      to="/bag"
      className="bag-link"
      aria-label={count > 0 ? `Bag, ${count} ${count === 1 ? 'item' : 'items'}` : 'Bag'}
    >
      <BagIcon />
      {count > 0 && (
        <span className="bag-link-count" aria-hidden="true">
          {count}
        </span>
      )}
    </Link>
  );
}
