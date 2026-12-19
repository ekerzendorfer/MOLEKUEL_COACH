import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch(() => {
        // Ignore registration errors in restricted preview sandboxes
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
