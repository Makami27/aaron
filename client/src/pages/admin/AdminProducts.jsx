// Product list with stock changes, and a form to add or edit a watch.
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { formatPrice } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { ProductForm } from './ProductForm.jsx';

function StockForm({ product, onSave }) {
  function handleSubmit(event) {
    event.preventDefault();
    const change = Number(new FormData(event.target).get('change'));
    event.target.reset();
    onSave(product.id, change);
  }
  return (
    <form className="admin-stock" onSubmit={handleSubmit}>
      <input
        name="change"
        type="number"
        step="1"
        required
        placeholder="+1 or -1"
        aria-label={`Change stock of ${product.name} by`}
      />
      <button className="admin-button">Change stock</button>
    </form>
  );
}

function ProductRow({ product, onEdit, onStockChange }) {
  const held = product.stock - product.available;
  return (
    <tr>
      <td>
        <span className="admin-swatch" style={{ background: product.groundColor }} />
        {product.name}
        {!product.isActive && <small className="muted"> (hidden)</small>}
      </td>
      <td className="admin-number">{formatPrice(product.priceKobo)}</td>
      <td>
        {product.stock}
        {held > 0 && <small className="muted"> ({held} held at checkout)</small>}
      </td>
      <td>
        <StockForm product={product} onSave={onStockChange} />
      </td>
      <td>
        <button type="button" className="admin-button" onClick={() => onEdit(product)}>
          Edit
        </button>
      </td>
    </tr>
  );
}

function ProductTable({ products, onEdit, onStockChange }) {
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>Watch</th>
          <th>Price</th>
          <th>Stock</th>
          <th>Add or remove units</th>
          <th>
            <span className="visually-hidden">Edit</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
            onEdit={onEdit}
            onStockChange={onStockChange}
          />
        ))}
      </tbody>
    </table>
  );
}

export function AdminProducts() {
  const { result, error: loadError, reload } = useApi('/admin/products');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  async function changeStock(productId, change) {
    setError(null);
    try {
      await api(`/admin/products/${productId}/stock`, { method: 'POST', body: { change } });
      await reload();
    } catch (failure) {
      setError(failure);
    }
  }

  async function handleSaved() {
    setEditing(null);
    await reload();
  }

  if (loadError && !result) return <p className="notice notice-warning">{loadError.message}</p>;
  if (!result) return <p className="muted">Loading products…</p>;
  if (editing) {
    return (
      <ProductForm product={editing} onSaved={handleSaved} onCancel={() => setEditing(null)} />
    );
  }
  return (
    <div className="admin-scroll">
      <button type="button" className="button" onClick={() => setEditing({})}>
        Add a watch
      </button>
      <div role="alert">{error && <p className="notice notice-warning">{error.message}</p>}</div>
      <ProductTable products={result.products} onEdit={setEditing} onStockChange={changeStock} />
    </div>
  );
}
