// Step 3 of the middleware chain: rate limiting (SEC-7).
// Created per app instance (inside createApp), so each test server starts with clean counters.
import { rateLimit } from 'express-rate-limit';
import {
  RATE_LIMIT_WINDOW_MS,
  API_RATE_LIMIT,
  AUTH_RATE_LIMIT,
} from '../constants/security.js';

const limiter = (limit) =>
  rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests. Please try again later.' },
  });

// Every /api request.
export const createApiLimiter = () => limiter(API_RATE_LIMIT);

// Stricter limit for login, registration and password-reset requests.
export const createAuthLimiter = () => limiter(AUTH_RATE_LIMIT);
