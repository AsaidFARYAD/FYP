// Import this FIRST in every test file. It gives the tests their own safe settings,
// so they never depend on (or change) the values in server/.env.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-1234567890';
process.env.JWT_EXPIRES_IN = '24h';
process.env.BCRYPT_SALT_ROUNDS = '4'; // fast hashing in tests only
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
