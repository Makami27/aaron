// Routes and the frame around every page.
import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { Home } from './pages/Home.jsx';

const Catalogue = lazy(() => import('./pages/Catalogue.jsx'));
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
  useScrollToTopOnNavigate(pathname);

  return (
    <>
      <Header bagCount={0} />
      <Suspense fallback={<main className="page" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/watches" element={<Catalogue />} />
          <Route path="/watches/:slug" element={<Product />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
    </>
  );
}
