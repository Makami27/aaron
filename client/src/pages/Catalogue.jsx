// All watches, with filters kept in the URL so a filtered view can be shared.
import { useSearchParams } from 'react-router-dom';
import { ProductTile } from '../components/ProductTile.jsx';
import { useApi } from '../lib/useApi.js';
import './Catalogue.css';

const METALS = [
  ['', 'Any'],
  ['steel', 'Steel'],
  ['gold', 'Gold'],
];
const SIZES = [
  ['', 'Any'],
  ['36', '36 mm'],
  ['40', '40 mm'],
];

function RadioGroup({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="filter">
      <legend>{legend}</legend>
      {options.map(([optionValue, label]) => (
        <label key={optionValue} className="filter-choice">
          <input
            type="radio"
            name={name}
            className="visually-hidden"
            checked={value === optionValue}
            onChange={() => onChange(name, optionValue)}
          />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Filters({ params, onChange }) {
  return (
    <form className="filters" aria-label="Filter watches">
      <RadioGroup
        legend="Case"
        name="metal"
        options={METALS}
        value={params.get('metal') ?? ''}
        onChange={onChange}
      />
      <RadioGroup
        legend="Size"
        name="size"
        options={SIZES}
        value={params.get('size') ?? ''}
        onChange={onChange}
      />
      <label className="filter filter-check">
        <input
          type="checkbox"
          checked={params.get('inStock') === 'true'}
          onChange={(event) => onChange('inStock', event.target.checked ? 'true' : '')}
        />
        In stock only
      </label>
      <label className="filter filter-sort">
        Sort by
        <select
          value={params.get('sort') ?? ''}
          onChange={(event) => onChange('sort', event.target.value)}
        >
          <option value="">Collection order</option>
          <option value="price-low">Price, low to high</option>
          <option value="price-high">Price, high to low</option>
        </select>
      </label>
    </form>
  );
}

function ProductGrid({ result, error, onClear }) {
  if (error) return <p className="notice notice-warning catalogue-message">{error.message}</p>;
  if (!result) return <p className="muted catalogue-message">Loading watches…</p>;
  if (result.products.length === 0) {
    return (
      <p className="catalogue-message">
        No watch matches these filters.{' '}
        <button type="button" className="text-button" onClick={onClear}>
          Clear filters
        </button>
      </p>
    );
  }
  return (
    <div className="catalogue-grid">
      {result.products.map((product) => (
        <ProductTile key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function Catalogue() {
  const [params, setParams] = useSearchParams();
  const { result, error } = useApi(`/products?${params}`);

  function changeFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  return (
    <main className="catalogue">
      <h1 className="page-title">Watches</h1>
      <Filters params={params} onChange={changeFilter} />
      <ProductGrid result={result} error={error} onClear={() => setParams({})} />
    </main>
  );
}
