import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// During development, send /api calls to the Express server, so the browser only ever
// talks to one origin. The React app never calls the AI service.
const proxy = {
  '/api': 'http://localhost:5000',
  '/uploads': 'http://localhost:5000', // public photos (SDD 4.4); CNIC images are never served
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy }, // `npm run preview`: the production build, for the PER-3 check
});
