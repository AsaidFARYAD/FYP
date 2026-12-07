import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted free fonts (OFL): Latin, Urdu (Naskh) and Hindi (Devanagari).
import '@fontsource-variable/inter';
import '@fontsource-variable/noto-naskh-arabic';
import '@fontsource-variable/noto-sans-devanagari';
import './i18n/index.js';
import './styles/index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
