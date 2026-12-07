// AUTHORIZATION: "Is your role allowed here?" (step 5, the role guard; SEC-4, FR-1.5).
// Always placed after authenticate. Example:
//   router.get('/admin/categories', authenticate, authorize(ROLES.ADMIN), handler)
//
// Whether the user owns a particular job, shop or message is NOT checked here;
// that is the job of src/policies.
import { ApiError } from '../utils/ApiError.js';

export function authorize(...allowedRoles) {
  if (allowedRoles.length === 0) throw new Error('authorize() needs at least one role');
  return (req, res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!allowedRoles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}

// FR-1.3: posting jobs, sending offers and publishing a shop need a verified email.
export function requireVerifiedEmail(req, res, next) {
  if (!req.user) throw ApiError.unauthorized();
  if (!req.user.emailVerified) throw ApiError.forbidden('Please verify your email address first.');
  next();
}
