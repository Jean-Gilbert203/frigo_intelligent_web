import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import UtilisateurProvider from './context/UtilisateurProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <UtilisateurProvider>
        <App />
      </UtilisateurProvider>
    </BrowserRouter>
  </StrictMode>,
);

// Le service worker (qui rend l'application installable) n'existe qu'en HTTPS
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js');
  });
}