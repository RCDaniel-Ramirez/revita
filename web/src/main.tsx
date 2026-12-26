import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './estilos/index.css';

const raiz = document.getElementById('raiz');
if (!raiz) {
  throw new Error('No se encontró el elemento raíz para montar la aplicación.');
}

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
