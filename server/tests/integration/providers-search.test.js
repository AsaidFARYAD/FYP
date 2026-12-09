// Increment 2 APIs against a real test database:
//   provider profile (FR-1.7, D-29), own account (FR-1.9) and provider search (FR-2.1 to FR-2.4, BR-8).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import { User, Category, ProviderProfile } from '../../src/models/index.js';

// Vehari, and points north of it. 0.01 degrees of latitude is about 1.1 km.
const BASE = { lat: 30.045, lng: 72.35 };
const north = (km) => ({ lat: BASE.lat + km / 111.2, lng: BASE.lng });

describe('Increment 2 APIs with database', { skip: dbSkipReason }, () => {
  let server;
  let wiring; // a test service category
  let piping; // a second one
  let shopCategory;

  // Creates an account directly (fast) and logs in through the API.
  async function member(role, overrides = {}) {
    const data = uniqueUser({ role, ...overrides });
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: true });
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    return { ...data, id: String(user._id), token: login.body.token };
  }

  async function saveProfile(provider, body) {
    return server.api('PUT', '/api/providers/me', { token: provider.token, body });
  }

  const search = (params) => server.api('GET', `/api/search/providers?${new URLSearchParams(params)}`);
  const ids = (res) => res.body.providers.map((p) => p.id);

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    const stamp = Date.now();
    [wiring, piping, shopCategory] = await Category.create([
      { name: `${TEST_CATEGORY_PREFIX}wiring-${stamp}`, type: 'service', keywords: ['bijli'] },
      { name: `${TEST_CATEGORY_PREFIX}piping-${stamp}`, type: 'service' },
      { name: `${TEST_CATEGORY_PREFIX}goods-${stamp}`, type: 'shop' },
    ]);
  });

  after(async () => {
    await server.close();
    await cleanupAndDisconnect();
  });

  describe('provider profile (FR-1.7)', () => {
    test('only a logged-in provider can open /api/providers/me', async () => {
      assert.equal((await server.api('GET', '/api/providers/me')).status, 401);
      const user = await member('user');
      assert.equal((await server.api('GET', '/api/providers/me', { token: user.token })).status, 403);
      assert.equal((await saveProfile(user, { categoryIds: [String(wiring._id)] })).status, 403);
    });

    test('there is no profile before the first save (D-29)', async () => {
      const provider = await member('provider');
      const res = await server.api('GET', '/api/providers/me', { token: provider.token });
      assert.equal(res.status, 200);
      assert.equal(res.body.profile, null);
    });

    test('invalid profiles are refused with field errors', async () => {
      const provider = await member('provider');
      const empty = await saveProfile(provider, {});
      assert.equal(empty.status, 400);
      assert.ok(empty.body.errors.categoryIds);

      const shopType = await saveProfile(provider, { categoryIds: [String(shopCategory._id)] });
      assert.equal(shopType.status, 400);
      assert.ok(shopType.body.errors.categoryIds);

      const bad = await saveProfile(provider, {
        categoryIds: [String(wiring._id)], serviceRadiusKm: 30, serviceLocation: { lat: 100, lng: 0 }, visitCharge: -5,
      });
      assert.equal(bad.status, 400);
      assert.ok(bad.body.errors.serviceRadiusKm);
      assert.ok(bad.body.errors['serviceLocation.lat']);
      assert.ok(bad.body.errors.visitCharge);
    });

    test('the first save creates the profile; protected fields cannot be set', async () => {
      const provider = await member('provider');
      const res = await saveProfile(provider, {
        categoryIds: [String(wiring._id)],
        skills: ['Ceiling fan'],
        bio: 'Ten years of house wiring.',
        serviceLocation: BASE,
        visitCharge: 500,
        verification: { status: 'verified' }, // ignored
        ratingAvg: 5, // ignored
      });
      assert.equal(res.status, 200);
      const p = res.body.profile;
      assert.equal(p.name, provider.name);
      assert.deepEqual(p.serviceLocation, BASE);
      assert.equal(p.serviceRadiusKm, 10); // BR-8 default
      assert.equal(p.verified, false);
      assert.equal(p.verification.status, 'unverified');
      assert.equal(p.ratingAvg, 0);
      assert.equal(await ProviderProfile.countDocuments({ userId: provider.id }), 1);

      // Saving again without the bio clears it (PUT replaces the form).
      const again = await saveProfile(provider, { categoryIds: [String(wiring._id)], serviceLocation: BASE });
      assert.equal(again.body.profile.bio, '');
      assert.equal(await ProviderProfile.countDocuments({ userId: provider.id }), 1);
    });

    test('the public profile hides verification details and CNIC paths', async () => {
      const provider = await member('provider');
      const saved = await saveProfile(provider, { categoryIds: [String(wiring._id)], serviceLocation: BASE });
      await ProviderProfile.updateOne({ userId: provider.id }, { $set: { 'verification.cnicFront': 'private/x.jpg' } });

      const res = await server.api('GET', `/api/providers/${saved.body.profile.id}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.profile.name, provider.name);
      assert.equal(res.body.profile.verification, undefined);
      assert.ok(!res.text.includes('cnic') && !res.text.includes('private/'));
      assert.ok(!res.text.includes(provider.email) && !res.text.includes(provider.phone));

      assert.equal((await server.api('GET', '/api/providers/not-an-id')).status, 400);
      assert.equal((await server.api('GET', '/api/providers/000000000000000000000000')).status, 404);
    });
  });

  describe('provider search (FR-2.1 to FR-2.4)', () => {
    let near; // at the base point, verified, Rs. 500
    let farSmallRadius; // 5.5 km away, covers only 3 km
    let noLocation; // never in search (D-29)
    let piper; // 2.2 km away, Rs. 1500

    before(async () => {
      const make = async (body) => {
        const provider = await member('provider');
        const res = await saveProfile(provider, body);
        return { ...provider, profileId: res.body.profile.id };
      };
      near = await make({ categoryIds: [String(wiring._id)], skills: ['Ceiling fan'], serviceLocation: BASE, visitCharge: 500 });
      farSmallRadius = await make({ categoryIds: [String(wiring._id)], serviceLocation: north(5.5), serviceRadiusKm: 3 });
      noLocation = await make({ categoryIds: [String(wiring._id)] });
      piper = await make({ categoryIds: [String(piping._id)], skills: ['Pipe leak'], serviceLocation: north(2.2), visitCharge: 1500 });
      await ProviderProfile.updateOne({ _id: near.profileId }, { $set: { 'verification.status': 'verified' } });
    });

    test('only providers whose own radius reaches the searcher are shown (BR-8)', async () => {
      const res = await search({ categoryId: String(wiring._id), ...BASE });
      assert.equal(res.status, 200);
      assert.ok(ids(res).includes(near.profileId));
      assert.ok(!ids(res).includes(farSmallRadius.profileId), 'outside its 3 km radius');
      assert.ok(!ids(res).includes(noLocation.profileId), 'no service location');
      assert.equal(res.body.providers.find((p) => p.id === near.profileId).distanceKm, 0);

      const atFar = await search({ categoryId: String(wiring._id), ...north(5.5) });
      assert.ok(ids(atFar).includes(farSmallRadius.profileId));
    });

    test('without a location, providers with a service location are listed', async () => {
      const res = await search({ categoryId: String(wiring._id) });
      assert.ok(ids(res).includes(near.profileId) && ids(res).includes(farSmallRadius.profileId));
      assert.ok(!ids(res).includes(noLocation.profileId));
      assert.equal(res.body.providers[0].distanceKm, null);
    });

    test('without a point, a typed area matches the provider area name (D-34)', async () => {
      await User.updateOne({ _id: near.id }, { $set: { area: 'Karkhana Bazaar, Vehari' } });
      const res = await search({ area: 'karkhana', categoryId: String(wiring._id) });
      assert.deepEqual(ids(res), [near.profileId]);
      const withPoint = await search({ area: 'karkhana', categoryId: String(wiring._id), ...north(5.5) });
      assert.ok(ids(withPoint).includes(farSmallRadius.profileId), 'the point wins over the area text');
    });

    test('a suspended provider is left out, and the total counts only active ones (FR-2.3, D-77)', async () => {
      const before = await search({ categoryId: String(wiring._id), ...BASE });
      await User.updateOne({ _id: near.id }, { $set: { status: 'suspended' } });
      const during = await search({ categoryId: String(wiring._id), ...BASE });
      assert.ok(!ids(during).includes(near.profileId));
      assert.equal(during.body.total, before.body.total - 1);
      await User.updateOne({ _id: near.id }, { $set: { status: 'active' } });
      assert.ok(ids(await search({ categoryId: String(wiring._id), ...BASE })).includes(near.profileId));
    });

    test('keywords match skills and service keywords; special characters are safe', async () => {
      assert.ok(ids(await search({ q: 'ceiling', ...BASE })).includes(near.profileId));
      const byCategoryKeyword = await search({ q: 'BIJLI', ...BASE });
      assert.ok(ids(byCategoryKeyword).includes(near.profileId));
      assert.ok(!ids(byCategoryKeyword).includes(piper.profileId));
      const odd = await search({ q: '(.*[' });
      assert.equal(odd.status, 200);
    });

    test('filters: verified and price (FR-2.4)', async () => {
      const verified = await search({ categoryId: String(wiring._id), verified: 'true', ...north(5.5) });
      assert.ok(!ids(verified).includes(farSmallRadius.profileId));
      const cheap = await search({ maxPrice: 1000, ...BASE });
      assert.ok(ids(cheap).includes(near.profileId));
      assert.ok(!ids(cheap).includes(piper.profileId));
    });

    test('sort by distance puts the nearest first, and needs a location', async () => {
      const res = await search({ sort: 'distance', ...BASE });
      const order = ids(res);
      assert.ok(order.indexOf(near.profileId) < order.indexOf(piper.profileId));
      assert.equal((await search({ sort: 'distance' })).status, 400);
      assert.equal((await search({ lat: BASE.lat })).status, 400);
      assert.equal((await search({ sort: 'cheapest' })).status, 400);
    });

    test('result cards never contain CNIC paths or account details', async () => {
      await ProviderProfile.updateOne({ _id: near.profileId }, { $set: { 'verification.cnicBack': 'private/y.jpg' } });
      const res = await search({ categoryId: String(wiring._id), ...BASE });
      assert.ok(!res.text.includes('private/') && !res.text.includes('cnic'));
      assert.ok(!res.text.includes('passwordHash') && !res.text.includes(near.email));
    });
  });

  describe('own account (FR-1.9)', () => {
    test('edit name and home location; role and email cannot change', async () => {
      const user = await member('user');
      const res = await server.api('PATCH', '/api/users/me', {
        token: user.token, body: { name: 'New Name', location: BASE, role: 'admin', email: 'x@example.com' },
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.user.name, 'New Name');
      assert.deepEqual(res.body.user.location, BASE);
      assert.equal(res.body.user.role, 'user');
      assert.equal(res.body.user.email, user.email);
    });

    test('a phone number used by another account is refused (409)', async () => {
      const a = await member('user');
      const b = await member('user');
      const res = await server.api('PATCH', '/api/users/me', { token: a.token, body: { phone: b.phone } });
      assert.equal(res.status, 409);
      assert.ok(res.body.errors.phone);
    });

    test('change password: needs the current one, ends other sessions', async () => {
      const user = await member('user');
      const wrong = await server.api('PATCH', '/api/users/me/password', {
        token: user.token, body: { currentPassword: 'nope12345', newPassword: 'fresh1234' },
      });
      assert.equal(wrong.status, 400);
      assert.ok(wrong.body.errors.currentPassword);

      const ok = await server.api('PATCH', '/api/users/me/password', {
        token: user.token, body: { currentPassword: user.password, newPassword: 'fresh1234' },
      });
      assert.equal(ok.status, 200);
      assert.equal((await server.api('GET', '/api/users/me', { token: user.token })).status, 401);
      assert.equal((await server.api('GET', '/api/users/me', { token: ok.body.token })).status, 200);
      const login = await server.api('POST', '/api/auth/login', { body: { identifier: user.email, password: 'fresh1234' } });
      assert.equal(login.status, 200);
    });

    test('deactivate: logs out, blocks login, removes the provider from search', async () => {
      const provider = await member('provider');
      const saved = await saveProfile(provider, { categoryIds: [String(wiring._id)], serviceLocation: BASE });
      const profileId = saved.body.profile.id;
      assert.ok(ids(await search({ categoryId: String(wiring._id), ...BASE })).includes(profileId));

      const wrong = await server.api('PATCH', '/api/users/me/deactivate', { token: provider.token, body: { password: 'nope12345' } });
      assert.equal(wrong.status, 400);
      const ok = await server.api('PATCH', '/api/users/me/deactivate', { token: provider.token, body: { password: provider.password } });
      assert.equal(ok.status, 200);

      assert.equal((await server.api('GET', '/api/users/me', { token: provider.token })).status, 401);
      const login = await server.api('POST', '/api/auth/login', { body: { identifier: provider.email, password: provider.password } });
      assert.equal(login.status, 403);
      assert.ok(!ids(await search({ categoryId: String(wiring._id), ...BASE })).includes(profileId));
      assert.equal((await server.api('GET', `/api/providers/${profileId}`)).status, 404);
    });
  });
});
