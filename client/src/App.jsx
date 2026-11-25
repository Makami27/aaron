// Routes and the frame around every page.
import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { useBag } from './lib/bag.jsx';
import { Home } from './pages/Home.jsx';

const Admin = lazy(() => import('./pages/admin/Admin.jsx'));
const Bag = lazy(() => import('./pages/Bag.jsx'));
const Catalogue = lazy(() => import('./pages/Catalogue.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const Order = lazy(() => import('./pages/Order.jsx'));
const Product = lazy(() => import('./pages/Product.jsx'));

function NotFound() {
  return (
    <main className="page">
      <h1 className="page-title">This page does not exist</h1>
      <p>
        <Link to="/watches">See all watches</Link>
      </p>
    </main>
  );
}

function useScrollToTopOnNavigate(pathname) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
}

export function App() {
  const { pathname } = useLocation();
  const { items } = useBag();
  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  useScrollToTopOnNavigate(pathname);

  return (
    <>
      <Header bagCount={bagCount} />
      <Suspense fallback={<main className="page" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/watches" element={<Catalogue />} />
          <Route path="/watches/:slug" element={<Product />} />
          <Route path="/bag" element={<Bag />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:reference" element={<Order />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
    </>
  );
}
