// Signed session tokens (SEC-2). The payload holds the user id, role and tokenVersion
// (SDD 4.4.3). Raising tokenVersion in the database makes every older token invalid.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ALGORITHM = 'HS256';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, tv: user.tokenVersion },
    env.jwtSecret,
    { algorithm: ALGORITHM, expiresIn: env.jwtExpiresIn }
  );
}

// Throws if the token is malformed, expired or signed with another secret.
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: [ALGORITHM] });
}
