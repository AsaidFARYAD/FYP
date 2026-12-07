// Security checks that need no database: admin registration, token handling,
// rate limiting, headers and CORS (SEC-2, SEC-4, SEC-7, SEC-8, CI-2).
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { startTestServer } from '../helpers/testServer.js';

const validSignup = {
  name: 'Test Member', email: 'member@example.com', phone: '03001234567',
  password: 'secret123', area: 'Block C', role: 'user',
};

describe('registration input (SEC-8, FR-1.2)', () => {
  let server;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test('role "admin" is rejected before anything is saved', async () => {
    const res = await server.api('POST', '/api/auth/register', { body: { ...validSignup, role: 'admin' } });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.role);
  });

  test('a missing role is rejected', async () => {
    const { role, ...noRole } = validSignup;
    const res = await server.api('POST', '/api/auth/register', { body: noRole });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.role);
  });

  test('invalid fields come back as field-level errors', async () => {
    const res = await server.api('POST', '/api/auth/register', {
      body: { name: 'A', email: 'not-an-email', phone: '12345', password: 'short', area: '', role: 'user' },
    });
    assert.equal(res.status, 400);
    for (const field of ['name', 'email', 'phone', 'password', 'area']) {
      assert.ok(res.body.errors[field], `expected an error for ${field}`);
    }
  });

  test('a password without digits is rejected', async () => {
    const res = await server.api('POST', '/api/auth/register', { body: { ...validSignup, password: 'onlyletters' } });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.password);
  });
});

describe('protected routes reject bad tokens (SEC-2, CI-2)', () => {
  let server;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  const secret = process.env.JWT_SECRET;
  const cases = {
    'no token': undefined,
    'not a JWT': 'abc.def',
    'signed with another secret': jwt.sign({ sub: '0'.repeat(24), role: 'admin', tv: 0 }, 'another-secret-another-secret-123'),
    'expired': jwt.sign({ sub: '0'.repeat(24), role: 'admin', tv: 0 }, secret, { expiresIn: -10 }),
    'unsigned (alg none)': `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: '0'.repeat(24), role: 'admin', tv: 0 })).toString('base64url')}.`,
  };

  for (const [name, token] of Object.entries(cases)) {
    test(`${name}: 401 on /api/users/me and /api/admin/categories`, async () => {
      for (const path of ['/api/users/me', '/api/admin/categories']) {
        const res = await server.api('GET', path, { token });
        assert.equal(res.status, 401, `${path} with ${name}`);
      }
    });
  }

  test('a token sent without the "Bearer" scheme is rejected', async () => {
    const token = jwt.sign({ sub: '0'.repeat(24), role: 'user', tv: 0 }, secret);
    const res = await server.api('GET', '/api/users/me', { headers: { Authorization: token } });
    assert.equal(res.status, 401);
  });
});

describe('rate limiting (SEC-7)', () => {
  let server;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test('auth endpoints answer 429 after 20 requests in the window', async () => {
    let last;
    for (let i = 0; i < 21; i += 1) {
      last = await server.api('POST', '/api/auth/login', { body: {} });
    }
    assert.equal(last.status, 429);
  });
});

describe('headers and CORS (SEC-7)', () => {
  let server;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test('security headers are set', async () => {
    const res = await server.api('GET', '/api/health');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('content-security-policy'));
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  test('the React app origin is allowed; other origins are not', async () => {
    const ok = await server.api('GET', '/api/health', { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    const evil = await server.api('GET', '/api/health', { headers: { Origin: 'https://evil.example' } });
    assert.notEqual(evil.headers.get('access-control-allow-origin'), 'https://evil.example');
  });
});
