import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { Toaster } from 'sonner';
import './index.css';
import App from './App';
import store from './redux/store';
// Remove private records persisted by versions before session-based authentication.
try {
  localStorage.removeItem('persist:root');
} catch {
  /* Storage may be unavailable. */
}
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
      <Toaster richColors />
    </Provider>
  </StrictMode>,
);
