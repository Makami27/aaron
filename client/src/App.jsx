// Routes and the frame around every page.
import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { useBag } from './lib/bag.jsx';
import { readCaptureModes } from './lib/captureModes.js';

const Admin = lazy(() => import('./pages/admin/Admin.jsx'));
// The landing page carries three.js, so it loads on its own too.
const Landing = lazy(() => import('./landing/Landing.jsx'));
const Bag = lazy(() => import('./pages/Bag.jsx'));
const Catalogue = lazy(() => import('./pages/Catalogue.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const Order = lazy(() => import('./pages/Order.jsx'));
const Product = lazy(() => import('./pages/Product.jsx'));

// While the landing chunk downloads: the same frame as the boot screen in index.html.
function LandingBoot({ isRecording }) {
  return (
    <div className="boot">
      {!isRecording && (
        <>
          <span className="boot-wordmark">AARON</span>
          <span className="boot-counter">0</span>
        </>
      )}
    </div>
  );
}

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
  const { pathname, search } = useLocation();
  const isLanding = pathname === '/';
  const isRecording = isLanding && readCaptureModes(search).isRecordMode;
  const { items } = useBag();
  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  useScrollToTopOnNavigate(pathname);

  return (
    <>
      {/* The landing page has its own minimal header (STORYBOARD.md §3). */}
      {!isLanding && <Header bagCount={bagCount} />}
      <Suspense
        fallback={isLanding ? <LandingBoot isRecording={isRecording} /> : <main className="page" />}
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/watches" element={<Catalogue />} />
          <Route path="/watches/:slug" element={<Product />} />
          <Route path="/bag" element={<Bag />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:reference" element={<Order />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isRecording && <Footer />}
    </>
  );
}
