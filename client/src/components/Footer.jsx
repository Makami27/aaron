// Page footer.
import { Link } from 'react-router-dom';
import './Footer.css';

export function Footer() {
  return (
    <footer className="footer">
      <p>
        AARON is a fictional brand. This shop is a portfolio project, and payments run in Paystack
        test mode, so no real money moves.
      </p>
      <Link to="/admin">Shop admin</Link>
    </footer>
  );
}
