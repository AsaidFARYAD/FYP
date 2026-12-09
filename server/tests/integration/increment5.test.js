// Increment 5 APIs against a real test database: shops, catalogue, promotions, shop
// search, reviews and replies, reports, job messages, email notifications and the
// provider's monthly summary (FR-4.5, FR-5.1 to FR-5.5, FR-7.1 to FR-7.6, FR-8.2,
// FR-8.3, BR-2, BR-3, BR-9, D-58 to D-66).
// Skipped unless TEST_MONGODB_URI points to a database whose name contains "test".
import '../helpers/setupEnv.js';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { startTestServer } from '../helpers/testServer.js';
import {
  dbSkipReason, connectTestDb, cleanupAndDisconnect, uniqueUser, TEST_CATEGORY_PREFIX,
} from '../helpers/testDb.js';
import {
  User, Category, ProviderProfile, JobRequest, Shop, Review, Report, Notification,
} from '../../src/models/index.js';
import { toGeoPoint } from '../../src/utils/geo.js';
import { testOutbox } from '../../src/modules/notifications/email.service.js';
import { monthRange } from '../../src/modules/providers/monthlySummary.service.js';

const BASE = { lat: 30.045, lng: 72.35 }; // Vehari
const north = (km) => ({ lat: BASE.lat + km / 111.2, lng: BASE.lng });
const DAY = 24 * 60 * 60 * 1000;
const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
  + '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex');
const ALL_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((day) => ({ day, open: '00:00', close: '23:59' }));

