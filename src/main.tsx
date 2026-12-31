import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { LoginGate } from './components/LoginGate.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <LoginGate>{(onLogout) => <App onLogout={onLogout} />}</LoginGate>
  </AppErrorBoundary>,
);
