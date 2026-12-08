// FR-2.1: the home search sends keyword, category and area, and nothing else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchQuery } from '../../src/utils/searchQuery.js';

test('all three FR-2.1 fields go into the query', () => {
  assert.equal(
    buildSearchQuery({ keyword: ' AC not cooling ', category: 'abc123', area: 'Block C' }),
    '?q=AC+not+cooling&category=abc123&area=Block+C'
  );
});

test('empty fields are left out', () => {
  assert.equal(buildSearchQuery({ keyword: '  ', category: '', area: 'Vehari' }), '?area=Vehari');
  assert.equal(buildSearchQuery({}), '');
});

test('Roman Urdu keywords are passed through unchanged (FR-2.2)', () => {
  assert.equal(buildSearchQuery({ keyword: 'bijli ka kaam' }), '?q=bijli+ka+kaam');
});
