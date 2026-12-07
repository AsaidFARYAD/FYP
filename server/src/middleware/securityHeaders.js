// Steps 1 and 2 of the SDD middleware chain (Figure 4.2): security headers and CORS.
import helmet from 'helmet';
import cors from 'cors';
import { env } from '../config/env.js';

export const securityHeaders = helmet();

// Only the React app's origin may call the API from a browser.
export const corsPolicy = () =>
  cors({
    origin: env.clientOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
