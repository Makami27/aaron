// Top bar: brand, catalogue link and bag.
import { Link } from 'react-router-dom';
import './Header.css';

export function Header({ bagCount }) {
  return (
    <header className="header">
      <Link to="/" className="header-brand display">
        AARON
      </Link>
      <nav className="header-nav">
        <Link to="/watches">Watches</Link>
        <Link to="/bag">Bag{bagCount > 0 && ` (${bagCount})`}</Link>
      </nav>
    </header>
  );
}
