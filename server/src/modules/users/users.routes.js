// /api/users/me (SDD Table 4.2, FR-1.9). Any logged-in member, always their own account.
//   GET   /me             view
//   PATCH /me             edit name, phone, area, home location
//   PATCH /me/password    change password (needs the current one)
//   PATCH /me/deactivate  deactivate (needs the password)
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { updateMeRules, changePasswordRules, deactivateRules } from '../../validators/user.validators.js';
import * as users from './users.controller.js';

export function createUsersRouter() {
  const router = Router();
  router.use(authenticate);
  router.get('/me', users.getMe);
  router.patch('/me', validate(updateMeRules), users.updateMe);
  router.patch('/me/password', validate(changePasswordRules), users.changePassword);
  router.patch('/me/deactivate', validate(deactivateRules), users.deactivate);
  return router;
}
