// Delivery details, then off to Paystack's page to pay.
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { bagLines, bagTotal, useBag } from '../lib/bag.jsx';
import { formatPrice } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import './Checkout.css';

const FIELDS = [
  { name: 'name', label: 'Full name', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' },
  { name: 'address', label: 'Street address', autoComplete: 'street-address' },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'state', label: 'State', autoComplete: 'address-level1' },
];

function Summary({ lines }) {
  return (
    <section className="checkout-summary" aria-label="Order summary">
      <ul>
        {lines.map(({ product, quantity }) => (
          <li key={product.id}>
            <span>
              {product.name}
              {quantity > 1 && `, ${quantity}`}
            </span>
            <span>{formatPrice(product.priceKobo * quantity)}</span>
          </li>
        ))}
        <li className="checkout-total">
          <span>Total, delivery included</span>
          <span>{formatPrice(bagTotal(lines))}</span>
        </li>
      </ul>
      <p className="muted">
        Your watch is set aside for 15 minutes from the moment you go to pay. The order is confirmed
        when Paystack tells us the money arrived.
      </p>
    </section>
  );
}

function CheckoutForm({ lines }) {
  const { checkoutKey, rememberOrder } = useBag();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    try {
      const order = await api('/checkout', {
        method: 'POST',
        body: {
          checkoutKey,
          customer: Object.fromEntries(new FormData(event.target)),
          items: lines.map(({ productId, quantity }) => ({ productId, quantity })),
        },
      });
      rememberOrder(order.reference);
      window.location.assign(order.authorizationUrl);
    } catch (failure) {
      setError(failure);
      setIsSending(false);
    }
  }

  return (
    <form className="checkout-form" onSubmit={handleSubmit}>
      {FIELDS.map(({ name, label, type = 'text', autoComplete }) => (
        <label key={name} className="field">
          {label}
          <input name={name} type={type} autoComplete={autoComplete} required maxLength="200" />
        </label>
      ))}
      <div role="alert">{error && <p className="notice notice-warning">{error.message}</p>}</div>
      <button className="button" disabled={isSending}>
        {isSending ? 'Opening Paystack…' : `Pay ${formatPrice(bagTotal(lines))} with Paystack`}
      </button>
      <p className="checkout-test-note">Test mode: no real payment is taken.</p>
    </form>
  );
}

export default function Checkout() {
  const { items } = useBag();
  const { result, error } = useApi('/products');

  if (items.length === 0) return <Navigate to="/bag" replace />;
  if (error) return <main className="page notice-warning">{error.message}</main>;
  if (!result) return <main className="page muted">Loading…</main>;

  const lines = bagLines(items, result.products);
  return (
    <main className="page">
      <h1 className="page-title">Checkout</h1>
      <div className="checkout">
        <CheckoutForm lines={lines} />
        <Summary lines={lines} />
      </div>
    </main>
  );
}
