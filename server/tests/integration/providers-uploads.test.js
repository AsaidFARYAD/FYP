// Provider photos and CNIC upload against a real test database
// (FR-1.7, FR-1.8, SEC-3, SEC-5, Figure 4.14, Figure 4.16, D-33).
// Files go to a temporary folder (tests/helpers/setupEnv.js).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import { User, Category, ProviderProfile } from '../../src/models/index.js';
import { env } from '../../src/config/env.js';

// Small files that start with real image signatures.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('png body')]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('jpg body')]);
const NOT_AN_IMAGE = Buffer.from('<html><script>alert(1)</script></html>');

function formWith(files) {
  const form = new FormData();
  for (const [field, buffer, name = 'photo.jpg'] of files) {
    form.append(field, new Blob([buffer], { type: 'image/jpeg' }), name);
  }
  return form;
}

describe('provider uploads with database', { skip: dbSkipReason }, () => {
  let server;
  let category;

  async function member(role) {
    const data = uniqueUser({ role });
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: true });
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    return { ...data, id: String(user._id), token: login.body.token };
  }

  // A provider who has saved a profile (uploads need one, D-29).
  async function providerWithProfile() {
    const provider = await member('provider');
    await server.api('PUT', '/api/providers/me', {
      token: provider.token, body: { categoryIds: [String(category._id)], serviceLocation: { lat: 30.045, lng: 72.35 } },
    });
    return provider;
  }

  const upload = (provider, url, files) => server.api('POST', url, { token: provider.token, form: formWith(files) });
  const publicFile = (url) => path.join(env.uploadPublicDir, url.replace('/uploads/', ''));

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    category = await Category.create({ name: `${TEST_CATEGORY_PREFIX}uploads-${Date.now()}`, type: 'service' });
  });

  after(async () => {
    await server.close();
    await cleanupAndDisconnect();
  });

  test('only providers can upload, and only after saving a profile', async () => {
    assert.equal((await server.api('POST', '/api/providers/me/photo', { form: formWith([['photo', PNG]]) })).status, 401);
    const user = await member('user');
    assert.equal((await upload(user, '/api/providers/me/photo', [['photo', PNG]])).status, 403);
    const newProvider = await member('provider');
    const res = await upload(newProvider, '/api/providers/me/photo', [['photo', PNG]]);
    assert.equal(res.status, 409);
  });

  test('profile photo: saved in the public folder, served, and replaced', async () => {
    const provider = await providerWithProfile();
    const first = await upload(provider, '/api/providers/me/photo', [['photo', PNG]]);
    assert.equal(first.status, 200);
    const url = first.body.profile.profilePhoto;
    assert.match(url, /^\/uploads\/providers\/[a-f0-9]{32}\.png$/); // type from the bytes, not the name

    const served = await fetch(server.baseUrl + url);
    assert.equal(served.status, 200);
    assert.ok(Buffer.from(await served.arrayBuffer()).equals(PNG));

    const second = await upload(provider, '/api/providers/me/photo', [['photo', JPG]]);
    assert.match(second.body.profile.profilePhoto, /\.jpg$/);
    assert.ok(!fs.existsSync(publicFile(url)), 'the old photo is deleted');
  });

  test('type and size checks: fake images and files over 2 MB are refused', async () => {
    const provider = await providerWithProfile();
    const fake = await upload(provider, '/api/providers/me/photo', [['photo', NOT_AN_IMAGE, 'photo.jpg']]);
    assert.equal(fake.status, 400);
    assert.ok(fake.body.errors.photo);

    const big = Buffer.concat([JPG, Buffer.alloc(2 * 1024 * 1024)]);
    const tooBig = await upload(provider, '/api/providers/me/photo', [['photo', big]]);
    assert.equal(tooBig.status, 400);

    const none = await upload(provider, '/api/providers/me/photo', []);
    assert.equal(none.status, 400);
    const wrongField = await upload(provider, '/api/providers/me/photo', [['other', PNG]]);
    assert.equal(wrongField.status, 400);
  });

  test('work photos: at most 6, and one can be removed', async () => {
    const provider = await providerWithProfile();
    const two = await upload(provider, '/api/providers/me/work-photos', [['photos', PNG], ['photos', JPG]]);
    assert.equal(two.status, 200);
    assert.equal(two.body.profile.workPhotos.length, 2);

    const fiveMore = await upload(provider, '/api/providers/me/work-photos', Array(5).fill(['photos', PNG]));
    assert.equal(fiveMore.status, 400);
    assert.equal((await ProviderProfile.findOne({ userId: provider.id })).workPhotos.length, 2);

    const [firstUrl] = two.body.profile.workPhotos;
    const fileName = firstUrl.split('/').pop();
    const removed = await server.api('DELETE', `/api/providers/me/work-photos/${fileName}`, { token: provider.token });
    assert.equal(removed.status, 200);
    assert.equal(removed.body.profile.workPhotos.length, 1);
    assert.ok(!fs.existsSync(publicFile(firstUrl)));

    assert.equal((await server.api('DELETE', '/api/providers/me/work-photos/..%2F..%2Fx', { token: provider.token })).status, 400);
    assert.equal((await server.api('DELETE', `/api/providers/me/work-photos/${'a'.repeat(32)}.png`, { token: provider.token })).status, 404);
  });

  test('CNIC upload: both sides needed, stored privately, profile becomes Pending', async () => {
    const provider = await providerWithProfile();
    const oneSide = await upload(provider, '/api/providers/me/verification', [['cnicFront', JPG]]);
    assert.equal(oneSide.status, 400);
    assert.ok(oneSide.body.errors.cnicBack);

    const res = await upload(provider, '/api/providers/me/verification', [['cnicFront', JPG], ['cnicBack', PNG]]);
    assert.equal(res.status, 202);
    assert.deepEqual(res.body.verification, { status: 'pending' });

    const stored = await ProviderProfile.findOne({ userId: provider.id }).select('+verification.cnicFront +verification.cnicBack');
    const front = stored.verification.cnicFront;
    assert.match(front, /^cnic\/[a-f0-9]{32}\.jpg$/);
    assert.ok(fs.existsSync(path.join(env.uploadPrivateDir, front)), 'saved in the private folder');
    assert.ok(!fs.existsSync(path.join(env.uploadPublicDir, front)), 'not in the public folder');

    // SEC-5: never reachable through the public address, also not with "../".
    for (const url of [`/uploads/${front}`, `/uploads/..%2Fprivate%2F${front.replace('/', '%2F')}`]) {
      assert.notEqual((await fetch(server.baseUrl + url)).status, 200, url);
    }

    const own = await server.api('GET', '/api/providers/me', { token: provider.token });
    assert.equal(own.body.profile.verification.status, 'pending');
    assert.equal(own.body.profile.verified, false);
    assert.ok(!own.text.includes('cnic/'));

    const again = await upload(provider, '/api/providers/me/verification', [['cnicFront', JPG], ['cnicBack', PNG]]);
    assert.equal(again.status, 409);
  });

  test('a rejected provider can send clearer images; the old ones are deleted', async () => {
    const provider = await providerWithProfile();
    await upload(provider, '/api/providers/me/verification', [['cnicFront', JPG], ['cnicBack', PNG]]);
    const before = await ProviderProfile.findOne({ userId: provider.id }).select('+verification.cnicFront');
    const oldFront = before.verification.cnicFront;
    await ProviderProfile.updateOne({ userId: provider.id }, { $set: { 'verification.status': 'rejected', 'verification.note': 'Not clear' } });

    const res = await upload(provider, '/api/providers/me/verification', [['cnicFront', JPG], ['cnicBack', PNG]]);
    assert.equal(res.status, 202);
    assert.ok(!fs.existsSync(path.join(env.uploadPrivateDir, oldFront)), 'old CNIC image deleted');
    const own = await server.api('GET', '/api/providers/me', { token: provider.token });
    assert.equal(own.body.profile.verification.note, '');

    await ProviderProfile.updateOne({ userId: provider.id }, { $set: { 'verification.status': 'verified' } });
    const verified = await upload(provider, '/api/providers/me/verification', [['cnicFront', JPG], ['cnicBack', PNG]]);
    assert.equal(verified.status, 409);
  });
});
