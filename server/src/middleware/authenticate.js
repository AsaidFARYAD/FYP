// AUTHENTICATION: "Who are you?" (step 4 of the middleware chain, SEC-2, CI-2).
// Reads "Authorization: Bearer <token>", verifies the signature and expiry, then loads
// the account to check it still exists, is active, and that the token was not revoked
// (tokenVersion). On success sets req.user = { id, role, emailVerified }.
//
// It does NOT check roles (authorize.js) or ownership (src/policies).
import { verifyAccessToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/index.js';
import { ACCOUNT_STATUS } from '../constants/enums.js';

export async function authenticate(req, res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized();
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Session expired or invalid. Please log in again.');
  }

  const user = await User.findById(payload.sub).select('role status tokenVersion emailVerified').lean();
  if (!user || user.tokenVersion !== payload.tv) {
    throw ApiError.unauthorized('Session expired or invalid. Please log in again.');
  }
  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.unauthorized('This account is not active.');
  }

  req.user = { id: String(user._id), role: user.role, emailVerified: user.emailVerified };
  next();
}
