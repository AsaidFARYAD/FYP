import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // During development, send /api calls to the Express server, so the browser
    // only ever talks to one origin. The React app never calls the AI service.
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000', // public photos (SDD 4.4); CNIC images are never served
    },
  },
});
