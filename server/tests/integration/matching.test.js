// Increment 4 on the Express side, with a fake AI service: category suggestion,
// training samples, recommendations with the AI and with the fallback, keyword
// mapping in search, and provider availability
// (FR-2.2, FR-4.4, FR-6.1 to FR-6.5, FR-6.7, D-53 to D-57).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import http from 'node:http';
import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import { User, Category, ProviderProfile, TrainingSample } from '../../src/models/index.js';
import { toGeoPoint } from '../../src/utils/geo.js';

const BASE = { lat: 30.045, lng: 72.35 };
const north = (km) => ({ lat: BASE.lat + km / 111.2, lng: BASE.lng });
const AI_DOWN = 'http://127.0.0.1:9'; // nothing listens there (setupEnv.js)

// A fake AI service. `reply(path, body)` decides the answer; every request is kept.
function startFakeAi() {
  const fake = { requests: [], reply: () => ({ status: 500, body: {} }), delayMs: 0 };
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      const body = JSON.parse(raw || '{}');
      fake.requests.push({ path: req.url, key: req.headers['x-api-key'], body });
      const { status, body: answer } = fake.reply(req.url, body);
      setTimeout(() => {
        if (res.destroyed) return;
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(answer));
      }, fake.delayMs);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      fake.url = `http://127.0.0.1:${server.address().port}`;
      fake.close = () => new Promise((done) => { server.closeAllConnections(); server.close(done); });
      resolve(fake);
    });
  });
}

