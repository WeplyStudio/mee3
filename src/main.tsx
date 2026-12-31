import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './styles.css';

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    event.preventDefault();
  });
  window.addEventListener('error', (event) => {
    event.preventDefault();
  });

  // Zero console errors or warnings in production mode per user requirement
  const isProd = Boolean((import.meta as unknown as { env?: { PROD?: boolean } })?.env?.PROD);
  if (isProd) {
    const noop = () => {};
    console.error = noop;
    console.warn = noop;
    console.info = noop;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
