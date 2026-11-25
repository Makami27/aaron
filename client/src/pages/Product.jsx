// One watch. The whole page takes the colour of its stone.
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AddToBag } from '../components/AddToBag.jsx';
import { formatPrice, groundStyle, isDarkColor } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import './Product.css';

const LOW_STOCK = 3;

function stockText(available) {
  if (available === 0) return 'Sold out';
  if (available === 1) return 'Only one left';
  if (available <= LOW_STOCK) return `Only ${available} left`;
  return 'In stock';
}

function Gallery({ product }) {
  const [view, setView] = useState('front');
  const images = { front: product.imageFront, side: product.imageSide };
  return (
    <div className="product-gallery">
      <img
        className="product-photo"
        src={images[view]}
        alt={`AARON ${product.name}, ${view} view`}
        width="960"
        height="1200"
      />
      <div className="product-views">
        {Object.entries(images).map(([name, source]) => (
          <button
            key={name}
            type="button"
            aria-label={`Show ${name} view`}
            aria-pressed={view === name}
            onClick={() => setView(name)}
          >
            <img src={source} alt="" width="960" height="1200" />
          </button>
        ))}
      </div>
    </div>
  );
}

function Specifications({ product }) {
  const rows = [
    ['Dial', `${product.name}, cut to 0.4 mm`],
    [
      'Case',
      `${product.caseMetal === 'gold' ? 'Gold-plated steel' : 'Stainless steel'}, ${product.caseSizeMm} mm`,
    ],
    ['Strap', product.strap],
    ['Crystal', 'Domed sapphire'],
    ['Movement', 'Automatic, 42 hours of reserve'],
    ['Water', 'Safe to 50 metres'],
  ];
  return (
    <dl className="product-specs">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Product() {
  const { slug } = useParams();
  const { result, error } = useApi(`/products/${slug}`);

  if (error) return <main className="page">{error.message}</main>;
  if (!result) return <main className="page muted">Loading…</main>;

  const { product } = result;
  const tone = isDarkColor(product.groundColor) ? 'on-dark' : '';
  return (
    <main className={`product ${tone}`} style={groundStyle(product.groundColor)}>
      <Gallery key={product.slug} product={product} />
      <div className="product-text">
        <h1 className="product-name">{product.name}</h1>
        <p className="product-description">{product.description}</p>
        <p className="product-price">{formatPrice(product.priceKobo)}</p>
        <p>{stockText(product.available)}</p>
        <AddToBag product={product} />
        <Specifications product={product} />
      </div>
    </main>
  );
}
