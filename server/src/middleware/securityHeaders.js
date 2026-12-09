// Steps 1 and 2 of the SDD middleware chain (Figure 4.2): security headers and CORS.
import helmet from 'helmet';
import cors from 'cors';
import { env } from '../config/env.js';

// helmet's defaults, plus the two image sources the React app needs when the API
// serves it in production (D-78): OpenStreetMap tiles (SI-3) and blob: URLs, which
// the admin page uses to show CNIC images it fetched with the admin token (SEC-5).
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      'img-src': ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'],
    },
  },
});

// Only the React app's origin may call the API from a browser.
export const corsPolicy = () =>
  cors({
    origin: env.clientOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
