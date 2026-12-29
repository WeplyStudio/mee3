import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'aos/dist/aos.css';
import App from './App.tsx';
import './styles.css';

if (typeof window !== 'undefined') {

  window.addEventListener('unhandledrejection', (event) => {
    // Prevent unhandled promise rejections from outputting red traces to console
    event.preventDefault();
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

