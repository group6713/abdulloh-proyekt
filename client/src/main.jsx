import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// Opened inside Telegram's in-app browser / Mini App: expand to full height
try {
  const tg = window.Telegram?.WebApp;
  tg?.ready?.();
  tg?.expand?.();
} catch {
  /* not in Telegram */
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
