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

export const env = {
  get nodeEnv() { return read('NODE_ENV', 'development'); },
  get isTest() { return this.nodeEnv === 'test'; },
  get isProduction() { return this.nodeEnv === 'production'; },
  get port() { return toNumber(process.env.PORT, 5000); },
  get clientOrigin() { return read('CLIENT_ORIGIN', 'http://localhost:5173'); },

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
  get aiTimeoutMs() { return toNumber(process.env.AI_TIMEOUT_MS, 3000); },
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
