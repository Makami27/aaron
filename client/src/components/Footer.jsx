// Page footer: one quiet line about what this shop is. The admin page stays at /admin, unlinked.
import './Footer.css';

export function Footer() {
  return (
    <footer className="footer">
      <p>
        AARON is a concept brand, designed and built by{' '}
        <a href="https://kamsi-navy.vercel.app" target="_blank" rel="noopener noreferrer">
          Makami
        </a>
        . Payments run in test mode.
      </p>
    </footer>
  );
}
