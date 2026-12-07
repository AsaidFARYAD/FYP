// Authorization (role guard) and verified-email checks, without a database.
import '../helpers/setupEnv.js';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { authorize, requireVerifiedEmail } from '../../src/middleware/authorize.js';
import { ApiError } from '../../src/utils/ApiError.js';

const run = (middleware, user) => {
  let calledNext = false;
  middleware({ user }, {}, () => { calledNext = true; });
  return calledNext;
};

describe('authorize (role guard)', () => {
  test('lets an allowed role through', () => {
    assert.equal(run(authorize('admin'), { id: '1', role: 'admin' }), true);
  });

  test('accepts any of several roles', () => {
    assert.equal(run(authorize('user', 'provider'), { id: '1', role: 'provider' }), true);
  });

  test('rejects other roles with 403', () => {
    assert.throws(() => run(authorize('admin'), { id: '1', role: 'user' }),
      (err) => err instanceof ApiError && err.status === 403);
  });

  test('rejects a request that was not authenticated with 401', () => {
    assert.throws(() => run(authorize('admin'), undefined),
      (err) => err instanceof ApiError && err.status === 401);
  });

  test('refuses to be configured without roles', () => {
    assert.throws(() => authorize());
  });
});

describe('requireVerifiedEmail (FR-1.3)', () => {
  test('passes a verified member', () => {
    assert.equal(run(requireVerifiedEmail, { id: '1', role: 'user', emailVerified: true }), true);
  });

  test('blocks an unverified member with 403', () => {
    assert.throws(() => run(requireVerifiedEmail, { id: '1', role: 'user', emailVerified: false }),
      (err) => err.status === 403);
  });
});
