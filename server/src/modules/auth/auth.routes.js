// /api/auth routes (SDD Table 4.2). All are open to visitors and share the stricter
// auth rate limit (SEC-7).
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import {
  registerRules, loginRules, verifyEmailRules, resendVerificationRules,
  forgotPasswordRules, resetPasswordRules,
} from '../../validators/auth.validators.js';
import * as auth from './auth.controller.js';

export function createAuthRouter({ authLimiter }) {
  const router = Router();
  router.use(authLimiter);

  router.post('/register', validate(registerRules), auth.register);
  router.get('/verify-email', validate(verifyEmailRules), auth.verifyEmail);
  router.post('/resend-verification', validate(resendVerificationRules), auth.resendVerification);
  router.post('/login', validate(loginRules), auth.login);
  router.post('/forgot', validate(forgotPasswordRules), auth.forgotPassword);
  router.post('/reset', validate(resetPasswordRules), auth.resetPassword);

  return router;
}
