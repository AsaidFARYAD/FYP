import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Central place that reads environment variables.
// Values come from server/.env, loaded by `node --env-file=.env` (see package.json).
// No other file should read process.env directly (the seed scripts are the exception).
//
// Values are read when first used, not when this file loads, so tests can set
// process.env before anything else runs.

const toNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== '' && value !== undefined ? n : fallback;
};

const read = (name, fallback = '') => process.env[name] ?? fallback;

// Folders in .env are relative to the server folder.
const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const serverPath = (folder) => path.resolve(SERVER_ROOT, folder);

export const env = {
  get nodeEnv() { return read('NODE_ENV', 'development'); },
  get isTest() { return this.nodeEnv === 'test'; },
  get isProduction() { return this.nodeEnv === 'production'; },
  get port() { return toNumber(process.env.PORT, 5000); },
  get clientOrigin() { return read('CLIENT_ORIGIN', 'http://localhost:5173'); },
  // Production (D-78): the folder of the built React app, served by the API itself.
  // Empty in development, where Vite serves the client.
  get clientDistDir() { const dir = read('CLIENT_DIST_DIR'); return dir ? serverPath(dir) : ''; },

  get mongodbUri() { return read('MONGODB_URI'); },

  get jwtSecret() { return read('JWT_SECRET'); },
  get jwtExpiresIn() { return read('JWT_EXPIRES_IN', '24h'); },
  get bcryptSaltRounds() { return toNumber(process.env.BCRYPT_SALT_ROUNDS, 12); },

  get smtp() {
    return {
      host: read('SMTP_HOST'),
      port: toNumber(process.env.SMTP_PORT, 587),
      user: read('SMTP_USER'),
      password: read('SMTP_PASSWORD'),
      from: read('EMAIL_FROM', 'Community Hub <no-reply@example.com>'),
    };
  },

  get aiServiceUrl() { return read('AI_SERVICE_URL', 'http://127.0.0.1:8000'); },
  get aiServiceApiKey() { return read('AI_SERVICE_API_KEY'); },
  // SDD 4.4: a public folder for photos and a private one for CNIC images (SEC-5).
  get uploadPublicDir() { return serverPath(read('UPLOAD_PUBLIC_DIR', 'storage/uploads/public')); },
  get uploadPrivateDir() { return serverPath(read('UPLOAD_PRIVATE_DIR', 'storage/uploads/private')); },

  get aiTimeoutMs() { return toNumber(process.env.AI_TIMEOUT_MS, 3000); },

  // REL-2, D-69: nightly mongodump export, the last BACKUP_KEEP copies are kept.
  get backupEnabled() { return read('BACKUP_ENABLED', 'false') === 'true'; },
  get backupDir() { return serverPath(read('BACKUP_DIR', 'storage/backups')); },
  get backupKeep() { return toNumber(process.env.BACKUP_KEEP, 14); },
};

// Variables the server cannot start without.
const REQUIRED = ['MONGODB_URI', 'JWT_SECRET', 'AI_SERVICE_API_KEY'];

export function assertRequiredEnv() {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy server/.env.example to server/.env and fill them in.'
    );
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.');
  }
}
