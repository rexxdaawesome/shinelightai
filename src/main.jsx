import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { load } from './lib/storage.js';
import { startLiquidGlass } from './lib/liquidGlass.js';
import './App.css';

// Liquid Glass is chosen before the first render; changing it reloads the page.
const glass = load('settings', {}).glass === true;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (glass) startLiquidGlass();
