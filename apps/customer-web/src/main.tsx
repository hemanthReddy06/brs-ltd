import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ToastProvider } from '@brs/ui';
import { App } from './app.tsx';
import { SessionProvider } from './session.tsx';
import './styles.css';

document.documentElement.classList.add('customer-app');

const root = document.getElementById('root');
if (!root) throw new Error('Root element was not found.');

createRoot(root).render(
  <StrictMode>
    <ToastProvider>
      <BrowserRouter>
        <SessionProvider>
          <App />
        </SessionProvider>
      </BrowserRouter>
    </ToastProvider>
  </StrictMode>,
);
