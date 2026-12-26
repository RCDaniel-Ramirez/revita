import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Puerto 5173 fijo: debe coincidir con CORS_ORIGINS del backend en desarrollo.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
});
