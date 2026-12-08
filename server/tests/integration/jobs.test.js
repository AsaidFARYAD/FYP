// Increment 3 APIs against a real test database: jobs, offers, hiring, direct
// requests, status changes, notifications and the scheduler tasks
// (FR-3.1 to FR-3.8, FR-4.1 to FR-4.3, FR-8.1, BR-1, BR-4 to BR-7, UC-08, D-37 to D-46).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import { User, Category, ProviderProfile, JobRequest, Notification } from '../../src/models/index.js';
import { toGeoPoint } from '../../src/utils/geo.js';
import { expireOpenJobs, autoConfirmJobs, timeOutDirectRequests } from '../../src/modules/scheduler/jobTasks.js';

// Vehari, and points north of it. 0.01 degrees of latitude is about 1.1 km.
const BASE = { lat: 30.045, lng: 72.35 };
const north = (km) => ({ lat: BASE.lat + km / 111.2, lng: BASE.lng });
const HOUR = 60 * 60 * 1000;

describe('Increment 3 APIs with database', { skip: dbSkipReason }, () => {
  let server;
  let wiring;
  let customer; // posts jobs
  let otherUser; // a second customer
  let near; // verified provider at the job location
  let near2; // verified provider 3 km away
  let far; // verified provider 40 km away
  let unverified; // provider at the job location, not verified

  async function member(role, overrides = {}) {
    const data = uniqueUser({ role, ...overrides });
    const user = await User.create({
      ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: overrides.emailVerified ?? true,
    });
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    return { ...data, id: String(user._id), token: login.body.token };
  }

  async function provider(point, status = 'verified') {
    const p = await member('provider');
    const profile = await ProviderProfile.create({
      userId: p.id, categoryIds: [wiring._id], serviceLocation: toGeoPoint(point), serviceRadiusKm: 10,
      verification: { status },
    });
    return { ...p, profileId: String(profile._id) };
  }

  const jobBody = (overrides = {}) => ({
    categoryId: String(wiring._id),
    description: 'Ceiling fan is not working, please repair it',
    lat: BASE.lat, lng: BASE.lng,
    address: 'House 12, Block C',
    budgetMin: 500, budgetMax: 1500,
    ...overrides,
  });
  const postJob = async (who = customer, overrides) => {
    const res = await server.api('POST', '/api/jobs', { token: who.token, body: jobBody(overrides) });
    assert.equal(res.status, 201, res.text);
    return res.body.job;
  };
  const getJob = (who, id) => server.api('GET', `/api/jobs/${id}`, { token: who.token });
  const offer = (who, jobId, body = { price: 1000, estimatedTime: '2 hours' }) =>
    server.api('POST', `/api/jobs/${jobId}/offers`, { token: who.token, body });
  const status = (who, jobId, body) => server.api('PATCH', `/api/jobs/${jobId}/status`, { token: who.token, body });
  const direct = (who, jobId, body) => server.api('PATCH', `/api/jobs/${jobId}/direct-request`, { token: who.token, body });
  const notificationsOf = (who) => Notification.find({ userId: who.id }).lean();
  const profileOf = (who) => ProviderProfile.findOne({ userId: who.id }).lean();

  // A job that has gone through Open -> Assigned with `who` hired by an offer.
  async function assignedJob(who = near) {
    const job = await postJob();
    const sent = await offer(who, job.id);
    const accepted = await server.api('PATCH', `/api/offers/${sent.body.offer.id}/accept`, { token: customer.token });
    assert.equal(accepted.status, 200, accepted.text);
    return accepted.body.job;
  }

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    wiring = await Category.create({ name: `${TEST_CATEGORY_PREFIX}jobs-wiring-${Date.now()}`, type: 'service' });
    customer = await member('user');
    otherUser = await member('user');
    near = await provider(BASE);
    near2 = await provider(north(3));
    far = await provider(north(40));
    unverified = await provider(BASE, 'unverified');
  });

  after(async () => {
    await server.close();
    await cleanupAndDisconnect();
  });

  describe('posting a job (FR-3.1)', () => {
    test('only a signed-in user with a verified email can post', async () => {
      assert.equal((await server.api('POST', '/api/jobs', { body: jobBody() })).status, 401);
      assert.equal((await server.api('POST', '/api/jobs', { token: near.token, body: jobBody() })).status, 403);
      const unconfirmed = await member('user', { emailVerified: false });
      assert.equal((await server.api('POST', '/api/jobs', { token: unconfirmed.token, body: jobBody() })).status, 403);
    });

    test('invalid jobs are refused with field errors', async () => {
      const res = await server.api('POST', '/api/jobs', { token: customer.token, body: { description: 'short' } });
      assert.equal(res.status, 400);
      for (const field of ['categoryId', 'description', 'lat', 'lng']) assert.ok(res.body.errors[field], field);

      const past = await server.api('POST', '/api/jobs', {
        token: customer.token, body: jobBody({ preferredAt: '2020-01-01T10:00:00Z', budgetMin: 2000, budgetMax: 100 }),
      });
      assert.equal(past.status, 400);
      assert.ok(past.body.errors.preferredAt);
      assert.ok(past.body.errors.budgetMax);
    });

    test('a valid job is saved as Open with a 7-day expiry (BR-5)', async () => {
      const job = await postJob();
      assert.equal(job.status, 'Open');
      assert.equal(job.visibility, 'public');
      assert.equal(job.isOwner, true);
      assert.equal(job.address, 'House 12, Block C');
      assert.equal(job.statusHistory.length, 1);
      const days = (new Date(job.expiresAt) - new Date(job.createdAt)) / (24 * HOUR);
      assert.ok(Math.abs(days - 7) < 0.01, `expiry after ${days} days`);
    });

    test('photos are accepted with the form, at most 3', async () => {
      const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
        + '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex');
      const form = new FormData();
      for (const [k, v] of Object.entries(jobBody())) form.append(k, String(v));
      form.append('photos', new Blob([png], { type: 'image/png' }), 'a.png');
      const res = await server.api('POST', '/api/jobs', { token: customer.token, form });
      assert.equal(res.status, 201, res.text);
      assert.match(res.body.job.photos[0], /^\/uploads\/jobs\/[a-f0-9]{32}\.png$/);

      const tooMany = new FormData();
      for (const [k, v] of Object.entries(jobBody())) tooMany.append(k, String(v));
      for (let i = 0; i < 4; i += 1) tooMany.append('photos', new Blob([png], { type: 'image/png' }), `${i}.png`);
      assert.equal((await server.api('POST', '/api/jobs', { token: customer.token, form: tooMany })).status, 400);
    });
  });

  describe('matching jobs and notifications (FR-4.1, FR-8.1)', () => {
    test('a public job notifies verified providers whose radius reaches it, and no one else', async () => {
      const job = await postJob();
      const told = async (who) => (await notificationsOf(who)).some((n) => n.type === 'job_match' && n.link.endsWith(job.id));
      assert.equal(await told(near), true);
      assert.equal(await told(near2), true);
      assert.equal(await told(far), false);
      assert.equal(await told(unverified), false);
    });

    test('the matching list shows nearby open jobs, newest first, with the distance', async () => {
      const job = await postJob();
      const res = await server.api('GET', '/api/jobs/matching', { token: near2.token });
      assert.equal(res.status, 200);
      assert.equal(res.body.jobs[0].id, job.id);
      assert.equal(res.body.jobs[0].distanceKm, 3);
      assert.equal(res.body.jobs[0].myOffer, null);
      const farList = await server.api('GET', '/api/jobs/matching', { token: far.token });
      assert.ok(!farList.body.jobs.some((j) => j.id === job.id));
      assert.equal((await server.api('GET', '/api/jobs/matching', { token: customer.token })).status, 403);
    });

    test('a provider deciding on an offer does not see the address, phone or history', async () => {
      const job = await postJob();
      const res = await getJob(near, job.id);
      assert.equal(res.status, 200);
      assert.equal(res.body.job.address, undefined);
      assert.equal(res.body.job.location, undefined);
      assert.equal(res.body.job.statusHistory, undefined);
      assert.equal(res.body.job.customer.phone, undefined);
      assert.equal((await getJob(otherUser, job.id)).status, 404); // another customer's job
    });

    test('notifications can be listed and marked read, only by their owner', async () => {
      const list = await server.api('GET', '/api/notifications', { token: near.token });
      assert.equal(list.status, 200);
      assert.ok(list.body.unreadCount > 0);
      const first = list.body.notifications[0];
      assert.equal((await server.api('PATCH', `/api/notifications/${first.id}/read`, { token: near2.token })).status, 404);
      assert.equal((await server.api('PATCH', `/api/notifications/${first.id}/read`, { token: near.token })).status, 200);
      await server.api('PATCH', '/api/notifications/read-all', { token: near.token });
      const after = await server.api('GET', '/api/notifications', { token: near.token });
      assert.equal(after.body.unreadCount, 0);
    });
  });

  describe('offers (FR-3.2, FR-3.3, BR-1, BR-7)', () => {
    test('unverified providers and providers outside their area cannot send offers', async () => {
      const job = await postJob();
      assert.equal((await offer(unverified, job.id)).status, 403);
      assert.equal((await offer(far, job.id)).status, 403);
      const bad = await offer(near, job.id, { price: -1 });
      assert.equal(bad.status, 400);
      assert.ok(bad.body.errors.price);
      assert.ok(bad.body.errors.estimatedTime);
    });

    test('one offer per provider: sending again edits it; the owner compares all offers', async () => {
      const job = await postJob();
      const first = await offer(near, job.id);
      assert.equal(first.status, 201);
      const edited = await offer(near, job.id, { price: 900, estimatedTime: '1 hour', message: 'Can come today' });
      assert.equal(edited.status, 200);
      assert.equal(edited.body.offer.id, first.body.offer.id);
      await offer(near2, job.id, { price: 1200, estimatedTime: '3 hours' });

      const all = await server.api('GET', `/api/jobs/${job.id}/offers`, { token: customer.token });
      assert.equal(all.body.offers.length, 2);
      const mine = all.body.offers.find((o) => o.id === first.body.offer.id);
      assert.equal(mine.price, 900);
      assert.equal(mine.provider.verified, true);
      assert.equal(mine.provider.distanceKm, 0);

      const own = await server.api('GET', `/api/jobs/${job.id}/offers`, { token: near2.token });
      assert.equal(own.body.offers.length, 1);
      assert.equal(own.body.offers[0].price, 1200);
      assert.ok((await notificationsOf(customer)).some((n) => n.type === 'offer_received'));
    });
  });

  describe('hiring by accepting an offer (FR-3.4, FR-3.6, BR-4)', () => {
    test('accepting assigns the job, closes the other offers and shares phone numbers', async () => {
      const job = await postJob();
      const a = await offer(near, job.id);
      const b = await offer(near2, job.id);
      const before = await profileOf(near);

      assert.equal((await server.api('PATCH', `/api/offers/${a.body.offer.id}/accept`, { token: otherUser.token })).status, 404);
      const res = await server.api('PATCH', `/api/offers/${a.body.offer.id}/accept`, { token: customer.token });
      assert.equal(res.status, 200);
      assert.equal(res.body.job.status, 'Assigned');
      assert.equal(res.body.job.hiredBy, 'offer');
      assert.equal(res.body.job.provider.phone, near.phone);

      const providerView = await getJob(near, job.id);
      assert.equal(providerView.body.job.customer.phone, customer.phone);
      assert.equal(providerView.body.job.address, 'House 12, Block C');

      assert.equal((await profileOf(near)).acceptedJobs, before.acceptedJobs + 1);
      const loser = await server.api('GET', `/api/jobs/${job.id}/offers`, { token: near2.token });
      assert.equal(loser.body.offers[0].status, 'rejected');
      assert.equal((await getJob(near2, job.id)).body.job.customer.phone, undefined);

      // Only one offer can win, and offers are closed now.
      assert.equal((await server.api('PATCH', `/api/offers/${b.body.offer.id}/accept`, { token: customer.token })).status, 409);
      assert.equal((await offer(near, job.id)).status, 409);
    });
  });

  describe('status changes (FR-3.5, FR-4.3, BR-6)', () => {
    test('only allowed moves, by the right party, in the right order', async () => {
      const job = await assignedJob();
      assert.equal((await status(customer, job.id, { action: 'start' })).status, 403);
      assert.equal((await status(near, job.id, { action: 'complete', finalPrice: 1000 })).status, 409);
      assert.equal((await status(near2, job.id, { action: 'start' })).status, 404);
      assert.equal((await status(near, job.id, { action: 'fly' })).status, 400);

      const started = await status(near, job.id, { action: 'start' });
      assert.equal(started.body.job.status, 'InProgress');
      assert.equal((await status(customer, job.id, { action: 'cancel', reason: 'Too late' })).status, 409);
      assert.equal((await status(near, job.id, { action: 'complete' })).status, 400);

      const done = await status(near, job.id, { action: 'complete', finalPrice: 1100 });
      assert.equal(done.body.job.status, 'Completed');
      assert.equal(done.body.job.finalPrice, 1100);

      const before = await profileOf(near);
      assert.equal((await status(near, job.id, { action: 'confirm' })).status, 403);
      const confirmed = await status(customer, job.id, { action: 'confirm' });
      assert.ok(confirmed.body.job.confirmedAt);
      assert.equal((await profileOf(near)).completedJobs, before.completedJobs + 1);
      assert.equal((await status(customer, job.id, { action: 'confirm' })).status, 409);

      const history = confirmed.body.job.statusHistory.map((h) => h.status);
      assert.deepEqual(history, ['Open', 'Assigned', 'InProgress', 'Completed', 'Completed']);
    });
  });

  describe('cancellation (FR-3.7, BR-4, D-44)', () => {
    test('a reason is required', async () => {
      const job = await postJob();
      const res = await status(customer, job.id, { action: 'cancel' });
      assert.equal(res.status, 400);
      assert.ok(res.body.errors.reason);
    });

    test('cancelling an open job closes its offers', async () => {
      const job = await postJob();
      await offer(near, job.id);
      const res = await status(customer, job.id, { action: 'cancel', reason: 'Fixed it myself' });
      assert.equal(res.body.job.status, 'Cancelled');
      const mine = await server.api('GET', `/api/jobs/${job.id}/offers`, { token: near.token });
      assert.equal(mine.body.offers[0].status, 'rejected');
    });

    test('a customer cancellation does not lower reliability; a provider cancellation does', async () => {
      const before = await profileOf(near);
      const byCustomer = await assignedJob(near);
      await status(customer, byCustomer.id, { action: 'cancel', reason: 'Plans changed' });
      const afterCustomer = await profileOf(near);
      assert.equal(afterCustomer.acceptedJobs, before.acceptedJobs);

      const byProvider = await assignedJob(near);
      const res = await status(near, byProvider.id, { action: 'cancel', reason: 'I am ill' });
      assert.equal(res.body.job.status, 'Cancelled');
      assert.equal(res.body.job.cancellation.by, 'provider');
      const afterProvider = await profileOf(near);
      assert.equal(afterProvider.acceptedJobs, before.acceptedJobs + 1);
      assert.equal(afterProvider.providerCancellations, before.providerCancellations + 1);
      assert.ok((await notificationsOf(customer)).some((n) => n.type === 'job_cancelled'));
    });
  });

  describe('direct requests (FR-3.4, UC-08, D-39, D-40)', () => {
    test('a direct job is seen only by the chosen provider, who can decline', async () => {
      const job = await postJob(customer, { visibility: 'direct' });
      assert.ok(!(await notificationsOf(near2)).some((n) => n.link?.endsWith(job.id))); // no matching notice
      const matching = await server.api('GET', '/api/jobs/matching', { token: near2.token });
      assert.ok(!matching.body.jobs.some((j) => j.id === job.id));
      assert.equal((await offer(near2, job.id)).status, 409);

      const sent = await server.api('POST', `/api/jobs/${job.id}/direct-request`, { token: customer.token, body: { profileId: near2.profileId } });
      assert.equal(sent.status, 200);
      assert.ok(sent.body.job.directRequest.requestedAt);
      assert.equal((await getJob(near2, job.id)).status, 200);
      assert.equal((await getJob(near, job.id)).status, 404);
      const list = await server.api('GET', '/api/jobs', { token: near2.token });
      assert.ok(list.body.directRequests.some((j) => j.id === job.id));

      // One request at a time; cannot be made public while waiting.
      assert.equal((await server.api('POST', `/api/jobs/${job.id}/direct-request`, { token: customer.token, body: { profileId: near.profileId } })).status, 409);
      assert.equal((await direct(customer, job.id, { action: 'makePublic' })).status, 409);
      assert.equal((await direct(near, job.id, { action: 'accept' })).status, 409);

      assert.equal((await direct(near2, job.id, { action: 'decline' })).status, 200);
      const after = await getJob(customer, job.id);
      assert.equal(after.body.job.status, 'Open');
      assert.equal(after.body.job.directRequest, undefined);
      assert.ok((await notificationsOf(customer)).some((n) => n.type === 'direct_declined'));

      // D-39: the customer makes it public; matching providers are told.
      const pub = await direct(customer, job.id, { action: 'makePublic' });
      assert.equal(pub.body.job.visibility, 'public');
      assert.ok((await notificationsOf(near)).some((n) => n.type === 'job_match' && n.link.endsWith(job.id)));
    });

    test('accepting a direct request assigns the job without an offer', async () => {
      const job = await postJob(customer, { visibility: 'direct' });
      await server.api('POST', `/api/jobs/${job.id}/direct-request`, { token: customer.token, body: { profileId: near.profileId } });
      const res = await direct(near, job.id, { action: 'accept' });
      assert.equal(res.status, 200);
      assert.equal(res.body.job.status, 'Assigned');
      assert.equal(res.body.job.hiredBy, 'direct');
      assert.equal(res.body.job.customer.phone, customer.phone);
      const stored = await JobRequest.findById(job.id).lean();
      assert.equal(stored.acceptedOfferId, undefined);
      assert.equal(stored.directProviderId, undefined);
    });

    test('a customer cannot send a request for someone else\'s job or to themselves', async () => {
      const job = await postJob(customer, { visibility: 'direct' });
      assert.equal((await server.api('POST', `/api/jobs/${job.id}/direct-request`, { token: otherUser.token, body: { profileId: near.profileId } })).status, 404);
      assert.equal((await server.api('POST', `/api/jobs/${job.id}/direct-request`, { token: customer.token, body: { profileId: 'nope' } })).status, 400);
    });
  });

  describe('scheduler tasks (BR-5, BR-6, UC-08, D-41)', () => {
    test('open jobs past their expiry become Expired, once', async () => {
      const job = await postJob();
      await offer(near, job.id);
      await JobRequest.updateOne({ _id: job.id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
      assert.ok((await expireOpenJobs()) >= 1);
      assert.equal(await expireOpenJobs(), 0); // running again changes nothing
      const after = await getJob(customer, job.id);
      assert.equal(after.body.job.status, 'Expired');
      assert.equal((await server.api('GET', `/api/jobs/${job.id}/offers`, { token: near.token })).body.offers[0].status, 'rejected');
    });

    test('completed jobs are confirmed automatically after 48 hours', async () => {
      const job = await assignedJob(near2);
      await status(near2, job.id, { action: 'start' });
      await status(near2, job.id, { action: 'complete', finalPrice: 800 });
      const before = await profileOf(near2);
      assert.equal(await autoConfirmJobs(new Date(Date.now() + 47 * HOUR)), 0);
      assert.ok((await autoConfirmJobs(new Date(Date.now() + 49 * HOUR))) >= 1);
      assert.equal(await autoConfirmJobs(new Date(Date.now() + 49 * HOUR)), 0);
      assert.ok((await JobRequest.findById(job.id).lean()).confirmedAt);
      assert.equal((await profileOf(near2)).completedJobs, before.completedJobs + 1);
    });

    test('an unanswered direct request ends after 2 hours and can no longer be accepted', async () => {
      const job = await postJob(customer, { visibility: 'direct' });
      await server.api('POST', `/api/jobs/${job.id}/direct-request`, { token: customer.token, body: { profileId: near2.profileId } });
      await JobRequest.updateOne({ _id: job.id }, { $set: { directRequestedAt: new Date(Date.now() - 3 * HOUR) } });
      assert.equal((await direct(near2, job.id, { action: 'accept' })).status, 409); // too late, even before the task runs
      assert.ok((await timeOutDirectRequests()) >= 1);
      assert.equal(await timeOutDirectRequests(), 0);
      const after = await getJob(customer, job.id);
      assert.equal(after.body.job.status, 'Open');
      assert.equal(after.body.job.directRequest, undefined);
      assert.ok((await notificationsOf(customer)).some((n) => n.type === 'direct_timed_out'));
    });
  });

  describe('own lists (FR-3.8, FR-4.2)', () => {
    test('a customer lists their own jobs with offer counts; a provider sees offers and hired jobs', async () => {
      const mine = await server.api('GET', '/api/jobs', { token: customer.token });
      assert.equal(mine.status, 200);
      assert.ok(mine.body.jobs.length > 5);
      assert.ok(mine.body.jobs.every((j) => j.isOwner));
      assert.equal((await server.api('GET', '/api/jobs', { token: otherUser.token })).body.jobs.length, 0);

      const theirs = await server.api('GET', '/api/jobs', { token: near.token });
      assert.ok(theirs.body.offers.length > 0);
      assert.ok(theirs.body.jobs.some((j) => j.status === 'Assigned'));
    });
  });
});
