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

function NumberField({ label, ...input }) {
  return (
    <label className="field">
      {label}
      <input type="number" required {...input} />
    </label>
  );
}

function ProductFields({ product, isNew }) {
  const priceNaira = product.priceKobo && product.priceKobo / KOBO_PER_NAIRA;
  return (
    <>
      {TEXT_FIELDS.map(({ name, label }) => (
        <label key={name} className="field">
          {label}
          <input name={name} defaultValue={product[name]} required />
        </label>
      ))}
      <NumberField
        label="Price in naira"
        name="priceNaira"
        min="1"
        step="0.01"
        defaultValue={priceNaira}
      />
      {isNew && <NumberField label="Units in stock" name="stock" min="0" defaultValue="0" />}
      <label className="field">
        Case metal
        <select name="caseMetal" defaultValue={product.caseMetal}>
          <option value="steel">Steel</option>
          <option value="gold">Gold</option>
        </select>
      </label>
      <NumberField
        label="Case size in mm"
        name="caseSizeMm"
        min="28"
        max="50"
        defaultValue={product.caseSizeMm}
      />
      <label className="field admin-form-wide">
        Description
        <textarea name="description" rows="3" defaultValue={product.description} required />
      </label>
      <label className="admin-form-wide">
        <input name="isActive" type="checkbox" defaultChecked={product.isActive ?? true} /> Show in
        the shop
      </label>
    </>
  );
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
      <ProductFields product={product} isNew={isNew} />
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
