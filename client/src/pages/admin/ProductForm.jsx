// Form to add a new watch or edit one. Stock is set once here for new watches, then changed by + and -.
import { useState } from 'react';
import { api } from '../../lib/api.js';

const KOBO_PER_NAIRA = 100;

const TEXT_FIELDS = [
  { name: 'name', label: 'Name' },
  { name: 'slug', label: 'Address (small letters and dashes)' },
  { name: 'strap', label: 'Strap' },
  { name: 'groundColor', label: 'Page colour, like #1d2f6f' },
  { name: 'imageFront', label: 'Front photo, path or https address' },
  { name: 'imageSide', label: 'Side photo, path or https address' },
  { name: 'imageStone', label: 'Stone photo, path or https address' },
];

function readForm(form, isNew) {
  const values = Object.fromEntries(new FormData(form));
  const { priceNaira, stock, ...text } = values;
  return {
    ...text,
    priceKobo: Math.round(Number(priceNaira) * KOBO_PER_NAIRA),
    caseSizeMm: Number(values.caseSizeMm),
    isActive: values.isActive === 'on',
    ...(isNew && { stock: Number(stock) }),
  };
}

export function ProductForm({ product, onSaved, onCancel }) {
  const isNew = !product.id;
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const path = isNew ? '/admin/products' : `/admin/products/${product.id}`;
    try {
      await api(path, { method: isNew ? 'POST' : 'PUT', body: readForm(event.target, isNew) });
      onSaved();
    } catch (failure) {
      setError(failure);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <h2>{isNew ? 'Add a watch' : `Edit ${product.name}`}</h2>
      {TEXT_FIELDS.map(({ name, label }) => (
        <label key={name} className="field">
          {label}
          <input name={name} defaultValue={product[name]} required />
        </label>
      ))}
      <label className="field">
        Price in naira
        <input
          name="priceNaira"
          type="number"
          min="1"
          step="0.01"
          defaultValue={product.priceKobo && product.priceKobo / KOBO_PER_NAIRA}
          required
        />
      </label>
      {isNew && (
        <label className="field">
          Units in stock
          <input name="stock" type="number" min="0" defaultValue="0" required />
        </label>
      )}
      <label className="field">
        Case metal
        <select name="caseMetal" defaultValue={product.caseMetal}>
          <option value="steel">Steel</option>
          <option value="gold">Gold</option>
        </select>
      </label>
      <label className="field">
        Case size in mm
        <input
          name="caseSizeMm"
          type="number"
          min="28"
          max="50"
          defaultValue={product.caseSizeMm}
          required
        />
      </label>
      <label className="field admin-form-wide">
        Description
        <textarea name="description" rows="3" defaultValue={product.description} required />
      </label>
      <label className="admin-form-wide">
        <input name="isActive" type="checkbox" defaultChecked={product.isActive ?? true} /> Show in
        the shop
      </label>
      <div role="alert" className="admin-form-wide">
        {error && <p className="notice notice-warning">{error.message}</p>}
      </div>
      <div className="admin-form-wide admin-form-actions">
        <button className="button">{isNew ? 'Add watch' : 'Save changes'}</button>
        <button type="button" className="text-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
