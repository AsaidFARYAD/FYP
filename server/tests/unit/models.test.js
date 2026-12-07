// Checks the 15 models against the SDD without a database connection
// (validateSync and schema inspection only).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import * as models from '../../src/models/index.js';
import { COLLECTIONS } from '../../src/constants/collections.js';
import { ROLES, REGISTERABLE_ROLES, JOB_STATUS, values } from '../../src/constants/enums.js';
import { SERVICE_CATEGORIES } from '../../src/database/seeds/serviceCategories.js';

const id = () => new mongoose.Types.ObjectId();
const point = { type: 'Point', coordinates: [72.35, 30.04] }; // Vehari [lng, lat]
const hasIndex = (model, fields, options = {}) =>
  model.schema.indexes().some(
    ([f, o]) =>
      JSON.stringify(f) === JSON.stringify(fields) &&
      Object.entries(options).every(([k, v]) => o[k] === v)
  );

describe('collections', () => {
  test('exactly 15 models, each bound to its exact SDD collection name', () => {
    const names = Object.values(models).map((m) => m.collection.name).sort();
    assert.equal(names.length, 15);
    assert.deepEqual(names, Object.values(COLLECTIONS).sort());
  });
});

describe('users', () => {
  const valid = () => ({
    name: 'Ali Raza', email: 'ALI@Example.com', phone: '03001234567',
    passwordHash: 'x'.repeat(60), role: ROLES.USER, area: 'Block C, Vehari',
  });

  test('a valid user passes and the email is lower-cased', () => {
    const user = new models.User(valid());
    assert.equal(user.validateSync(), undefined);
    assert.equal(user.email, 'ali@example.com');
    assert.equal(user.status, 'active');
    assert.equal(user.tokenVersion, 0);
    assert.equal(user.emailVerified, false);
  });

  test('phone must be 03XXXXXXXXX', () => {
    const err = new models.User({ ...valid(), phone: '+923001234567' }).validateSync();
    assert.ok(err?.errors.phone);
  });

  test('unknown roles are rejected', () => {
    const err = new models.User({ ...valid(), role: 'superadmin' }).validateSync();
    assert.ok(err?.errors.role);
  });

  test('admin can never be chosen at registration (SEC-8)', () => {
    assert.ok(!REGISTERABLE_ROLES.includes(ROLES.ADMIN));
    assert.deepEqual([...REGISTERABLE_ROLES].sort(), ['provider', 'shop_owner', 'user']);
  });

  test('sensitive fields are hidden by default (SDD 4.9.3)', () => {
    const { paths } = models.User.schema;
    assert.equal(paths.passwordHash.options.select, false);
    assert.equal(paths.emailToken.options.select, false);
    assert.equal(paths.resetToken.options.select, false);
  });

  test('email and phone are unique', () => {
    assert.equal(models.User.schema.paths.email.options.unique, true);
    assert.equal(models.User.schema.paths.phone.options.unique, true);
  });
});

describe('providerProfiles', () => {
  test('defaults follow the SDD and CNIC paths are hidden', () => {
    const p = new models.ProviderProfile({ userId: id() });
    assert.equal(p.validateSync(), undefined);
    assert.equal(p.serviceRadiusKm, 10);
    assert.equal(p.verification.status, 'unverified');
    const verification = models.ProviderProfile.schema.path('verification').schema;
    assert.equal(verification.path('cnicFront').options.select, false);
    assert.equal(verification.path('cnicBack').options.select, false);
  });

  test('limits: 5 categories, 6 work photos, radius 1-25 km', () => {
    const err = new models.ProviderProfile({
      userId: id(),
      categoryIds: [id(), id(), id(), id(), id(), id()],
      workPhotos: ['1', '2', '3', '4', '5', '6', '7'],
      serviceRadiusKm: 30,
    }).validateSync();
    assert.ok(err.errors.categoryIds && err.errors.workPhotos && err.errors.serviceRadiusKm);
  });

  test('reliability = completed / accepted (BR-4)', () => {
    assert.equal(new models.ProviderProfile({ userId: id() }).reliability(), 0);
    const p = new models.ProviderProfile({ userId: id(), acceptedJobs: 4, completedJobs: 3 });
    assert.equal(p.reliability(), 0.75);
  });

  test('indexes of Table 4.9', () => {
    assert.ok(hasIndex(models.ProviderProfile, { serviceLocation: '2dsphere' }));
    assert.ok(hasIndex(models.ProviderProfile, { categoryIds: 1, 'verification.status': 1 }));
  });
});

