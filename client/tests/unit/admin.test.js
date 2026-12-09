// Rules behind the admin pages (FR-9.3, AI-3, D-70, D-72, D-75, D-76).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  reasonError, accountActions, reportActions, shopActions, weightsSum, validateSettings, settingsToApi, percent,
} from '../../src/utils/admin.js';

const SETTINGS = {
  weights: { w1: '0.35', w2: '0.25', w3: '0.2', w4: '0.1', w5: '0.1' }, confidenceThreshold: '0.6',
  defaultRadiusKm: '10', dMaxKm: '10', jobExpiryDays: '7', autoConfirmHours: '48', reviewWindowDays: '14',
  directTimeoutHours: '2', reportThreshold: '3', reportWindowDays: '30',
};

test('a reason is needed and 3 to 500 characters', () => {
  assert.equal(reasonError(''), 'admin.errors.reasonRequired');
  assert.equal(reasonError('  ab '), 'admin.errors.reasonLength');
  assert.equal(reasonError('x'.repeat(501)), 'admin.errors.reasonLength');
  assert.equal(reasonError('Spam job'), null);
  assert.equal(reasonError('', { required: false }), null);
});

test('account actions follow the account states; admins have none', () => {
  assert.deepEqual(accountActions('active', 'user'), ['warn', 'suspend', 'block']);
  assert.deepEqual(accountActions('suspended', 'provider'), ['reinstate', 'block']);
  assert.deepEqual(accountActions('blocked', 'user'), []);
  assert.deepEqual(accountActions('active', 'admin'), []);
});

test('a profile report cannot be "hidden"; shop actions depend on the status', () => {
  assert.equal(reportActions('profile').includes('hide'), false);
  assert.equal(reportActions('review').includes('hide'), true);
  assert.deepEqual(shopActions('pending'), ['approve', 'reject']);
  assert.deepEqual(shopActions('suspended'), ['restore']);
  assert.deepEqual(shopActions('rejected'), []);
});

test('settings: weights add up to 1, numbers inside their limits', () => {
  assert.equal(weightsSum(SETTINGS.weights), 1);
  assert.deepEqual(validateSettings(SETTINGS), {});
  assert.equal(validateSettings({ ...SETTINGS, weights: { ...SETTINGS.weights, w1: '0.5' } }).weights, 'admin.errors.weightsSum');
  assert.equal(validateSettings({ ...SETTINGS, weights: { ...SETTINGS.weights, w2: '2' } })['weights.w2'], 'admin.errors.fraction');
  const bad = validateSettings({ ...SETTINGS, defaultRadiusKm: '30', jobExpiryDays: '2.5', confidenceThreshold: '' });
  assert.deepEqual(Object.keys(bad).sort(), ['confidenceThreshold', 'defaultRadiusKm', 'jobExpiryDays']);
});

test('settings are sent as numbers, with the reason only when given', () => {
  const out = settingsToApi(SETTINGS, '  Test ');
  assert.equal(out.weights.w1, 0.35);
  assert.equal(out.reportWindowDays, 30);
  assert.equal(out.reason, 'Test');
  assert.equal('reason' in settingsToApi(SETTINGS, ''), false);
});

test('metrics are shown as percentages', () => {
  assert.equal(percent(0.6533), '65.3%');
  assert.equal(percent(null), '–');
});
