// The quick form checks for posting a job (FR-3.1) and sending an offer (FR-3.2)
// follow the server's rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateJob, validateOffer } from '../../src/utils/jobValidation.js';
import { formatBudget, formatDateTime } from '../../src/utils/format.js';

const job = (over = {}) => ({
  categoryId: 'abc', description: 'Fan is not working at all', location: { lat: 30, lng: 72 },
  preferredAt: '', budgetMin: '', budgetMax: '', ...over,
});

test('a complete job has no errors', () => {
  assert.deepEqual(validateJob(job()), {});
  assert.deepEqual(validateJob(job({ budgetMin: '500', budgetMax: '1500' })), {});
});

test('service, description of 10+ characters and a map point are required', () => {
  const errors = validateJob(job({ categoryId: '', description: 'short', location: null }));
  assert.deepEqual(Object.keys(errors).sort(), ['categoryId', 'description', 'location']);
});

test('the preferred time must be in the future and the budget range in order', () => {
  const errors = validateJob(job({ preferredAt: '2020-01-01T10:00', budgetMin: '2000', budgetMax: '100' }));
  assert.equal(errors.preferredAt, 'postJob.errors.preferredAt');
  assert.equal(errors.budgetMax, 'postJob.errors.budgetOrder');
  assert.equal(validateJob(job({ budgetMin: '-5' })).budgetMin, 'postJob.errors.budget');
  assert.equal(validateJob(job({ budgetMax: '12.5' })).budgetMax, 'postJob.errors.budget');
});

test('an offer needs a whole price and a time; the message is limited', () => {
  assert.deepEqual(validateOffer({ price: '1000', estimatedTime: '2 hours', message: '' }), {});
  const errors = validateOffer({ price: '', estimatedTime: ' ', message: 'x'.repeat(301) });
  assert.deepEqual(Object.keys(errors).sort(), ['estimatedTime', 'message', 'price']);
  assert.ok(validateOffer({ price: '99.5', estimatedTime: 'a', message: '' }).price);
});

test('budget and date-time formats (UI-5)', () => {
  assert.equal(formatBudget(500, 1500), 'Rs. 500 – Rs. 1,500');
  assert.equal(formatBudget(null, 800), '≤ Rs. 800');
  assert.equal(formatBudget(null, null), '');
  assert.equal(formatDateTime(new Date(2026, 11, 8, 9, 5)), '08/12/2026 09:05');
});