describe('jobRequests', () => {
  const valid = () => ({
    customerId: id(), categoryId: id(), description: 'AC is not cooling at all', location: point,
  });

  test('status values match FR-3.5 exactly and default to Open', () => {
    assert.deepEqual(values(JOB_STATUS), [
      'Open', 'Assigned', 'InProgress', 'Completed', 'Cancelled', 'Expired',
    ]);
    const job = new models.JobRequest(valid());
    assert.equal(job.validateSync(), undefined);
    assert.equal(job.status, 'Open');
    assert.equal(job.visibility, 'public');
  });

  test('description 10-1000 chars, at most 3 photos, budget range', () => {
    const err = new models.JobRequest({
      ...valid(), description: 'short', photos: ['1', '2', '3', '4'], budgetMin: 3000, budgetMax: 2000,
    }).validateSync();
    assert.ok(err.errors.description && err.errors.photos && err.errors.budgetMax);
  });

  test('coordinates must be valid [lng, lat]', () => {
    const err = new models.JobRequest({
      ...valid(), location: { type: 'Point', coordinates: [200, 30] },
    }).validateSync();
    assert.ok(err?.errors['location.coordinates']);
  });

  test('indexes of Table 4.9', () => {
    const J = models.JobRequest;
    assert.ok(hasIndex(J, { location: '2dsphere' }));
    assert.ok(hasIndex(J, { status: 1, categoryId: 1 }));
    assert.ok(hasIndex(J, { customerId: 1, createdAt: -1 }));
    assert.ok(hasIndex(J, { status: 1, expiresAt: 1 }));
  });
});

describe('offers and reviews', () => {
  test('one offer per provider per job (BR-7)', () => {
    assert.ok(hasIndex(models.Offer, { jobId: 1, providerId: 1 }, { unique: true }));
  });

  test('one review per job (BR-2): unique sparse jobId', () => {
    assert.ok(hasIndex(models.Review, { jobId: 1 }, { unique: true, sparse: true }));
  });

  test('rating must be a whole number from 1 to 5', () => {
    const base = { reviewerId: id(), targetType: 'shop', shopId: id() };
    assert.ok(new models.Review({ ...base, rating: 6 }).validateSync()?.errors.rating);
    assert.ok(new models.Review({ ...base, rating: 4.5 }).validateSync()?.errors.rating);
    assert.equal(new models.Review({ ...base, rating: 4 }).validateSync(), undefined);
  });

  test('a provider review needs providerId and jobId', () => {
    const err = new models.Review({ reviewerId: id(), targetType: 'provider', rating: 5 })
      .validateSync();
    assert.ok(err?.errors.providerId && err.errors.jobId);
    assert.equal(err.errors.shopId, undefined);
  });

  test('a shop review needs shopId but no jobId', () => {
    const err = new models.Review({ reviewerId: id(), targetType: 'shop', rating: 5 })
      .validateSync();
    assert.ok(err?.errors.shopId);
    assert.equal(err.errors.jobId, undefined);
  });
});

describe('settings', () => {
  test('defaults are the SDD values', () => {
    const s = new models.Setting({});
    assert.deepEqual(
      { w1: s.weights.w1, w2: s.weights.w2, w3: s.weights.w3, w4: s.weights.w4, w5: s.weights.w5 },
      { w1: 0.35, w2: 0.25, w3: 0.2, w4: 0.1, w5: 0.1 }
    );
    assert.equal(s.confidenceThreshold, 0.6);
    assert.equal(s.defaultRadiusKm, 10);
    assert.equal(s.jobExpiryDays, 7);
    assert.equal(s.autoConfirmHours, 48);
    assert.equal(s.reviewWindowDays, 14);
    assert.equal(s.directTimeoutHours, 2);
    assert.equal(s.reportThreshold, 3);
    assert.equal(s.reportWindowDays, 30);
  });
});

describe('seed data', () => {
  test('the 15 service categories of SDD 3.9, each with an Urdu name', () => {
    assert.equal(SERVICE_CATEGORIES.length, 15);
    assert.equal(new Set(SERVICE_CATEGORIES.map((c) => c.name)).size, 15);
    for (const c of SERVICE_CATEGORIES) assert.ok(c.nameUrdu, `${c.name} needs nameUrdu`);
    const valid = new models.Category({ ...SERVICE_CATEGORIES[0], type: 'service' });
    assert.equal(valid.validateSync(), undefined);
  });
});
