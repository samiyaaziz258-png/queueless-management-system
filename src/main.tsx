import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof (Object as unknown as { hasOwn?: unknown }).hasOwn !== 'function') {
  (Object as unknown as { hasOwn: (o: object, p: PropertyKey) => boolean }).hasOwn = (o, p) =>
    Object.prototype.hasOwnProperty.call(o, p);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
