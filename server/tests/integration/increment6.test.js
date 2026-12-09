// Increment 6 APIs against a real test database: verification and shop queues, report
// moderation, account control and BR-10, hiding content, category merge, statistics,
// retraining with a fake AI service, settings and the action log
// (FR-9.1 to FR-9.6, FR-6.6, AI-3, BR-10, SEC-4, SEC-5, D-68 to D-75).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import {
  User, Category, ProviderProfile, JobRequest, Shop, Review, Report, Notification, AdminLog,
  TrainingSample, ModelVersion,
} from '../../src/models/index.js';
import { toGeoPoint } from '../../src/utils/geo.js';
import { testOutbox } from '../../src/modules/notifications/email.service.js';

const BASE = { lat: 30.045, lng: 72.35 };
const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
  + '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex');
const ALL_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((day) => ({ day, open: '00:00', close: '23:59' }));
const STAMP = Date.now();

describe('Increment 6 admin APIs with database', { skip: dbSkipReason }, () => {
  let server;
  let api;
  let admin;
  let serviceCat;
  let shopCat;

  async function member(role, extra = {}) {
    const data = uniqueUser({ role, ...extra });
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: true });
    const login = await api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    assert.equal(login.status, 200, login.text);
    return { ...data, id: String(user._id), token: login.body.token };
  }

  async function verifiedProvider() {
    const p = await member('provider');
    const profile = await ProviderProfile.create({
      userId: p.id, categoryIds: [serviceCat._id], serviceLocation: toGeoPoint(BASE), serviceRadiusKm: 10,
      verification: { status: 'verified' },
    });
    return { ...p, profileId: String(profile._id) };
  }

  const asAdmin = (method, path, body) => api(method, path, { token: admin.token, ...(body !== undefined && { body }) });
  const lastLog = async (action) => AdminLog.findOne({ adminId: admin.id, action }).sort({ createdAt: -1 }).lean();

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    api = server.api;
    admin = await member('admin');
    serviceCat = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc6-electrician-${STAMP}`, type: 'service' });
    shopCat = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc6-grocery-${STAMP}`, type: 'shop' });
  });

  after(async () => {
    await ModelVersion.deleteMany({ version: /^v2099/ });
    await server.close();
    await cleanupAndDisconnect();
  });

  test('only administrators reach /api/admin (SEC-4)', async () => {
    const user = await member('user');
    assert.equal((await api('GET', '/api/admin/stats')).status, 401);
    for (const path of ['/api/admin/stats', '/api/admin/verifications', '/api/admin/reports', '/api/admin/users', '/api/admin/settings']) {
      assert.equal((await api('GET', path, { token: user.token })).status, 403, path);
    }
    assert.equal((await asAdmin('GET', '/api/admin/stats')).status, 200);
  });

  describe('verification queue (FR-9.1, SEC-5)', () => {
    test('the admin sees the CNIC pictures, rejects with a note, then verifies', async () => {
      const p = await member('provider');
      const profile = await ProviderProfile.create({ userId: p.id, categoryIds: [serviceCat._id], serviceLocation: toGeoPoint(BASE) });
      const upload = async () => {
        const form = new FormData();
        form.append('cnicFront', new Blob([PNG], { type: 'image/png' }), 'front.png');
        form.append('cnicBack', new Blob([PNG], { type: 'image/png' }), 'back.png');
        return api('POST', '/api/providers/me/verification', { token: p.token, form });
      };
      assert.equal((await upload()).status, 202);

      const queue = await asAdmin('GET', '/api/admin/verifications');
      const row = queue.body.providers.find((x) => x.profileId === String(profile._id));
      assert.ok(row, 'the provider is in the queue');
      assert.equal(row.name, p.name);
      assert.deepEqual(row.services, [serviceCat.name]);
      assert.equal(JSON.stringify(row).includes('cnic'), false, 'no CNIC path in the list');

      const front = await asAdmin('GET', `/api/admin/verifications/${profile._id}/cnic/front`);
      assert.equal(front.status, 200);
      assert.equal(front.headers.get('content-type'), 'image/png');
      assert.equal(front.headers.get('cache-control'), 'no-store');
      assert.equal((await api('GET', `/api/admin/verifications/${profile._id}/cnic/front`, { token: p.token })).status, 403);
      assert.equal((await asAdmin('GET', `/api/admin/verifications/${profile._id}/cnic/side`)).status, 400);

      const noNote = await asAdmin('PATCH', `/api/admin/verifications/${profile._id}`, { decision: 'reject' });
      assert.equal(noNote.status, 400);
      assert.ok(noNote.body.errors.note);

      testOutbox.length = 0;
      const rejected = await asAdmin('PATCH', `/api/admin/verifications/${profile._id}`, { decision: 'reject', note: 'The picture is blurred.' });
      assert.equal(rejected.status, 200, rejected.text);
      assert.equal(rejected.body.verification.status, 'rejected');
      assert.equal(testOutbox.length, 1, 'the provider is emailed');
      assert.match(testOutbox[0].text, /blurred/);
      const own = await api('GET', '/api/providers/me', { token: p.token });
      assert.equal(own.body.profile.verification.note, 'The picture is blurred.');
      assert.equal((await asAdmin('PATCH', `/api/admin/verifications/${profile._id}`, { decision: 'approve' })).status, 409, 'not pending any more');
      assert.equal((await lastLog('provider.reject')).reason, 'The picture is blurred.');

      assert.equal((await upload()).status, 202, 'a rejected provider uploads clearer pictures');
      const approved = await asAdmin('PATCH', `/api/admin/verifications/${profile._id}`, { decision: 'approve' });
      assert.equal(approved.body.verification.status, 'verified');
      const saved = await ProviderProfile.findById(profile._id).lean();
      assert.equal(String(saved.verification.reviewedBy), admin.id);
      assert.ok(await Notification.exists({ userId: p.id, type: 'verification_result' }));
    });
  });

  describe('shop approval (FR-9.2, Figure 4.17)', () => {
    test('approve, suspend and restore change what the public sees; the owner is told', async () => {
      const owner = await member('shop_owner');
      const created = await api('POST', '/api/shops', {
        token: owner.token,
        body: { name: 'Admin Test Store', categoryId: String(shopCat._id), address: 'Club Road', location: BASE, phone: '03001234567', timings: ALL_WEEK },
      });
      assert.equal(created.status, 201, created.text);
      const id = created.body.shop.id;

      const queue = await asAdmin('GET', '/api/admin/shops');
      const row = queue.body.shops.find((s) => s.id === id);
      assert.equal(row.owner.name, owner.name);
      assert.equal(row.category.name, shopCat.name);

      assert.equal((await asAdmin('PATCH', `/api/admin/shops/${id}`, { action: 'reject' })).status, 400, 'a note is needed');
      assert.equal((await asAdmin('PATCH', `/api/admin/shops/${id}`, { action: 'suspend', note: 'Fake shop' })).status, 409, 'a pending shop cannot be suspended');

      testOutbox.length = 0;
      assert.equal((await asAdmin('PATCH', `/api/admin/shops/${id}`, { action: 'approve' })).body.shop.status, 'approved');
      assert.equal(testOutbox.length, 1);
      assert.equal((await api('GET', `/api/shops/${id}`)).status, 200);

      assert.equal((await asAdmin('PATCH', `/api/admin/shops/${id}`, { action: 'suspend', note: 'Wrong address reported' })).status, 200);
      assert.equal((await api('GET', `/api/shops/${id}`)).status, 404, 'hidden from the public');
      assert.equal((await api('GET', '/api/shops/mine', { token: owner.token })).body.shop.reviewNote, 'Wrong address reported');

      assert.equal((await asAdmin('PATCH', `/api/admin/shops/${id}`, { action: 'restore' })).status, 200);
      assert.equal((await api('GET', `/api/shops/${id}`)).status, 200);
      assert.ok(await lastLog('shop.restore'));
      assert.equal(await Notification.countDocuments({ userId: owner.id, type: 'shop_result' }), 3);
    });
  });

  describe('moderation (FR-9.3, BR-10, D-70 to D-72)', () => {
    let customer;
    let provider;
    let reviewId;

    before(async () => {
      customer = await member('user');
      provider = await verifiedProvider();
      // A confirmed job and a review of it (made directly: the review rules are tested in Increment 5)
      const job = await JobRequest.create({
        customerId: customer.id, categoryId: serviceCat._id, description: 'Fan wiring repaired at home', location: toGeoPoint(BASE),
        status: 'Completed', assignedProviderId: provider.id, confirmedAt: new Date(),
      });
      const review = await Review.create({ reviewerId: customer.id, targetType: 'provider', providerId: provider.id, jobId: job._id, rating: 1, comment: 'Rude and late' });
      reviewId = String(review._id);
      await ProviderProfile.updateOne({ userId: provider.id }, { $set: { ratingAvg: 1, ratingCount: 1 } });
    });

    test('a report is listed with the content, then dismissed', async () => {
      const reporter = await member('user');
      const sent = await api('POST', '/api/reports', { token: reporter.token, body: { targetType: 'review', targetId: reviewId, reason: 'Fake review' } });
      assert.equal(sent.status, 201);
      const list = await asAdmin('GET', '/api/admin/reports');
      const row = list.body.reports.find((r) => r.id === sent.body.report.id);
      assert.equal(row.content.text, 'Rude and late');
      assert.equal(row.owner.name, customer.name);
      assert.equal(row.reporter.name, reporter.name);
      assert.equal(row.owner.upheldReports, 0);

      const dismissed = await asAdmin('PATCH', `/api/admin/reports/${row.id}`, { action: 'dismiss', reason: 'The review is honest.' });
      assert.equal(dismissed.body.report.status, 'dismissed');
      assert.equal((await asAdmin('PATCH', `/api/admin/reports/${row.id}`, { action: 'dismiss', reason: 'Again' })).status, 409);
      assert.equal((await Review.findById(reviewId).lean()).status, 'visible');
    });

    test('hiding a reported review removes it from the list and the rating; it can be restored', async () => {
      const reporter = await member('user');
      const sent = await api('POST', '/api/reports', { token: reporter.token, body: { targetType: 'review', targetId: reviewId, reason: 'Abusive' } });
      const hidden = await asAdmin('PATCH', `/api/admin/reports/${sent.body.report.id}`, { action: 'hide', reason: 'Insulting words.' });
      assert.equal(hidden.status, 200, hidden.text);
      assert.equal(hidden.body.report.status, 'upheld');
      const pub = await api('GET', `/api/reviews?providerId=${provider.profileId}`);
      assert.equal(pub.body.reviews.length, 0);
      assert.equal((await ProviderProfile.findOne({ userId: provider.id }).lean()).ratingCount, 0);

      const restored = await asAdmin('PATCH', `/api/admin/content/review/${reviewId}`, { action: 'restore', reason: 'Checked again.' });
      assert.equal(restored.status, 200);
      assert.equal((await ProviderProfile.findOne({ userId: provider.id }).lean()).ratingCount, 1);
      assert.equal((await asAdmin('PATCH', `/api/admin/content/review/${reviewId}`, { action: 'restore', reason: 'Twice' })).status, 409);
    });

    test('a profile cannot be "hidden": the report stays open', async () => {
      const reporter = await member('user');
      const sent = await api('POST', '/api/reports', { token: reporter.token, body: { targetType: 'profile', targetId: provider.profileId, reason: 'Fake profile' } });
      const res = await asAdmin('PATCH', `/api/admin/reports/${sent.body.report.id}`, { action: 'hide', reason: 'Fake' });
      assert.equal(res.status, 400);
      assert.equal((await Report.findById(sent.body.report.id).lean()).status, 'open');
    });

    test('a warning is a notification and an email, logged (D-71)', async () => {
      const reporter = await member('user');
      const sent = await api('POST', '/api/reports', { token: reporter.token, body: { targetType: 'profile', targetId: provider.profileId, reason: 'Asked for extra money' } });
      testOutbox.length = 0;
      const res = await asAdmin('PATCH', `/api/admin/reports/${sent.body.report.id}`, { action: 'warn', reason: 'Do not ask for money outside the agreed price.' });
      assert.equal(res.status, 200, res.text);
      assert.ok(await Notification.exists({ userId: provider.id, type: 'account_warning' }));
      assert.equal(testOutbox.length, 1);
      assert.equal((await User.findById(provider.id).lean()).status, 'active');
      assert.ok(await lastLog('user.warn'));
    });

    test('three upheld reports in 30 days suspend the account automatically (BR-10)', async () => {
      const target = await verifiedProvider();
      const before = (await User.findById(target.id).lean()).tokenVersion;
      let last;
      for (let i = 0; i < 3; i += 1) {
        const reporter = await member('user');
        const sent = await api('POST', '/api/reports', { token: reporter.token, body: { targetType: 'profile', targetId: target.profileId, reason: `Problem ${i}` } });
        last = await asAdmin('PATCH', `/api/admin/reports/${sent.body.report.id}`, { action: 'warn', reason: `Warning number ${i + 1}` });
        assert.equal(last.status, 200, last.text);
        assert.equal(last.body.report.autoSuspended, i === 2);
      }
      const after = await User.findById(target.id).lean();
      assert.equal(after.status, 'suspended');
      assert.equal(after.tokenVersion, before + 1);
      assert.equal((await api('GET', '/api/providers/me', { token: target.token })).status, 401, 'sessions ended');
      assert.match((await lastLog('user.auto_suspend')).reason, /3 upheld reports/);
    });
  });

  describe('account control (FR-9.3, D-72)', () => {
    test('suspend ends sessions and tells the other party of an active job; reinstate and block', async () => {
      const customer = await member('user');
      const provider = await verifiedProvider();
      await JobRequest.create({
        customerId: customer.id, categoryId: serviceCat._id, description: 'Install a new ceiling fan', location: toGeoPoint(BASE),
        status: 'Assigned', assignedProviderId: provider.id,
      });

      const list = await asAdmin('GET', `/api/admin/users?role=provider&q=${encodeURIComponent(provider.email)}`);
      assert.equal(list.body.users.length, 1);
      assert.equal(list.body.users[0].email, provider.email);

      assert.equal((await asAdmin('PATCH', `/api/admin/users/${provider.id}`, { action: 'suspend' })).status, 400, 'a reason is needed');
      const suspended = await asAdmin('PATCH', `/api/admin/users/${provider.id}`, { action: 'suspend', reason: 'Under review.' });
      assert.equal(suspended.body.user.status, 'suspended');
      assert.equal((await api('GET', '/api/providers/me', { token: provider.token })).status, 401);
      assert.ok(await Notification.exists({ userId: customer.id, type: 'party_suspended' }), 'the customer is told');

      assert.equal((await asAdmin('PATCH', `/api/admin/users/${provider.id}`, { action: 'suspend', reason: 'Again' })).status, 409);
      assert.equal((await asAdmin('PATCH', `/api/admin/users/${provider.id}`, { action: 'reinstate', reason: 'Cleared.' })).body.user.status, 'active');
      assert.equal((await asAdmin('PATCH', `/api/admin/users/${provider.id}`, { action: 'reinstate', reason: 'Again' })).status, 409);
      assert.equal((await asAdmin('PATCH', `/api/admin/users/${provider.id}`, { action: 'block', reason: 'Fraud confirmed.' })).body.user.status, 'blocked');
      assert.equal((await asAdmin('PATCH', `/api/admin/users/${admin.id}`, { action: 'suspend', reason: 'Test' })).status, 403, 'admins are never changed');
    });

    test('a hidden job leaves the provider feed and takes no offers; the owner sees it marked (D-70)', async () => {
      const customer = await member('user');
      const provider = await verifiedProvider();
      const posted = await api('POST', '/api/jobs', {
        token: customer.token,
        body: { categoryId: String(serviceCat._id), description: 'Main switch board is sparking', lat: BASE.lat, lng: BASE.lng },
      });
      const jobId = posted.body.job.id;
      const feed = async () => (await api('GET', '/api/jobs/matching', { token: provider.token })).body.jobs.map((j) => j.id);
      assert.ok((await feed()).includes(jobId));

      assert.equal((await asAdmin('PATCH', `/api/admin/content/job/${jobId}`, { action: 'hide', reason: 'Spam' })).status, 200);
      assert.equal((await feed()).includes(jobId), false);
      assert.equal((await api('POST', `/api/jobs/${jobId}/offers`, { token: provider.token, body: { price: 500, estimatedTime: '1 hour' } })).status, 409);
      assert.equal((await api('GET', `/api/jobs/${jobId}`, { token: customer.token })).body.job.hidden, true);
      assert.equal((await api('GET', `/api/jobs/${jobId}/recommendations`, { token: customer.token })).status, 409);
    });
  });

  test('category merge moves jobs, providers, shops and samples (FR-9.4, D-68)', async () => {
    const a = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc6-a-${STAMP}`, type: 'service' });
    const b = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc6-b-${STAMP}`, type: 'service' });
    const c = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc6-c-${STAMP}`, type: 'service', relatedIds: [a._id] });
    const customer = await member('user');
    const provider = await member('provider');
    await ProviderProfile.create({ userId: provider.id, categoryIds: [a._id, b._id] });
    const job = await JobRequest.create({ customerId: customer.id, categoryId: a._id, description: 'Some job for category A', location: toGeoPoint(BASE) });
    await TrainingSample.create({ text: 'sample for a', categoryId: a._id, source: 'user' });

    assert.equal((await asAdmin('POST', `/api/admin/categories/${a._id}/merge`, { targetId: String(a._id), reason: 'Same' })).status, 400);
    assert.equal((await asAdmin('POST', `/api/admin/categories/${a._id}/merge`, { targetId: String(shopCat._id), reason: 'Different type' })).status, 400);

    const res = await asAdmin('POST', `/api/admin/categories/${a._id}/merge`, { targetId: String(b._id), reason: 'Duplicate service' });
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(res.body.merged.moved, { jobs: 1, shops: 0, trainingSamples: 1, providers: 1 });
    assert.equal(String((await JobRequest.findById(job._id).lean()).categoryId), String(b._id));
    assert.deepEqual((await ProviderProfile.findOne({ userId: provider.id }).lean()).categoryIds.map(String), [String(b._id)]);
    assert.equal(await TrainingSample.countDocuments({ categoryId: b._id }), 1);
    assert.deepEqual((await Category.findById(c._id).lean()).relatedIds.map(String), [String(b._id)]);
    const merged = await Category.findById(a._id).lean();
    assert.equal(merged.isActive, false);
    assert.equal(String(merged.mergedInto), String(b._id));
    assert.equal((await asAdmin('POST', `/api/admin/categories/${a._id}/merge`, { targetId: String(b._id), reason: 'Again' })).status, 409);
  });

  test('statistics (FR-9.5, D-74)', async () => {
    const res = await asAdmin('GET', '/api/admin/stats');
    assert.equal(res.status, 200);
    const { stats } = res.body;
    assert.ok(stats.members.admin.total >= 1);
    assert.ok(stats.jobs.total >= 1);
    assert.ok(stats.jobs.byCategory.some((r) => r.name === serviceCat.name));
    assert.ok(Array.isArray(stats.jobs.byArea));
    assert.ok(stats.topProviders.length <= 10);
    assert.equal(typeof stats.activeShops, 'number');
    assert.deepEqual(Object.keys(stats.queues).sort(), ['reports', 'shops', 'verifications']);
  });

  test('settings: the weights must add up to 1; changes are logged (AI-3, D-75)', async () => {
    const current = (await asAdmin('GET', '/api/admin/settings')).body.settings;
    assert.equal(typeof current.weights.w1, 'number');
    const bad = await asAdmin('POST', '/api/admin/settings', { weights: { w1: 0.5, w2: 0.5, w3: 0.5, w4: 0, w5: 0 } });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.weights);
    assert.equal((await asAdmin('POST', '/api/admin/settings', { reportWindowDays: 0 })).status, 400);

    const saved = await asAdmin('POST', '/api/admin/settings', { weights: current.weights, reportWindowDays: 31, reason: 'Test change' });
    assert.equal(saved.status, 200, saved.text);
    assert.equal(saved.body.settings.reportWindowDays, 31);
    assert.match((await lastLog('settings.update')).reason, /weights, reportWindowDays — Test change/);
    await asAdmin('POST', '/api/admin/settings', { reportWindowDays: current.reportWindowDays }); // put it back
  });

  describe('retraining with a fake AI service (FR-6.6, D-73)', () => {
    let fake;
    let savedUrl;

    before(async () => {
      fake = { requests: [], reply: () => ({ status: 500, body: {} }) };
      const s = http.createServer((req, res) => {
        let raw = '';
        req.on('data', (c) => { raw += c; });
        req.on('end', () => {
          fake.requests.push({ path: req.url, key: req.headers['x-api-key'], body: JSON.parse(raw || '{}') });
          const { status, body } = fake.reply(req.url);
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(body));
        });
      });
      await new Promise((r) => s.listen(0, '127.0.0.1', r));
      fake.server = s;
      savedUrl = process.env.AI_SERVICE_URL;
      process.env.AI_SERVICE_URL = `http://127.0.0.1:${s.address().port}`;
      await TrainingSample.create({ text: 'bijli ka masla hai', categoryId: serviceCat._id, source: 'user' });
    });

    after(async () => {
      process.env.AI_SERVICE_URL = savedUrl;
      fake.server.closeAllConnections();
      await new Promise((r) => fake.server.close(r));
    });

    const metrics = (accuracy) => ({ accuracy, macroF1: 0.6, top3Accuracy: 0.9, sampleCount: 301, testCount: 61 });

    test('a better model is recorded and marked active, with the old one', async () => {
      fake.reply = () => ({
        status: 200,
        body: { version: 'v20990101-000002', metrics: metrics(0.7), activated: true, previous: { version: 'v20990101-000001', metrics: metrics(0.65) }, skippedLabels: [] },
      });
      const res = await asAdmin('POST', '/api/admin/model/retrain');
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.result.activated, true);
      const sent = fake.requests.at(-1);
      assert.equal(sent.path, '/retrain');
      assert.equal(sent.key, 'test-ai-key');
      assert.ok(sent.body.samples.some((s) => s.text === 'bijli ka masla hai' && s.label === serviceCat.name), 'samples go with their category name');

      const versions = (await asAdmin('GET', '/api/admin/model')).body.versions.filter((v) => v.version.startsWith('v2099'));
      assert.deepEqual(versions.map((v) => [v.version, v.isActive]), [['v20990101-000002', true], ['v20990101-000001', false]]);
      assert.ok(await lastLog('model.retrain'));
    });

    test('a model that is not better is recorded but the active one stays', async () => {
      fake.reply = () => ({
        status: 200,
        body: { version: 'v20990101-000003', metrics: metrics(0.6), activated: false, previous: { version: 'v20990101-000002', metrics: metrics(0.7) } },
      });
      const res = await asAdmin('POST', '/api/admin/model/retrain');
      assert.equal(res.body.result.activated, false);
      const active = await ModelVersion.find({ version: /^v2099/, isActive: true }).lean();
      assert.deepEqual(active.map((v) => v.version), ['v20990101-000002']);
    });

    test('the AI service failing gives 503', async () => {
      fake.reply = () => ({ status: 500, body: {} });
      assert.equal((await asAdmin('POST', '/api/admin/model/retrain')).status, 503);
    });
  });

  test('the action log lists what the admin did, newest first (FR-9.6)', async () => {
    const res = await asAdmin('GET', '/api/admin/logs');
    assert.equal(res.status, 200);
    const mine = res.body.logs.filter((l) => l.admin === admin.name);
    assert.ok(mine.length >= 10);
    const times = mine.map((l) => new Date(l.at).getTime());
    assert.deepEqual(times, [...times].sort((x, y) => y - x));
  });
});
