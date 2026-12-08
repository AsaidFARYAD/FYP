import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Import this FIRST in every test file. It gives the tests their own safe settings,
// so they never depend on (or change) the values in server/.env.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-1234567890';
process.env.JWT_EXPIRES_IN = '24h';
process.env.BCRYPT_SALT_ROUNDS = '4'; // fast hashing in tests only
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

// Uploaded test files go to a temporary folder, removed when the test run ends,
// never to server/storage.
const uploadRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'community-hub-uploads-'));
process.env.UPLOAD_PUBLIC_DIR = path.join(uploadRoot, 'public');
process.env.UPLOAD_PRIVATE_DIR = path.join(uploadRoot, 'private');
process.on('exit', () => fs.rmSync(uploadRoot, { recursive: true, force: true }));
