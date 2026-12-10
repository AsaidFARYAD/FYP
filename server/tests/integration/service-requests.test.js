// Service requests (D-82): a provider asks for a service that is not listed, the
// administrators are told, and an admin adds it, matches it to a listed one, or rejects it.
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import { User, Category, ProviderProfile, Notification, AdminLog } from '../../src/models/index.js';

const BASE = { lat: 30.045, lng: 72.35 };
const STAMP = Date.now();

describe('service requests with database (D-82)', { skip: dbSkipReason }, () => {
  let server;
  let api;
  let admin;
  let listed;

  async function member(role) {
    const data = uniqueUser({ role });
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: true });
    const login = await api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    assert.equal(login.status, 200, login.text);
    return { ...data, id: String(user._id), token: login.body.token };
  }

  // Saves the provider's profile with the given services and requested service.
  const saveProfile = (p, categoryIds, requestedService) => api('PUT', '/api/providers/me', {
    token: p.token,
    body: { categoryIds, serviceLocation: BASE, ...(requestedService !== undefined && { requestedService }) },
  });
  const asAdmin = (method, path, body) => api(method, path, { token: admin.token, ...(body !== undefined && { body }) });
  const profileOf = (p) => ProviderProfile.findOne({ userId: p.id }).lean();

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    api = server.api;
    admin = await member('admin');
    listed = await Category.create({ name: `${TEST_CATEGORY_PREFIX}sr-electrician-${STAMP}`, type: 'service' });
  });

  after(async () => {
    await server.close();
    await cleanupAndDisconnect();
  });

  test('a provider needs a listed service or a requested one', async () => {
    const p = await member('provider');
    const none = await saveProfile(p, []);
    assert.equal(none.status, 400);
    assert.match(none.body.errors.categoryIds, /request yours/);

    const tooShort = await saveProfile(p, [], 'ab');
    assert.equal(tooShort.status, 400);
    assert.ok(tooShort.body.errors.requestedService);

    // A name that is already listed (any letter case) is refused with a hint.
    const dup = await saveProfile(p, [], listed.name.toUpperCase());
    assert.equal(dup.status, 400);
    assert.match(dup.body.errors.requestedService, new RegExp(listed.name));
  });

  test('a request with no listed service is saved, the admins are told, and search hides the provider', async () => {
    const p = await member('provider');
    const name = `Solar installer ${STAMP}`;
    const res = await saveProfile(p, [], name);
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(res.body.profile.serviceRequest, { name, status: 'pending', note: '' });
    assert.deepEqual(res.body.profile.categories, []);

    const told = await Notification.findOne({ userId: admin.id, type: 'service_request' }).sort({ createdAt: -1 }).lean();
    assert.match(told.message, new RegExp(name));
    assert.equal(told.link, '/admin/categories');

    // Saving again without the field keeps the request and does not tell the admins twice.
    const before = await Notification.countDocuments({ userId: admin.id, type: 'service_request' });
    assert.equal((await saveProfile(p, [])).status, 200);
    assert.equal((await profileOf(p)).serviceRequest.status, 'pending');
    assert.equal(await Notification.countDocuments({ userId: admin.id, type: 'service_request' }), before);

    // Not in search while it has no listed service.
    const search = await api('GET', `/api/search/providers?lat=${BASE.lat}&lng=${BASE.lng}`);
    assert.equal(search.status, 200);
    assert.ok(!search.body.providers.some((x) => x.name === p.name));

    // The admin queue shows it.
    const queue = await asAdmin('GET', '/api/admin/service-requests');
    assert.equal(queue.status, 200);
    const row = queue.body.requests.find((r) => r.provider.email === p.email);
    assert.equal(row.requestedService, name);
  });

  test('withdrawing needs a listed service, then removes the request', async () => {
    const p = await member('provider');
    assert.equal((await saveProfile(p, [], `Gardener ${STAMP}`)).status, 200);
    assert.equal((await saveProfile(p, [], '')).status, 400); // would leave no service at all
    const ok = await saveProfile(p, [String(listed._id)], '');
    assert.equal(ok.status, 200, ok.text);
    assert.equal(ok.body.profile.serviceRequest, null);
  });

  test('add: the admin creates the service and the provider gets it', async () => {
    const p = await member('provider');
    await saveProfile(p, [], 'solar panel fitting');
    const { _id: profileId } = await profileOf(p);
    const newName = `${TEST_CATEGORY_PREFIX}Solar Installer ${STAMP}`;

    // Only admins may decide.
    assert.equal((await api('PATCH', `/api/admin/service-requests/${profileId}`, { token: p.token, body: { decision: 'reject', note: 'no' } })).status, 403);
    assert.equal((await asAdmin('PATCH', `/api/admin/service-requests/${profileId}`, { decision: 'add' })).status, 400); // name needed

    const res = await asAdmin('PATCH', `/api/admin/service-requests/${profileId}`, { decision: 'add', name: newName, nameUrdu: 'سولر' });
    assert.equal(res.status, 200, res.text);
    assert.equal(res.body.request.status, 'approved');
    const category = await Category.findOne({ name: newName }).lean();
    assert.equal(category.type, 'service');
    assert.equal(category.nameUrdu, 'سولر');

    const profile = await profileOf(p);
    assert.deepEqual(profile.categoryIds.map(String), [String(category._id)]);
    assert.equal(String(profile.serviceRequest.categoryId), String(category._id));

    const told = await Notification.findOne({ userId: p.id, type: 'service_request_result' }).lean();
    assert.match(told.message, /added to your profile/);
    assert.ok(await AdminLog.exists({ adminId: admin.id, action: 'service_request.add', targetId: profileId }));
    assert.ok(await AdminLog.exists({ adminId: admin.id, action: 'category.create', targetId: category._id }));

    // It cannot be decided twice.
    assert.equal((await asAdmin('PATCH', `/api/admin/service-requests/${profileId}`, { decision: 'reject', note: 'late' })).status, 409);
  });

  test('existing: the request is matched to a listed service', async () => {
    const p = await member('provider');
    await saveProfile(p, [], 'bijli wala');
    const { _id: profileId } = await profileOf(p);
    const res = await asAdmin('PATCH', `/api/admin/service-requests/${profileId}`, { decision: 'existing', categoryId: String(listed._id) });
    assert.equal(res.status, 200, res.text);
    const profile = await profileOf(p);
    assert.deepEqual(profile.categoryIds.map(String), [String(listed._id)]);
    const told = await Notification.findOne({ userId: p.id, type: 'service_request_result' }).lean();
    assert.match(told.message, /already listed/);
  });

  test('reject: a note is required and the provider is told why', async () => {
    const p = await member('provider');
    await saveProfile(p, [String(listed._id)], 'something odd');
    const { _id: profileId } = await profileOf(p);
    assert.equal((await asAdmin('PATCH', `/api/admin/service-requests/${profileId}`, { decision: 'reject' })).status, 400);
    const res = await asAdmin('PATCH', `/api/admin/service-requests/${profileId}`, { decision: 'reject', note: 'Not a home service.' });
    assert.equal(res.status, 200, res.text);
    const profile = await profileOf(p);
    assert.equal(profile.serviceRequest.status, 'rejected');
    assert.deepEqual(profile.categoryIds.map(String), [String(listed._id)]); // unchanged
    const told = await Notification.findOne({ userId: p.id, type: 'service_request_result' }).lean();
    assert.match(told.message, /Not a home service/);

    // The provider sees the result and can send a new request.
    const mine = await api('GET', '/api/providers/me', { token: p.token });
    assert.equal(mine.body.profile.serviceRequest.status, 'rejected');
    assert.equal((await saveProfile(p, [String(listed._id)], 'home gardening')).status, 200);
    assert.equal((await profileOf(p)).serviceRequest.status, 'pending');
  });
});