describe('Increment 5 APIs with database', { skip: dbSkipReason }, () => {
  let server;
  let serviceCat;
  let shopCat;
  let customer;
  let otherUser;
  let provider;
  let owner;
  let owner2;

  async function member(role) {
    const data = uniqueUser({ role });
    const user = await User.create({ ...data, passwordHash: await bcrypt.hash(data.password, 4), emailVerified: true });
    const login = await server.api('POST', '/api/auth/login', { body: { identifier: data.email, password: data.password } });
    return { ...data, id: String(user._id), token: login.body.token };
  }

  const shopBody = (overrides = {}) => ({
    name: 'Test Electric Store',
    categoryId: String(shopCat._id),
    description: 'Wires, switches and fans',
    address: 'Club Road, Vehari',
    location: BASE,
    phone: '03001234567',
    whatsapp: '03001234567',
    timings: ALL_WEEK,
    ...overrides,
  });
  const approve = (who) => Shop.updateOne({ ownerId: who.id }, { $set: { status: 'approved' } });
  const api = (...args) => server.api(...args);

  // Posts a job and takes it through offer, hiring, start, completion and (optionally)
  // confirmation, all through the API.
  async function finishedJob({ confirm = true } = {}) {
    const posted = await api('POST', '/api/jobs', {
      token: customer.token,
      body: { categoryId: String(serviceCat._id), description: 'Kitchen tap is leaking badly, please fix', lat: BASE.lat, lng: BASE.lng },
    });
    assert.equal(posted.status, 201, posted.text);
    const jobId = posted.body.job.id;
    const offer = await api('POST', `/api/jobs/${jobId}/offers`, { token: provider.token, body: { price: 900, estimatedTime: '1 hour' } });
    assert.equal(offer.status, 201, offer.text);
    assert.equal((await api('PATCH', `/api/offers/${offer.body.offer.id}/accept`, { token: customer.token })).status, 200);
    assert.equal((await api('PATCH', `/api/jobs/${jobId}/status`, { token: provider.token, body: { action: 'start' } })).status, 200);
    const done = await api('PATCH', `/api/jobs/${jobId}/status`, { token: provider.token, body: { action: 'complete', finalPrice: 900 } });
    assert.equal(done.status, 200, done.text);
    if (confirm) assert.equal((await api('PATCH', `/api/jobs/${jobId}/status`, { token: customer.token, body: { action: 'confirm' } })).status, 200);
    return jobId;
  }

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    serviceCat = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc5-plumber-${Date.now()}`, type: 'service' });
    shopCat = await Category.create({ name: `${TEST_CATEGORY_PREFIX}inc5-electrical-goods-${Date.now()}`, type: 'shop' });
    customer = await member('user');
    otherUser = await member('user');
    provider = await member('provider');
    const profile = await ProviderProfile.create({
      userId: provider.id, categoryIds: [serviceCat._id], serviceLocation: toGeoPoint(BASE), serviceRadiusKm: 10,
      verification: { status: 'verified' },
    });
    provider.profileId = String(profile._id);
    owner = await member('shop_owner');
    owner2 = await member('shop_owner');
  });

  after(async () => {
    await server.close();
    await cleanupAndDisconnect();
  });

  describe('shop page (FR-5.1, BR-9, D-61, D-66)', () => {
    test('only shop owners create shops, with field errors for bad input', async () => {
      assert.equal((await api('POST', '/api/shops', { body: shopBody() })).status, 401);
      assert.equal((await api('POST', '/api/shops', { token: customer.token, body: shopBody() })).status, 403);
      const bad = await api('POST', '/api/shops', {
        token: owner.token,
        body: shopBody({ name: '', phone: '123', timings: [{ day: 'mon', open: '25:00', close: '10:00' }, { day: 'mon', open: '09:00', close: '10:00' }] }),
      });
      assert.equal(bad.status, 400);
      for (const field of ['name', 'phone', 'timings', 'timings[0].open']) assert.ok(bad.body.errors[field], field);
      const serviceCategory = await api('POST', '/api/shops', { token: owner.token, body: shopBody({ categoryId: String(serviceCat._id) }) });
      assert.equal(serviceCategory.status, 400, 'a service category is not a shop category');
    });

    test('a new shop is Pending, one per owner, and not public until approved', async () => {
      assert.equal((await api('GET', '/api/shops/mine', { token: owner.token })).body.shop, null);
      const created = await api('POST', '/api/shops', { token: owner.token, body: shopBody() });
      assert.equal(created.status, 201, created.text);
      assert.equal(created.body.shop.status, 'pending');
      assert.equal(created.body.shop.isOpenNow, true);
      assert.equal((await api('POST', '/api/shops', { token: owner.token, body: shopBody() })).status, 409);
      assert.equal((await api('GET', `/api/shops/${created.body.shop.id}`)).status, 404);

      await approve(owner);
      const pub = await api('GET', `/api/shops/${created.body.shop.id}`);
      assert.equal(pub.status, 200);
      assert.equal(pub.body.shop.name, 'Test Electric Store');
      assert.equal(pub.body.shop.status, undefined, 'status is shown only to the owner');
      assert.deepEqual(pub.body.shop.location, BASE);
    });

    test('editing a rejected shop sends it again as Pending; an approved shop stays approved (BR-9)', async () => {
      const created = await api('POST', '/api/shops', { token: owner2.token, body: shopBody({ name: 'Second Shop' }) });
      await Shop.updateOne({ _id: created.body.shop.id }, { $set: { status: 'rejected', reviewNote: 'Add the address' } });
      const mine = await api('GET', '/api/shops/mine', { token: owner2.token });
      assert.equal(mine.body.shop.reviewNote, 'Add the address');
      const edited = await api('PUT', '/api/shops/mine', { token: owner2.token, body: shopBody({ name: 'Second Shop', address: 'Karkhana Bazar' }) });
      assert.equal(edited.body.shop.status, 'pending');
      assert.equal(edited.body.shop.reviewNote, '');

      const approved = await api('PUT', '/api/shops/mine', { token: owner.token, body: shopBody({ description: 'Now with LED lights' }) });
      assert.equal(approved.body.shop.status, 'approved');
      assert.equal(approved.body.shop.description, 'Now with LED lights');
    });

    test('logo and photos are uploaded and removed', async () => {
      const logoForm = new FormData();
      logoForm.append('logo', new Blob([PNG], { type: 'image/png' }), 'logo.png');
      const logo = await api('POST', '/api/shops/mine/logo', { token: owner.token, form: logoForm });
      assert.equal(logo.status, 200, logo.text);
      assert.match(logo.body.shop.logo, /^\/uploads\/shops\/[a-f0-9]{32}\.png$/);

      const form = new FormData();
      form.append('photos', new Blob([PNG], { type: 'image/png' }), 'a.png');
      const added = await api('POST', '/api/shops/mine/photos', { token: owner.token, form });
      assert.equal(added.body.shop.photos.length, 1);
      const fileName = added.body.shop.photos[0].split('/').pop();
      const removed = await api('DELETE', `/api/shops/mine/photos/${fileName}`, { token: owner.token });
      assert.equal(removed.body.shop.photos.length, 0);
    });
  });

  describe('catalogue and promotions (FR-5.2, FR-5.3)', () => {
    let shopId;
    before(async () => { shopId = (await Shop.findOne({ ownerId: owner.id }).lean())._id; });

    test('the owner adds, edits and removes items; others cannot', async () => {
      const added = await api('POST', `/api/shops/${shopId}/items`, {
        token: owner.token, body: { name: 'Ceiling fan 56 inch', type: 'product', price: 8500 },
      });
      assert.equal(added.status, 201, added.text);
      assert.equal(added.body.item.isAvailable, true);
      const itemId = added.body.item.id;

      const edited = await api('PATCH', `/api/shops/${shopId}/items/${itemId}`, { token: owner.token, body: { isAvailable: false } });
      assert.equal(edited.body.item.isAvailable, false);
      assert.equal(edited.body.item.price, 8500);

      assert.equal((await api('PATCH', `/api/shops/${shopId}/items/${itemId}`, { token: owner2.token, body: { price: 1 } })).status, 404);
      assert.equal((await api('POST', `/api/shops/${shopId}/items`, { token: owner.token, body: { type: 'gadget' } })).status, 400);

      const list = await api('GET', `/api/shops/${shopId}/items`);
      assert.equal(list.body.items.length, 1);
      assert.equal((await api('DELETE', `/api/shops/${shopId}/items/${itemId}`, { token: owner.token })).status, 204);
      assert.equal((await api('GET', `/api/shops/${shopId}/items`)).body.items.length, 0);
    });

    test('an item can be sent with a picture as form data', async () => {
      const form = new FormData();
      form.append('name', 'Wiring service');
      form.append('type', 'service');
      form.append('price', '1500');
      form.append('picture', new Blob([PNG], { type: 'image/png' }), 'p.png');
      const res = await api('POST', `/api/shops/${shopId}/items`, { token: owner.token, form });
      assert.equal(res.status, 201, res.text);
      assert.equal(res.body.item.price, 1500);
      assert.match(res.body.item.picture, /^\/uploads\/items\//);
    });

    test('promotions need a future end date and are hidden after it (FR-5.3)', async () => {
      const past = await api('POST', '/api/shops/mine/promotions', { token: owner.token, body: { title: 'Old sale', endDate: '2020-01-01' } });
      assert.equal(past.status, 400);
      const ok = await api('POST', '/api/shops/mine/promotions', {
        token: owner.token, body: { title: '10% off fans', endDate: new Date(Date.now() + 5 * DAY).toISOString() },
      });
      assert.equal(ok.status, 201, ok.text);
      // An offer that has ended (written directly, since the API refuses past dates).
      await Shop.updateOne({ ownerId: owner.id }, { $push: { promotions: { title: 'Ended', endDate: new Date(Date.now() - DAY) } } });

      const pub = await api('GET', `/api/shops/${shopId}`);
      assert.deepEqual(pub.body.shop.promotions.map((p) => p.title), ['10% off fans']);
      const mine = await api('GET', '/api/shops/mine', { token: owner.token });
      assert.equal(mine.body.shop.allPromotions.length, 2);
      assert.equal(mine.body.shop.allPromotions.find((p) => p.title === 'Ended').expired, true);

      const removed = await api('DELETE', `/api/shops/mine/promotions/${ok.body.shop.promotions[0].id}`, { token: owner.token });
      assert.equal(removed.body.shop.promotions.length, 0);
    });
  });

  describe('shop search (D-63)', () => {
    const search = (query) => api('GET', `/api/search/shops?${new URLSearchParams(query)}`);
    const ids = (res) => res.body.shops.map((s) => s.id);
    let shopId;
    before(async () => { shopId = String((await Shop.findOne({ ownerId: owner.id }).lean())._id); });

    test('keywords match the name, the category and catalogue items; only approved shops', async () => {
      assert.ok(ids(await search({ q: 'Test Electric' })).includes(shopId));
      assert.ok(ids(await search({ q: 'inc5-electrical' })).includes(shopId), 'category name');
      assert.ok(ids(await search({ q: 'Wiring service' })).includes(shopId), 'item name');
      assert.equal(ids(await search({ q: 'Second Shop' })).length, 0, 'the pending shop is hidden');
    });

    test('with a point, only shops inside the radius, with distance', async () => {
      const near = await search({ q: 'Test Electric', lat: BASE.lat, lng: BASE.lng, radiusKm: 5 });
      const card = near.body.shops.find((s) => s.id === shopId);
      assert.equal(card.distanceKm, 0);
      assert.equal(card.isOpenNow, true);
      const far = north(30);
      assert.equal(ids(await search({ q: 'Test Electric', lat: far.lat, lng: far.lng, radiusKm: 5 })).includes(shopId), false);
    });

    test('a suspended owner\'s shop is hidden from search and its page', async () => {
      await User.updateOne({ _id: owner.id }, { $set: { status: 'suspended' } });
      try {
        assert.equal(ids(await search({ q: 'Test Electric' })).includes(shopId), false);
        assert.equal((await api('GET', `/api/shops/${shopId}`)).status, 404);
      } finally {
        await User.updateOne({ _id: owner.id }, { $set: { status: 'active' } });
      }
    });

    test('bad search input is refused', async () => {
      assert.equal((await search({ lat: 30 })).status, 400);
      assert.equal((await search({ radiusKm: 100 })).status, 400);
    });
  });

  describe('job emails (FR-8.2) and messages (FR-8.3)', () => {
    let jobId;

    test('hiring and completion are emailed; the notification records it', async () => {
      testOutbox.length = 0;
      jobId = await finishedJob({ confirm: false });
      const to = (who) => testOutbox.filter((m) => m.to === who.email).map((m) => m.subject);
      assert.deepEqual(to(provider), ['Community Hub: You are hired']);
      assert.deepEqual(to(customer), ['Community Hub: Job completed']);
      assert.match(testOutbox.find((m) => m.to === customer.email).text, /\/jobs\//);
      const hired = await Notification.findOne({ userId: provider.id, type: 'offer_accepted' }).sort({ createdAt: -1 }).lean();
      assert.equal(hired.emailSent, true);
    });

    test('the two job parties exchange messages; others cannot read them', async () => {
      const sent = await api('POST', `/api/jobs/${jobId}/messages`, { token: customer.token, body: { text: 'Thank you, the tap works' } });
      assert.equal(sent.status, 201, sent.text);
      assert.equal(sent.body.message.mine, true);
      assert.equal((await api('GET', `/api/jobs/${jobId}`, { token: provider.token })).body.job.unreadMessages, 1);

      const list = await api('GET', `/api/jobs/${jobId}/messages`, { token: provider.token });
      assert.equal(list.body.canSend, true);
      assert.equal(list.body.messages[0].mine, false);
      assert.equal((await api('GET', `/api/jobs/${jobId}`, { token: provider.token })).body.job.unreadMessages, 0, 'read now');

      assert.equal((await api('GET', `/api/jobs/${jobId}/messages`, { token: otherUser.token })).status, 404);
      assert.equal((await api('POST', `/api/jobs/${jobId}/messages`, { token: customer.token, body: { text: '' } })).status, 400);
    });

    test('no messages before hiring or after a cancellation', async () => {
      const open = await api('POST', '/api/jobs', {
        token: customer.token,
        body: { categoryId: String(serviceCat._id), description: 'Bathroom shower needs a new fitting', lat: BASE.lat, lng: BASE.lng },
      });
      const openId = open.body.job.id;
      assert.equal((await api('POST', `/api/jobs/${openId}/messages`, { token: customer.token, body: { text: 'Hi' } })).status, 404);

      const offer = await api('POST', `/api/jobs/${openId}/offers`, { token: provider.token, body: { price: 500, estimatedTime: '1 hour' } });
      await api('PATCH', `/api/offers/${offer.body.offer.id}/accept`, { token: customer.token });
      await api('POST', `/api/jobs/${openId}/messages`, { token: provider.token, body: { text: 'Coming at 5' } });
      await api('PATCH', `/api/jobs/${openId}/status`, { token: customer.token, body: { action: 'cancel', reason: 'Fixed it myself' } });
      assert.equal((await api('POST', `/api/jobs/${openId}/messages`, { token: customer.token, body: { text: 'Sorry' } })).status, 409);
      const list = await api('GET', `/api/jobs/${openId}/messages`, { token: customer.token });
      assert.equal(list.body.canSend, false);
      assert.equal(list.body.messages.length, 1);
    });
  });

  describe('provider reviews (FR-7.1, FR-7.3 to FR-7.5, BR-2, D-58)', () => {
    let jobId;
    let reviewId;
    const review = (who, body) => api('POST', '/api/reviews', { token: who.token, body: { targetType: 'provider', ...body } });

    test('a job that is not confirmed cannot be reviewed', async () => {
      const unconfirmed = await finishedJob({ confirm: false });
      const res = await review(customer, { jobId: unconfirmed, rating: 5 });
      assert.equal(res.status, 409);
    });

    test('only the customer reviews, once, and abusive words are refused', async () => {
      jobId = await finishedJob();
      assert.equal((await review(provider, { jobId, rating: 5 })).status, 403);
      assert.equal((await review(otherUser, { jobId, rating: 5 })).status, 404);
      assert.equal((await review(customer, { jobId, rating: 6 })).status, 400);

      const rude = await review(customer, { jobId, rating: 1, comment: 'He is a kamina' });
      assert.equal(rude.status, 400);
      assert.ok(rude.body.errors.comment);
      assert.equal(await Review.countDocuments({ jobId }), 0, 'nothing saved');

      const ok = await review(customer, { jobId, rating: 4, comment: 'Good work, came on time' });
      assert.equal(ok.status, 201, ok.text);
      reviewId = ok.body.review.id;
      assert.equal((await review(customer, { jobId, rating: 5 })).status, 409);

      const profile = await ProviderProfile.findOne({ userId: provider.id }).lean();
      assert.equal(profile.ratingAvg, 4);
      assert.equal(profile.ratingCount, 1);
      assert.ok(await Notification.exists({ userId: provider.id, type: 'review_received' }));
    });

    test('the review is edited inside the window and listed publicly', async () => {
      const edited = await api('PATCH', `/api/reviews/${reviewId}`, { token: customer.token, body: { rating: 5 } });
      assert.equal(edited.status, 200, edited.text);
      assert.equal((await ProviderProfile.findOne({ userId: provider.id }).lean()).ratingAvg, 5);
      assert.equal((await api('PATCH', `/api/reviews/${reviewId}`, { token: otherUser.token, body: { rating: 1 } })).status, 404);

      const list = await api('GET', `/api/reviews?providerId=${provider.profileId}`);
      assert.equal(list.body.total, 1);
      assert.equal(list.body.reviews[0].reviewerName, customer.name);
      const mine = await api('GET', `/api/reviews/mine?jobId=${jobId}`, { token: customer.token });
      assert.equal(mine.body.review.id, reviewId);
    });

    test('after 14 days from confirmation it can no longer be written or edited', async () => {
      await JobRequest.updateOne({ _id: jobId }, { $set: { confirmedAt: new Date(Date.now() - 15 * DAY) } });
      assert.equal((await api('PATCH', `/api/reviews/${reviewId}`, { token: customer.token, body: { rating: 3 } })).status, 409);
      const late = await finishedJob();
      await JobRequest.updateOne({ _id: late }, { $set: { confirmedAt: new Date(Date.now() - 15 * DAY) } });
      assert.equal((await review(customer, { jobId: late, rating: 3 })).status, 409);
    });

    test('the provider replies once (FR-7.5)', async () => {
      assert.equal((await api('POST', `/api/reviews/${reviewId}/reply`, { token: owner.token, body: { text: 'Thanks' } })).status, 404);
      const reply = await api('POST', `/api/reviews/${reviewId}/reply`, { token: provider.token, body: { text: 'Thank you!' } });
      assert.equal(reply.status, 200, reply.text);
      assert.equal(reply.body.review.reply.text, 'Thank you!');
      assert.equal((await api('POST', `/api/reviews/${reviewId}/reply`, { token: provider.token, body: { text: 'Again' } })).status, 409);
      const received = await api('GET', '/api/reviews/received', { token: provider.token });
      assert.equal(received.body.reviews[0].reply.text, 'Thank you!');
    });
  });

  describe('shop reviews (FR-7.2, D-59)', () => {
    let shopId;
    let reviewId;
    before(async () => { shopId = String((await Shop.findOne({ ownerId: owner.id }).lean())._id); });
    const review = (who, body) => api('POST', '/api/reviews', { token: who.token, body: { targetType: 'shop', shopId, ...body } });

    test('any member except the owner reviews an approved shop once', async () => {
      assert.equal((await review(owner, { rating: 5 })).status, 403);
      const pendingShop = String((await Shop.findOne({ ownerId: owner2.id }).lean())._id);
      assert.equal((await api('POST', '/api/reviews', { token: customer.token, body: { targetType: 'shop', shopId: pendingShop, rating: 5 } })).status, 404);

      const first = await review(customer, { rating: 4, comment: 'Good prices' });
      assert.equal(first.status, 201, first.text);
      reviewId = first.body.review.id;
      assert.equal((await review(customer, { rating: 5 })).status, 409);
      assert.equal((await review(provider, { rating: 2 })).status, 201, 'providers are members too');

      const shop = await api('GET', `/api/shops/${shopId}`);
      assert.equal(shop.body.shop.ratingCount, 2);
      assert.equal(shop.body.shop.ratingAvg, 3);
    });

    test('the reviewer edits, the owner replies once, the public list shows both', async () => {
      await api('PATCH', `/api/reviews/${reviewId}`, { token: customer.token, body: { rating: 5, comment: 'Great prices' } });
      assert.equal((await api('GET', `/api/shops/${shopId}`)).body.shop.ratingAvg, 3.5);
      assert.equal((await api('POST', `/api/reviews/${reviewId}/reply`, { token: owner.token, body: { text: 'Shukriya' } })).status, 200);
      assert.equal((await api('POST', `/api/reviews/${reviewId}/reply`, { token: owner.token, body: { text: 'Shukriya again' } })).status, 409);
      const list = await api('GET', `/api/reviews?shopId=${shopId}`);
      assert.equal(list.body.total, 2);
      assert.equal(list.body.reviews.find((r) => r.id === reviewId).reply.text, 'Shukriya');
      assert.equal((await api('GET', '/api/reviews')).status, 400, 'a provider or a shop is needed');
    });
  });

  describe('reports (FR-7.6)', () => {
    test('a member reports content once; own or missing content is refused', async () => {
      const shopId = String((await Shop.findOne({ ownerId: owner.id }).lean())._id);
      const body = { targetType: 'shop', targetId: shopId, reason: 'Wrong address' };
      assert.equal((await api('POST', '/api/reports', { body })).status, 401);
      const res = await api('POST', '/api/reports', { token: customer.token, body });
      assert.equal(res.status, 201, res.text);
      assert.equal(res.body.report.status, 'open');
      const saved = await Report.findById(res.body.report.id).lean();
      assert.equal(String(saved.ownerId), owner.id);

      assert.equal((await api('POST', '/api/reports', { token: customer.token, body })).status, 409);
      assert.equal((await api('POST', '/api/reports', { token: owner.token, body })).status, 400);
      assert.equal((await api('POST', '/api/reports', {
        token: customer.token, body: { ...body, targetId: '000000000000000000000000' },
      })).status, 404);
      assert.equal((await api('POST', '/api/reports', { token: customer.token, body: { ...body, reason: '' } })).status, 400);
    });
  });

  describe('provider monthly summary (FR-4.5, D-64)', () => {
    test('shows this month\'s confirmed jobs, reviews and reliability', async () => {
      assert.equal((await api('GET', '/api/providers/me/summary', { token: customer.token })).status, 403);
      const res = await api('GET', '/api/providers/me/summary', { token: provider.token });
      assert.equal(res.status, 200, res.text);
      const s = res.body.summary;
      assert.match(s.month, /^\d{4}-\d{2}$/);
      // Both confirmed jobs had confirmedAt moved back 15 days above, so whether they
      // count depends on today's date; the expected number uses the same month range.
      const { from, to } = monthRange();
      const expected = await JobRequest.countDocuments({
        assignedProviderId: provider.id, status: 'Completed', confirmedAt: { $gte: from, $lt: to },
      });
      assert.equal(s.completedJobs, expected);
      assert.equal(s.ratingCount, 1);
      assert.equal(s.ratingAvg, 5);
      // Hired 5 times; the customer cancelled one, which is not counted (BR-4, D-44).
      assert.equal(s.acceptedJobsTotal, 4);
      assert.equal(s.completedJobsTotal, 2);
      assert.equal(s.reliability, 0.5);
    });
  });
});
