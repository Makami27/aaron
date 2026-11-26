// Starts the React app.
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App.jsx';
import { BagProvider } from './lib/bag.jsx';
import './styles/base.css';

// window.__aaron (setProgress, dump, autoplay) for scripts/capture.mjs. Dev server only.
if (import.meta.env.DEV) {
  const { installAaron } = await import('./dev/aaron.js');
  installAaron();
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <BagProvider>
      <App />
    </BagProvider>
  </BrowserRouter>,
);
