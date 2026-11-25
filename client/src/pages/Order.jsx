// The order page. Buyers land here after Paystack, but arriving proves nothing:
// the page asks the server, and the server only believes Paystack's webhook.
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useBag } from '../lib/bag.jsx';
import { formatDate, formatPrice } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import './Order.css';

const POLL_MS = 3000;
const STEPS = ['paid', 'packed', 'shipped', 'delivered'];
const STEP_NAMES = { paid: 'Paid', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' };

const HEADLINES = {
  pending: 'Waiting for Paystack',
  paid: 'Thank you. Your order is paid.',
  packed: 'Your order is packed',
  shipped: 'Your order is on its way',
  delivered: 'Your order was delivered',
  expired: 'This order ran out of time',
  refund_due: 'We owe you a refund',
};

function Pending({ order }) {
  return (
    <>
      <p>
        If you have paid, this page changes by itself when Paystack confirms the money, usually
        within a minute.
      </p>
      {order.holdExpiresAt && (
        <p>Your watch is set aside until {formatDate(order.holdExpiresAt)}.</p>
      )}
      {order.authorizationUrl && (
        <a className="button" href={order.authorizationUrl}>
          Go to payment
        </a>
      )}
    </>
  );
}

function Progress({ status }) {
  const reached = STEPS.indexOf(status);
  return (
    <ol className="order-steps">
      {STEPS.map((step, index) => (
        <li key={step} data-reached={index <= reached} aria-current={step === status && 'step'}>
          {STEP_NAMES[step]}
        </li>
      ))}
    </ol>
  );
}

function StatusDetails({ order }) {
  if (order.status === 'pending') return <Pending order={order} />;
  if (order.status === 'expired') {
    return (
      <p>
        The watch went back on the shelf and you were not charged. If you did pay, keep this page
        open: it updates when Paystack confirms. <Link to="/bag">Back to your bag</Link>
      </p>
    );
  }
  if (order.status === 'refund_due') {
    return (
      <p>
        Your payment arrived, but we could not keep the watch for you. We will return the full
        amount to the account you paid from.
      </p>
    );
  }
  return <Progress status={order.status} />;
}

function OrderLines({ order }) {
  return (
    <ul className="order-lines">
      {order.items.map((item) => (
        <li key={item.productId}>
          <span>
            {item.productName}
            {item.quantity > 1 && `, ${item.quantity}`}
          </span>
          <span>{formatPrice(item.unitPriceKobo * item.quantity)}</span>
        </li>
      ))}
      <li>
        <strong>Total</strong>
        <strong>{formatPrice(order.totalKobo)}</strong>
      </li>
    </ul>
  );
}

export default function Order() {
  const { reference } = useParams();
  const { emptyAfterPayment } = useBag();
  const { result, error, reload } = useApi(`/orders/${reference}`);
  const status = result?.order.status;

  useEffect(() => {
    // A late payment can still rescue an expired order, so keep asking for those too.
    if (status !== 'pending' && status !== 'expired') return;
    const timer = setInterval(reload, POLL_MS);
    return () => clearInterval(timer);
  }, [status, reload]);

  useEffect(() => {
    if (STEPS.includes(status)) emptyAfterPayment(reference);
    // emptyAfterPayment is a new function on every render, but only the status matters here.
  }, [status, reference]);

  if (error && !result) return <main className="page">{error.message}</main>;
  if (!result) return <main className="page muted">Loading your order…</main>;
  const { order } = result;
  return (
    <main className="page order">
      <h1 className="page-title" aria-live="polite">
        {HEADLINES[order.status]}
      </h1>
      <div className="order-status">
        <StatusDetails order={order} />
      </div>
      <OrderLines order={order} />
      <p className="muted">
        Ordered {formatDate(order.createdAt)}, to {order.city}. Keep this page’s address: it is how
        you follow your order. Order {order.reference}
      </p>
    </main>
  );
}