describe('Increment 4 matching with database', { skip: dbSkipReason }, () => {
  let server;
  let ai;
  let wiring; // the job's service
  let pipes; // a service related to wiring
  let customer;
  let near; // verified, available, at the job
  let rated; // verified, 4 km away, well rated
  let busy; // verified, busy, 2 km away, poorly rated
  let related; // verified, offers the related service, 1 km away
  let off; // verified but Off
  let unverified;
  let outside; // verified, 15 km away with a 10 km radius
  let gone; // verified, deactivated account

  async function member(role) {
    const data = uniqueUser({ role });
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: true });
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    return { ...data, id: String(user._id), token: login.body.token };
  }

  async function provider(point, extra = {}, account = {}) {
    const p = await member('provider');
    const profile = await ProviderProfile.create({
      userId: p.id, categoryIds: [wiring._id], serviceLocation: toGeoPoint(point), serviceRadiusKm: 10,
      verification: { status: 'verified' }, ...extra,
    });
    if (account.status) await User.updateOne({ _id: p.id }, { status: account.status });
    return { ...p, profileId: String(profile._id) };
  }

  const jobBody = (overrides = {}) => ({
    categoryId: String(wiring._id),
    description: 'Ceiling fan is not working, please repair it',
    lat: BASE.lat, lng: BASE.lng, ...overrides,
  });
  const postJob = (overrides) => server.api('POST', '/api/jobs', { token: customer.token, body: jobBody(overrides) });
  const predict = (text, who = customer) => server.api('POST', '/api/jobs/predict', { token: who.token, body: { text } });

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    ai = await startFakeAi();
    const stamp = Date.now();
    pipes = await Category.create({ name: `${TEST_CATEGORY_PREFIX}match-pipes-${stamp}`, type: 'service' });
    wiring = await Category.create({
      name: `${TEST_CATEGORY_PREFIX}match-wiring-${stamp}`, type: 'service', relatedIds: [pipes._id],
    });
    customer = await member('user');
    near = await provider(BASE);
    rated = await provider(north(4), { ratingAvg: 4.8, ratingCount: 10 });
    busy = await provider(north(2), { availability: 'busy', ratingAvg: 3, ratingCount: 10 });
    related = await provider(north(1), { categoryIds: [pipes._id] });
    off = await provider(BASE, { availability: 'off' });
    unverified = await provider(BASE, { verification: { status: 'unverified' } });
    outside = await provider(north(15));
    gone = await provider(BASE, {}, { status: 'deactivated' });
  });

  after(async () => {
    process.env.AI_SERVICE_URL = AI_DOWN;
    delete process.env.AI_TIMEOUT_MS;
    await ai.close();
    await server.close();
    await cleanupAndDisconnect();
  });

  beforeEach(() => {
    process.env.AI_SERVICE_URL = AI_DOWN;
    ai.requests.length = 0;
    ai.delayMs = 0;
  });

  describe('category suggestion (FR-6.1, FR-6.2)', () => {
    test('503 when the AI service is down, so the user chooses by hand (D-55)', async () => {
      const res = await predict('Ceiling fan is not working');
      assert.equal(res.status, 503);
    });

    test('top categories are turned into active services; unknown names are dropped', async () => {
      process.env.AI_SERVICE_URL = ai.url;
      ai.reply = () => ({
        status: 200,
        body: { version: 'v1', predictions: [
          { category: wiring.name, confidence: 0.82 }, { category: 'Not A Service', confidence: 0.1 },
          { category: pipes.name, confidence: 0.05 },
        ] },
      });
      const res = await predict('Ceiling fan is not working');
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.predictions.map((p) => p.categoryId), [String(wiring._id), String(pipes._id)]);
      assert.equal(res.body.confident, true);
      assert.equal(res.body.threshold, 0.6);
      assert.equal(ai.requests[0].path, '/predict-category');
      assert.equal(ai.requests[0].key, 'test-ai-key'); // CI-3
    });

    test('below 60% the user is asked to choose', async () => {
      process.env.AI_SERVICE_URL = ai.url;
      ai.reply = () => ({ status: 200, body: { version: 'v1', predictions: [{ category: wiring.name, confidence: 0.4 }] } });
      assert.equal((await predict('Something about a fan')).body.confident, false);
    });

    test('only users may ask, with 10 to 1000 characters', async () => {
      assert.equal((await predict('Ceiling fan is not working', near)).status, 403);
      assert.equal((await predict('short')).status, 400);
    });
  });

  test('a posted job is stored as a training sample with the confirmed service (FR-6.5)', async () => {
    const res = await postJob({ description: 'Training sample check: the fan is broken' });
    assert.equal(res.status, 201, res.text);
    const sample = await TrainingSample.findOne({ text: 'Training sample check: the fan is broken' }).lean();
    assert.equal(String(sample.categoryId), String(wiring._id));
    assert.equal(sample.source, 'user');
  });

  describe('recommendations (FR-6.3, FR-6.4, FR-6.7)', () => {
    test('without the AI: only eligible providers, sorted by Bayesian rating then distance', async () => {
      const res = await postJob();
      assert.equal(res.status, 201, res.text);
      const { rankedBy, providers } = res.body.recommended;
      assert.equal(rankedBy, 'fallback');
      // Platform mean m = (4.8 + 3) / 2 = 3.9, so with C = 3 (BR-3): rated 4.59,
      // near and related 3.9 (no reviews: the mean; nearer first), busy 3.21.
      assert.deepEqual(providers.map((p) => p.profileId),
        [rated.profileId, near.profileId, related.profileId, busy.profileId]);
      for (const left of [off, unverified, outside, gone]) {
        assert.ok(!providers.some((p) => p.profileId === left.profileId));
      }
      assert.equal(providers.find((p) => p.profileId === related.profileId).relatedService, true);
      assert.deepEqual(providers[0].reasons, [{ factor: 'rating', value: 4.8 }, { factor: 'distance', value: 4 }]);
      assert.equal(providers[0].reason, '4.8 rating, 4 km away');
      assert.equal(providers[0].phone, undefined); // FR-3.6
    });

    test('with the AI: its order and reasons are used, and it gets the settings and candidate facts', async () => {
      process.env.AI_SERVICE_URL = ai.url;
      ai.reply = (path, body) => ({
        status: 200,
        body: { ranked: [...body.candidates].reverse().map((c) => ({
          id: c.id, score: 0.5, reasons: [{ factor: 'distance', value: 1 }], reason: '1 km away',
        })) },
      });
      const res = await postJob();
      const { rankedBy, providers } = res.body.recommended;
      assert.equal(rankedBy, 'ai');
      const sent = ai.requests.find((r) => r.path === '/recommend').body;
      assert.deepEqual(providers.map((p) => p.profileId), [...sent.candidates].reverse().map((c) => c.id));
      assert.deepEqual(Object.keys(sent.weights), ['w1', 'w2', 'w3', 'w4', 'w5']); // AI-3
      assert.equal(sent.priorCount, 3);
      const relatedSent = sent.candidates.find((c) => c.id === related.profileId);
      assert.equal(relatedSent.skillMatch, 0.5);
      assert.equal(sent.candidates.find((c) => c.id === busy.profileId).availability, 'busy');
      assert.equal(providers[0].reason, '1 km away');
    });

    test('an AI answer with unknown providers, an error, or a timeout falls back', async () => {
      process.env.AI_SERVICE_URL = ai.url;
      ai.reply = () => ({ status: 200, body: { ranked: [{ id: 'someone-else', reasons: [] }] } });
      assert.equal((await postJob()).body.recommended.rankedBy, 'fallback');

      ai.reply = () => ({ status: 500, body: {} });
      assert.equal((await postJob()).body.recommended.rankedBy, 'fallback');

      process.env.AI_TIMEOUT_MS = '300';
      ai.delayMs = 1000;
      ai.reply = (path, body) => ({ status: 200, body: { ranked: body.candidates.map((c) => ({ id: c.id })) } });
      const started = Date.now();
      assert.equal((await postJob()).body.recommended.rankedBy, 'fallback');
      assert.ok(Date.now() - started < 1000, 'the API did not wait for the slow AI');
      delete process.env.AI_TIMEOUT_MS;
    });

    test('the owner can load them again while the job is open; nobody else can', async () => {
      const job = (await postJob()).body.job;
      const mine = await server.api('GET', `/api/jobs/${job.id}/recommendations`, { token: customer.token });
      assert.equal(mine.status, 200);
      assert.equal(mine.body.providers.length, 4);
      const other = await member('user');
      assert.equal((await server.api('GET', `/api/jobs/${job.id}/recommendations`, { token: other.token })).status, 404);
      assert.equal((await server.api('GET', `/api/jobs/${job.id}/recommendations`, { token: near.token })).status, 403);

      await server.api('PATCH', `/api/jobs/${job.id}/status`, { token: customer.token, body: { action: 'cancel', reason: 'Test' } });
      assert.equal((await server.api('GET', `/api/jobs/${job.id}/recommendations`, { token: customer.token })).status, 409);
    });

    test('no eligible provider: an empty list, the job stays open (UC-06 5a)', async () => {
      const far = await postJob({ lat: 31.5, lng: 74.3 }); // Lahore
      assert.equal(far.status, 201);
      assert.deepEqual(far.body.recommended, { rankedBy: null, providers: [] });
      assert.equal(far.body.job.status, 'Open');
    });
  });

  describe('search keywords mapped by the AI (FR-2.2)', () => {
    const search = (q) => server.api('GET', `/api/search/providers?q=${encodeURIComponent(q)}&lat=${BASE.lat}&lng=${BASE.lng}`);

    test('a confident category adds its providers; without the AI only the text matches', async () => {
      const word = 'zzqbijliword';
      assert.equal((await search(word)).body.total, 0);

      process.env.AI_SERVICE_URL = ai.url;
      ai.reply = () => ({ status: 200, body: { version: 'v1', predictions: [{ category: wiring.name, confidence: 0.9 }] } });
      const ids = (await search(word)).body.providers.map((p) => p.id);
      assert.ok(ids.includes(near.profileId));

      ai.reply = () => ({ status: 200, body: { version: 'v1', predictions: [{ category: wiring.name, confidence: 0.3 }] } });
      assert.equal((await search(word)).body.total, 0);
    });
  });

  describe('availability (FR-4.4)', () => {
    const setAvailability = (who, availability) =>
      server.api('PATCH', '/api/providers/me/availability', { token: who.token, body: { availability } });

    test('a provider switches to Off and drops out of the recommendations, then back', async () => {
      const res = await setAvailability(near, 'off');
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.profile.availability, 'off');
      let ids = (await postJob()).body.recommended.providers.map((p) => p.profileId);
      assert.ok(!ids.includes(near.profileId));

      await setAvailability(near, 'available');
      ids = (await postJob()).body.recommended.providers.map((p) => p.profileId);
      assert.ok(ids.includes(near.profileId));
    });

    test('only the three values, only providers with a profile', async () => {
      assert.equal((await setAvailability(near, 'sleeping')).status, 400);
      assert.equal((await setAvailability(customer, 'off')).status, 403);
      const fresh = await member('provider');
      assert.equal((await setAvailability(fresh, 'off')).status, 409);
    });
  });
});
