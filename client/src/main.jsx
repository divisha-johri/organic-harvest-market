import React from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

if (!googleClientId) {
  console.warn('[Auth] VITE_GOOGLE_CLIENT_ID is empty; Google Sign-In is disabled.');
}

const rootTree = (
  <ThemeProvider>
    <App />
  </ThemeProvider>
);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {googleClientId ? (
      <GoogleOAuthProvider clientId={googleClientId}>{rootTree}</GoogleOAuthProvider>
    ) : (
      rootTree
    )}
  </React.StrictMode>
);
