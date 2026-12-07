// One-time tokens for email verification and password reset. The plain token goes
// into the emailed link; only its SHA-256 hash is stored, so a database leak does not
// expose working links.
import crypto from 'node:crypto';

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function createOneTimeToken(lifetimeMs) {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    stored: { hash: hashToken(token), expiresAt: new Date(Date.now() + lifetimeMs) },
  };
}
