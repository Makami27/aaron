// Shop admin: sign in, then work through orders and products.
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useApi } from '../../lib/useApi.js';
import { AdminOrders } from './AdminOrders.jsx';
import { AdminProducts } from './AdminProducts.jsx';
import './Admin.css';

function SignIn({ onSignedIn }) {
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const password = new FormData(event.target).get('password');
    try {
      await api('/admin/login', { method: 'POST', body: { password } });
      onSignedIn();
    } catch (failure) {
      setError(failure);
    }
  }

  return (
    <form className="admin-sign-in" onSubmit={handleSubmit}>
      <label className="field">
        Admin password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <div role="alert">{error && <p className="notice notice-warning">{error.message}</p>}</div>
      <button className="button">Sign in</button>
    </form>
  );
}

function Workspace({ orders, onOrdersChanged, onSignOut }) {
  const [tab, setTab] = useState('orders');
  return (
    <>
      <div className="admin-tabs">
        <button type="button" aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>
          Orders
        </button>
        <button type="button" aria-pressed={tab === 'products'} onClick={() => setTab('products')}>
          Products
        </button>
        <button type="button" onClick={onSignOut}>
          Sign out
        </button>
      </div>
      {tab === 'orders' ? (
        <AdminOrders orders={orders} onChanged={onOrdersChanged} />
      ) : (
        <AdminProducts />
      )}
    </>
  );
}

export default function Admin() {
  // Loading the orders doubles as the check that we are signed in.
  const { result, error, reload, clear } = useApi('/admin/orders');

  async function signOut() {
    await api('/admin/logout', { method: 'POST' });
    clear();
    reload();
  }

  return (
    <main className="page">
      <h1 className="page-title">Shop admin</h1>
      {result && <Workspace orders={result.orders} onOrdersChanged={reload} onSignOut={signOut} />}
      {!result && error?.code === 'SIGNED_OUT' && <SignIn onSignedIn={reload} />}
      {!result && error && error.code !== 'SIGNED_OUT' && (
        <p className="notice notice-warning">{error.message}</p>
      )}
    </main>
  );
}
