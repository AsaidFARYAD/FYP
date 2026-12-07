// One-time tokens, JWTs and the public user shape.
import '../helpers/setupEnv.js';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createOneTimeToken, hashToken } from '../../src/utils/tokens.js';
import { signAccessToken, verifyAccessToken } from '../../src/utils/jwt.js';
import { toPublicUser } from '../../src/utils/publicUser.js';

describe('one-time tokens', () => {
  test('the stored value is a hash of the emailed token, with an expiry', () => {
    const before = Date.now();
    const { token, stored } = createOneTimeToken(60_000);
    assert.match(token, /^[0-9a-f]{64}$/);
    assert.equal(stored.hash, hashToken(token));
    assert.notEqual(stored.hash, token);
    assert.ok(stored.expiresAt.getTime() >= before + 60_000);
  });

  test('every token is different', () => {
    assert.notEqual(createOneTimeToken(1000).token, createOneTimeToken(1000).token);
  });
});

describe('JWT (SEC-2)', () => {
  const user = { _id: new mongoose.Types.ObjectId(), role: 'provider', tokenVersion: 3 };

  test('carries id, role and tokenVersion, and expires after 24 hours', () => {
    const payload = verifyAccessToken(signAccessToken(user));
    assert.equal(payload.sub, String(user._id));
    assert.equal(payload.role, 'provider');
    assert.equal(payload.tv, 3);
    assert.equal(payload.exp - payload.iat, 24 * 60 * 60);
  });

  test('a token changed by hand is rejected', () => {
    const [h, , s] = signAccessToken(user).split('.');
    const forged = Buffer.from(JSON.stringify({ sub: String(user._id), role: 'admin', tv: 3 })).toString('base64url');
    assert.throws(() => verifyAccessToken(`${h}.${forged}.${s}`));
  });
});

describe('public user', () => {
  test('never contains secrets', () => {
    const out = toPublicUser({
      _id: new mongoose.Types.ObjectId(), name: 'A', email: 'a@b.co', phone: '03001234567',
      role: 'user', area: 'X', emailVerified: false, status: 'active',
      passwordHash: 'hash', emailToken: { hash: 'h' }, resetToken: { hash: 'h' },
      failedLogins: 2, tokenVersion: 1,
    });
    for (const secret of ['passwordHash', 'emailToken', 'resetToken', 'failedLogins', 'tokenVersion']) {
      assert.equal(secret in out, false, `${secret} must not be returned`);
    }
  });
});
