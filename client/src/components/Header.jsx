// Top bar: brand, "Watches" and the bag icon with its count (the same on every page).
import { Link } from 'react-router-dom';
import { BagLink } from './BagLink.jsx';
import './Header.css';

export function Header({ bagCount }) {
  return (
    <header className="header">
      <Link to="/" className="header-brand display">
        AARON
      </Link>
      <nav className="header-nav">
        <Link to="/watches">Watches</Link>
        <BagLink count={bagCount} />
      </nav>
    </header>
  );
}
