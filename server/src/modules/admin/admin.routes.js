// /api/admin/* (SDD Table 4.2, Module 9): approval queues, moderation and account
// control, statistics, retraining, rule settings and the action log. Every route needs
// an administrator (SEC-4); categories have their own router (categories.routes.js).
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/enums.js';
import * as rules from '../../validators/admin.validators.js';
import * as admin from './admin.controller.js';

export function createAdminRouter() {
  const router = Router();
  router.use(authenticate, authorize(ROLES.ADMIN));

  // Verification queue (FR-9.1)
  router.get('/verifications', validate(rules.verificationListRules), admin.listVerifications);
  router.get('/verifications/:id/cnic/:side', validate(rules.cnicRules), admin.cnicImage);
  router.patch('/verifications/:id', validate(rules.verificationDecisionRules), admin.decideVerification);

  // Service requests from providers (D-82, extends FR-9.4)
  router.get('/service-requests', admin.listServiceRequests);
  router.patch('/service-requests/:id', validate(rules.serviceRequestDecisionRules), admin.decideServiceRequest);

  // Shop approval (FR-9.2)
  router.get('/shops', validate(rules.shopListRules), admin.listShops);
  router.patch('/shops/:id', validate(rules.shopDecisionRules), admin.decideShop);

  // Moderation and account control (FR-9.3)
  router.get('/reports', validate(rules.reportListRules), admin.listReports);
  router.patch('/reports/:id', validate(rules.reportDecisionRules), admin.decideReport);
  router.patch('/content/:type/:id', validate(rules.contentActionRules), admin.setContentHidden);
  router.get('/users', validate(rules.userListRules), admin.listUsers);
  router.patch('/users/:id', validate(rules.userActionRules), admin.userAction);

  // Statistics (FR-9.5), retraining (FR-6.6), settings (AI-3), log (FR-9.6)
  router.get('/stats', admin.getStats);
  router.get('/model', admin.getModel);
  router.post('/model/retrain', admin.retrain);
  router.get('/settings', admin.getSettings);
  router.post('/settings', validate(rules.settingsRules), admin.saveSettings);
  router.get('/logs', validate(rules.logListRules), admin.listLogs);
  return router;
}
