// Builds the Express application with the middleware chain of SDD Figure 4.2:
//   security headers -> CORS -> rate limiter -> JSON body
//   -> (per route) JWT authentication -> role guard -> input validation -> handler
//   -> not found -> error handler
import path from 'node:path';
import express from 'express';
import { env } from './config/env.js';
import { databaseState } from './database/connect.js';
import { securityHeaders, corsPolicy } from './middleware/securityHeaders.js';
import { createApiLimiter, createAuthLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createUsersRouter } from './modules/users/users.routes.js';
import {
  createCategoriesRouter,
  createAdminCategoriesRouter,
} from './modules/categories/categories.routes.js';
import { createProvidersRouter } from './modules/providers/providers.routes.js';
import { createSearchRouter } from './modules/search/search.routes.js';
import { createJobsRouter, createOffersRouter } from './modules/jobs/jobs.routes.js';
import { createNotificationsRouter } from './modules/notifications/notifications.routes.js';
import { createShopsRouter } from './modules/shops/shops.routes.js';
import { createReviewsRouter } from './modules/reviews/reviews.routes.js';
import { createReportsRouter } from './modules/reports/reports.routes.js';
import { createAdminRouter } from './modules/admin/admin.routes.js';
import { createMessagesRouter } from './modules/messages/messages.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by'); // do not advertise the framework (SEC-7)
  app.set('trust proxy', 1); // correct client IPs for rate limiting behind a host's proxy

  app.use(securityHeaders);
  app.use(corsPolicy());
  app.use('/api', createApiLimiter());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'api', database: databaseState() });
  });

  // Public photos only (SDD 4.4). CNIC images are in a different folder that is never served (SEC-5).
  app.use('/uploads', express.static(env.uploadPublicDir, { index: false, dotfiles: 'deny', fallthrough: false }));

  app.use('/api/auth', createAuthRouter({ authLimiter: createAuthLimiter() }));
  app.use('/api/users', createUsersRouter());
  app.use('/api/categories', createCategoriesRouter());
  app.use('/api/providers', createProvidersRouter());
  app.use('/api/search', createSearchRouter());
  app.use('/api/jobs', createMessagesRouter()); // /api/jobs/:id/messages (FR-8.3)
  app.use('/api/jobs', createJobsRouter());
  app.use('/api/offers', createOffersRouter());
  app.use('/api/notifications', createNotificationsRouter());
  app.use('/api/shops', createShopsRouter());
  app.use('/api/reviews', createReviewsRouter());
  app.use('/api/reports', createReportsRouter());
  app.use('/api/admin/categories', createAdminCategoriesRouter());
  app.use('/api/admin', createAdminRouter()); // queues, moderation, stats, model, settings (Module 9)

  // Production (D-78): serve the built React app from the same address, so the
  // browser's /api calls need no proxy. Any other GET page path gets index.html and
  // React Router shows the page. /api and /uploads keep their own 404 answers.
  if (env.clientDistDir) {
    app.use(express.static(env.clientDistDir, { index: false }));
    app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
      res.sendFile(path.join(env.clientDistDir, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
