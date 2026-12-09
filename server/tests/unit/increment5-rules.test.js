// Pure rules of Increment 5: shop open/closed (FR-5.4, D-62), the abusive-word
// check (FR-7.4, D-65) and the month used by the provider summary (FR-4.5, D-64).
import '../helpers/setupEnv.js';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isOpenNow } from '../../src/modules/shops/shopHours.js';
import { containsAbusiveWord } from '../../src/modules/reviews/abusiveWords.js';
import { monthRange } from '../../src/modules/providers/monthlySummary.service.js';

// A UTC instant for a Pakistan local time (UTC+5).
const pk = (iso) => new Date(new Date(`${iso}Z`).getTime() - 5 * 60 * 60 * 1000);
// 2026-12-07 is a Monday.

describe('shop open/closed (FR-5.4, D-62)', () => {
  const weekday = [{ day: 'mon', open: '09:00', close: '21:00' }];

  test('no timings means unknown (null)', () => {
    assert.equal(isOpenNow([], pk('2026-12-07T10:00')), null);
    assert.equal(isOpenNow(undefined), null);
  });

  test('open inside the hours, closed outside, closing time itself is closed', () => {
    assert.equal(isOpenNow(weekday, pk('2026-12-07T09:00')), true);
    assert.equal(isOpenNow(weekday, pk('2026-12-07T20:59')), true);
    assert.equal(isOpenNow(weekday, pk('2026-12-07T21:00')), false);
    assert.equal(isOpenNow(weekday, pk('2026-12-07T08:59')), false);
  });

  test('a day that is not listed is closed all day', () => {
    assert.equal(isOpenNow(weekday, pk('2026-12-08T10:00')), false); // Tuesday
  });

  test('uses Pakistan time, not UTC', () => {
    // 10:00 in Pakistan is 05:00 UTC; the shop is open.
    assert.equal(isOpenNow(weekday, new Date('2026-12-07T05:00:00Z')), true);
    // 22:00 UTC Monday is 03:00 Tuesday in Pakistan; closed.
    assert.equal(isOpenNow(weekday, new Date('2026-12-07T22:00:00Z')), false);
  });

  test('hours past midnight continue into the next day', () => {
    const night = [{ day: 'fri', open: '18:00', close: '02:00' }]; // 2026-12-11 is a Friday
    assert.equal(isOpenNow(night, pk('2026-12-11T23:30')), true);
    assert.equal(isOpenNow(night, pk('2026-12-12T01:59')), true); // Saturday early morning
    assert.equal(isOpenNow(night, pk('2026-12-12T02:00')), false);
    assert.equal(isOpenNow(night, pk('2026-12-11T17:00')), false);
    assert.equal(isOpenNow(night, pk('2026-12-11T01:00')), false); // Friday early morning: Thursday is closed
  });

  test('Sunday night to Monday morning wraps around the week', () => {
    const sun = [{ day: 'sun', open: '20:00', close: '01:00' }];
    assert.equal(isOpenNow(sun, pk('2026-12-07T00:30')), true); // Monday 00:30
  });
});

describe('abusive words (FR-7.4, D-65)', () => {
  test('finds listed English and Roman Urdu words as whole words, any case', () => {
    assert.equal(containsAbusiveWord('This guy is a BASTARD'), true);
    assert.equal(containsAbusiveWord('bilkul kamina banda hai'), true);
  });

  test('normal text, empty text and words that only contain a listed word pass', () => {
    assert.equal(containsAbusiveWord('Very good work, kaam acha kiya'), false);
    assert.equal(containsAbusiveWord(''), false);
    assert.equal(containsAbusiveWord(undefined), false);
    assert.equal(containsAbusiveWord('Shitake mushrooms'), false);
  });
});

describe('provider summary month (FR-4.5, D-64)', () => {
  test('the month follows Pakistan time at the month boundary', () => {
    // 30 Nov 20:00 UTC is 1 Dec 01:00 in Pakistan.
    const r = monthRange(new Date('2026-11-30T20:00:00Z'));
    assert.equal(r.month, '2026-12');
    assert.equal(r.from.toISOString(), '2026-11-30T19:00:00.000Z');
    assert.equal(r.to.toISOString(), '2026-12-31T19:00:00.000Z');
  });
});
