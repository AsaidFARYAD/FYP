// /api/notifications (SDD Table 4.2, FR-8.1). Every signed-in member.
//   GET   /             newest notifications and the unread count
//   PATCH /read-all     mark all as read
//   PATCH /:id/read     mark one as read
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { mongoIdParam } from '../../validators/common.js';
import * as notifications from './notifications.controller.js';

export function createNotificationsRouter() {
  const router = Router();
  router.get('/', authenticate, notifications.list);
  router.patch('/read-all', authenticate, notifications.markAllRead);
  router.patch('/:id/read', authenticate, validate([mongoIdParam()]), notifications.markRead);
  return router;
}
