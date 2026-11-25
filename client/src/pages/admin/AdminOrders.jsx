// Order list. Paid orders move forward one step at a time; the server enforces the order of steps.
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { formatDate, formatPrice } from '../../lib/format.js';

const NEXT_STEP = { paid: 'packed', packed: 'shipped', shipped: 'delivered' };
const STATUS_NAMES = {
  pending: 'Waiting for payment',
  paid: 'Paid',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  expired: 'Expired',
  refund_due: 'Refund due',
};

function OrderRow({ order, onAdvance }) {
  const nextStep = NEXT_STEP[order.status];
  return (
    <tr>
      <td>
        {formatDate(order.createdAt)}
        <br />
        <small className="muted">{order.reference}</small>
      </td>
      <td>
        {order.customerName}
        <br />
        <small className="muted">
          {order.phone}
          <br />
          {order.address}, {order.city}, {order.state}
        </small>
      </td>
      <td>
        {order.items.map((item) => (
          <div key={item.productName}>
            {item.productName}, {item.quantity}
          </div>
        ))}
      </td>
      <td className="admin-number">{formatPrice(order.totalKobo)}</td>
      <td>
        <span className={`admin-status admin-status-${order.status}`}>
          {STATUS_NAMES[order.status]}
        </span>
        {order.statusNote && <small className="admin-note">{order.statusNote}</small>}
      </td>
      <td>
        {nextStep && (
          <button type="button" className="admin-button" onClick={() => onAdvance(order, nextStep)}>
            Mark {nextStep}
          </button>
        )}
      </td>
    </tr>
  );
}

export function AdminOrders({ orders, onChanged }) {
  const [error, setError] = useState(null);

  async function advance(order, nextStep) {
    setError(null);
    try {
      await api(`/admin/orders/${order.id}/advance`, { method: 'POST', body: { to: nextStep } });
    } catch (failure) {
      setError(failure);
    }
    onChanged();
  }

  if (orders.length === 0) return <p>No orders yet. They appear here when a buyer checks out.</p>;
  return (
    <div className="admin-scroll">
      <div role="alert">{error && <p className="notice notice-warning">{error.message}</p>}</div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Deliver to</th>
            <th>Watches</th>
            <th>Total</th>
            <th>Status</th>
            <th>
              <span className="visually-hidden">Next step</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} onAdvance={advance} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
