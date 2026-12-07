// SDD UI-5 display formats, distance and category-name rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPrice, formatDate, formatDistance, categoryName } from '../../src/utils/format.js';

test('prices are shown in Rs. with thousands separators', () => {
  assert.equal(formatPrice(1500), 'Rs. 1,500');
  assert.equal(formatPrice(800), 'Rs. 800');
  assert.equal(formatPrice(125000.4), 'Rs. 125,000');
  assert.equal(formatPrice(NaN), '');
});

test('dates are shown as DD/MM/YYYY', () => {
  assert.equal(formatDate(new Date(2026, 11, 7)), '07/12/2026');
  assert.equal(formatDate('2026-01-05T10:00:00'), '05/01/2026');
  assert.equal(formatDate('not a date'), '');
});

test('distances use metres below 1 km and one decimal above', () => {
  assert.equal(formatDistance(0.8), '800 m');
  assert.equal(formatDistance(2.5), '2.5 km');
  assert.equal(formatDistance(-1), '');
});

test('Urdu shows nameUrdu; English and Hindi show name (D-15)', () => {
  const c = { name: 'Plumber', nameUrdu: 'پلمبر' };
  assert.equal(categoryName(c, 'ur'), 'پلمبر');
  assert.equal(categoryName(c, 'hi'), 'Plumber');
  assert.equal(categoryName({ name: 'Welder' }, 'ur'), 'Welder');
});
