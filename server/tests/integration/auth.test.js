// Full authentication flows against a real test database (UC-01, UC-02, FR-1.1 to 1.6).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from '../helpers/testServer.js';
import { dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser } from '../helpers/testDb.js';
import { testOutbox } from '../../src/modules/notifications/email.service.js';
import { User } from '../../src/models/index.js';

const tokenFromLastEmail = (to) => {
  const mail = [...testOutbox].reverse().find((m) => m.to === to);
  assert.ok(mail, `no email was sent to ${to}`);
  return mail.text.match(/token=([0-9a-f]{64})/)[1];
};

describe('authentication with database', { skip: dbSkipReason }, () => {
  let server;
  before(async () => { await connectTestDb(); });
  after(async () => { await cleanupAndDisconnect(); });

  // A fresh server per group keeps each group under the auth rate limit.
  const withServer = (fn) => async () => {
    server = await startTestServer();
    try { await fn(); } finally { await server.close(); }
  };

  test('register, log in, verify email, and the link works only once', withServer(async () => {
    const u = uniqueUser({ role: 'provider' });
    const reg = await server.api('POST', '/api/auth/register', { body: u });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.user.role, 'provider');
    assert.equal(reg.body.user.emailVerified, false);
    assert.equal('passwordHash' in reg.body.user, false);

    const stored = await User.findOne({ email: u.email }).select('+passwordHash');
    assert.notEqual(stored.passwordHash, u.password);
    assert.match(stored.passwordHash, /^\$2[aby]\$/); // bcrypt (SEC-1)

    // Login is allowed before verification (FR-1.3 only restricts posting/offers/shops).
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
    assert.equal(login.body.role, 'provider');

    const token = tokenFromLastEmail(u.email);
    const verify = await server.api('GET', `/api/auth/verify-email?token=${token}`);
    assert.equal(verify.status, 200);
    assert.equal(verify.body.user.emailVerified, true);

    const again = await server.api('GET', `/api/auth/verify-email?token=${token}`);
    assert.equal(again.status, 400);
  }));

  test('an expired verification link is rejected and can be resent', withServer(async () => {
    const u = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: u });
    const oldToken = tokenFromLastEmail(u.email);
    await User.updateOne({ email: u.email }, { $set: { 'emailToken.expiresAt': new Date(Date.now() - 1000) } });
    assert.equal((await server.api('GET', `/api/auth/verify-email?token=${oldToken}`)).status, 400);

    const resend = await server.api('POST', '/api/auth/resend-verification', { body: { email: u.email } });
    assert.equal(resend.status, 200);
    const newToken = tokenFromLastEmail(u.email);
    assert.notEqual(newToken, oldToken);
    assert.equal((await server.api('GET', `/api/auth/verify-email?token=${newToken}`)).status, 200);
  }));

  test('duplicate email and phone are refused with field errors', withServer(async () => {
    const u = uniqueUser();
    assert.equal((await server.api('POST', '/api/auth/register', { body: u })).status, 201);
    const dup = await server.api('POST', '/api/auth/register', { body: { ...u, email: u.email.toUpperCase() } });
    assert.equal(dup.status, 409);
    assert.ok(dup.body.errors.email);
    assert.ok(dup.body.errors.phone);
  }));

  test('login works with the phone number too', withServer(async () => {
    const u = uniqueUser({ role: 'shop_owner' });
    await server.api('POST', '/api/auth/register', { body: u });
    const res = await server.api('POST', '/api/auth/login', { body: { identifier: u.phone, password: u.password } });
    assert.equal(res.status, 200);
    assert.equal(res.body.role, 'shop_owner');
  }));

  test('wrong password and unknown account give the same answer', withServer(async () => {
    const u = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: u });
    const wrong = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: 'wrong1234' } });
    const unknown = await server.api('POST', '/api/auth/login', { body: { identifier: 'nobody@example.com', password: 'wrong1234' } });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
  }));

  test('five wrong passwords lock the account for 15 minutes (UC-02)', withServer(async () => {
    const u = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: u });
    for (let i = 0; i < 5; i += 1) {
      const r = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: 'wrong1234' } });
      assert.equal(r.status, 401);
    }
    const locked = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });
    assert.equal(locked.status, 423);
    const stored = await User.findOne({ email: u.email });
    const minutes = (stored.lockUntil - Date.now()) / 60000;
    assert.ok(minutes > 14 && minutes <= 15);

    // After the lock time has passed, the correct password works again.
    await User.updateOne({ email: u.email }, { $set: { lockUntil: new Date(Date.now() - 1000) } });
    const ok = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });
    assert.equal(ok.status, 200);
  }));

  test('password reset: same reply for unknown emails, new password works, old sessions end', withServer(async () => {
    const u = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: u });
    const { body: { token: oldJwt } } = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });

    const known = await server.api('POST', '/api/auth/forgot', { body: { email: u.email } });
    const unknown = await server.api('POST', '/api/auth/forgot', { body: { email: 'nobody@example.com' } });
    assert.equal(known.status, 200);
    assert.equal(known.body.message, unknown.body.message);

    const resetToken = tokenFromLastEmail(u.email);
    const reset = await server.api('POST', '/api/auth/reset', { body: { token: resetToken, password: 'newpass123' } });
    assert.equal(reset.status, 200);
    assert.equal((await server.api('POST', '/api/auth/reset', { body: { token: resetToken, password: 'other123x' } })).status, 400);

    assert.equal((await server.api('GET', '/api/users/me', { token: oldJwt })).status, 401);
    assert.equal((await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } })).status, 401);
    assert.equal((await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: 'newpass123' } })).status, 200);
  }));

  test('blocking an account revokes its sessions at once (SEC-2)', withServer(async () => {
    const u = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: u });
    const { body: { token } } = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });
    assert.equal((await server.api('GET', '/api/users/me', { token })).status, 200);

    await User.updateOne({ email: u.email }, { $set: { status: 'blocked' }, $inc: { tokenVersion: 1 } });
    assert.equal((await server.api('GET', '/api/users/me', { token })).status, 401);
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });
    assert.equal(login.status, 403);
  }));

  test('GET /api/users/me returns the own account without secrets', withServer(async () => {
    const u = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: u });
    const { body: { token } } = await server.api('POST', '/api/auth/login', { body: { identifier: u.email, password: u.password } });
    const me = await server.api('GET', '/api/users/me', { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, u.email);
    for (const secret of ['passwordHash', 'emailToken', 'resetToken', 'tokenVersion', 'failedLogins']) {
      assert.equal(me.text.includes(secret), false, `${secret} leaked`);
    }
  }));
});
