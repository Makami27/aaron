// Landing page.
import { Link } from 'react-router-dom';
import { Hero } from '../hero/Hero.jsx';
import { useApi } from '../lib/useApi.js';
import './Home.css';

function StoneTray({ products }) {
  return (
    <ul className="tray">
      {products.map((product) => (
        <li key={product.id}>
          <Link to={`/watches/${product.slug}`} className="tray-stone">
            <img src={product.imageStone} alt="" width="400" height="400" loading="lazy" />
            <span>{product.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Home() {
  const { result } = useApi('/products');
  return (
    <main className="on-dark">
      <Hero />

      <section className="home-stones">
        <div className="home-stones-text">
          <h2>Choose the stone first</h2>
          <p>
            The watch around it stays simple: a round case in steel or gold, one set of hands, one
            movement. What changes is the stone, and no two slabs of it match.
          </p>
        </div>
        {result && <StoneTray products={result.products} />}
      </section>

      <section className="home-making">
        <div className="home-making-text">
          <h2>0.4 millimetres of rock</h2>
          <p>
            A slab is sawn, ground and polished until it is thinner than a fingernail. Most crack on
            the way. The ones that survive are set under domed sapphire, where the pattern can be
            seen but not scratched.
          </p>
        </div>
        <img
          src="/images/detail-lapis.webp"
          alt="Close view of the lapis dial, the polished case and the crown"
          width="1800"
          height="1000"
          loading="lazy"
        />
      </section>

      <section className="home-hold">
        <h2>The last one stays yours while you pay</h2>
        <p>
          When you go to pay, we set your watch aside for 15 minutes. Nobody else can buy it in that
          time. If you change your mind, it goes back on the shelf by itself.
        </p>
      </section>
    </main>
  );
}
