// Categories API against a real test database (FR-9.4, FR-9.6, SEC-4).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import { User, AdminLog } from '../../src/models/index.js';

describe('categories with database', { skip: dbSkipReason }, () => {
  let server;
  let adminToken;
  let userToken;

  before(async () => {
    await connectTestDb();
    server = await startTestServer();

    // An admin made the way the seed script makes one (there is no API for it).
    const admin = uniqueUser({ role: 'admin' });
    await User.create({
      ...admin, passwordHash: await bcrypt.hash(admin.password, 4), emailVerified: true,
    });
    adminToken = (await server.api('POST', '/api/auth/login', {
      body: { identifier: admin.email, password: admin.password },
    })).body.token;

    const member = uniqueUser();
    await server.api('POST', '/api/auth/register', { body: member });
    userToken = (await server.api('POST', '/api/auth/login', {
      body: { identifier: member.email, password: member.password },
    })).body.token;
  });

  after(async () => {
    await server.close();
    await cleanupAndDisconnect();
  });

  const name = (s) => `${TEST_CATEGORY_PREFIX}${s}-${Date.now()}`;

  test('a non-admin cannot manage categories (403)', async () => {
    const list = await server.api('GET', '/api/admin/categories', { token: userToken });
    assert.equal(list.status, 403);
    const create = await server.api('POST', '/api/admin/categories', {
      token: userToken, body: { name: name('x'), type: 'service' },
    });
    assert.equal(create.status, 403);
  });

  test('the admin adds a category, it is public, and the action is logged', async () => {
    const created = await server.api('POST', '/api/admin/categories', {
      token: adminToken, body: { name: name('roofer'), nameUrdu: 'چھت ساز', type: 'service', keywords: ['Roof', 'chhat'] },
    });
    assert.equal(created.status, 201);
    assert.deepEqual(created.body.category.keywords, ['roof', 'chhat']);

    const pub = await server.api('GET', '/api/categories?type=service');
    assert.equal(pub.status, 200);
    assert.ok(pub.body.categories.some((c) => c._id === created.body.category._id));

    const log = await AdminLog.findOne({ targetId: created.body.category._id, action: 'category.create' });
    assert.ok(log, 'admin action must be logged (FR-9.6)');
  });

  test('duplicate names are refused', async () => {
    const n = name('dup');
    await server.api('POST', '/api/admin/categories', { token: adminToken, body: { name: n, type: 'shop' } });
    const dup = await server.api('POST', '/api/admin/categories', { token: adminToken, body: { name: n, type: 'shop' } });
    assert.equal(dup.status, 409);
  });

  test('deactivating hides it from the public list but keeps it for the admin', async () => {
    const { body: { category } } = await server.api('POST', '/api/admin/categories', {
      token: adminToken, body: { name: name('old'), type: 'service' },
    });
    const off = await server.api('PATCH', `/api/admin/categories/${category._id}`, {
      token: adminToken, body: { isActive: false, reason: 'No longer offered' },
    });
    assert.equal(off.status, 200);
    assert.equal(off.body.category.isActive, false);

    const pub = await server.api('GET', '/api/categories');
    assert.equal(pub.body.categories.some((c) => c._id === category._id), false);
    const all = await server.api('GET', '/api/admin/categories', { token: adminToken });
    assert.ok(all.body.categories.some((c) => c._id === category._id));

    const log = await AdminLog.findOne({ targetId: category._id, action: 'category.deactivate' });
    assert.equal(log.reason, 'No longer offered');
  });

  test('invalid input is rejected with field errors', async () => {
    const bad = await server.api('POST', '/api/admin/categories', {
      token: adminToken, body: { name: '', type: 'food', relatedIds: ['nope'] },
    });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.name && bad.body.errors.type);
    const badId = await server.api('PATCH', '/api/admin/categories/not-an-id', { token: adminToken, body: {} });
    assert.equal(badId.status, 400);
  });
});
