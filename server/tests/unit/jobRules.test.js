// The job state machine of SDD Figure 4.15 (FR-3.5): only the drawn moves are allowed.
import '../helpers/setupEnv.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canMove, ALLOWED_MOVES } from '../../src/modules/jobs/jobRules.js';
import { JOB_STATUS } from '../../src/constants/enums.js';
import { distanceKm, toGeoPoint } from '../../src/utils/geo.js';

const { OPEN, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED, EXPIRED } = JOB_STATUS;

test('the moves of Figure 4.15 are allowed', () => {
  for (const [from, to] of [
    [OPEN, ASSIGNED], [OPEN, CANCELLED], [OPEN, EXPIRED],
    [ASSIGNED, IN_PROGRESS], [ASSIGNED, CANCELLED], [IN_PROGRESS, COMPLETED],
  ]) assert.equal(canMove(from, to), true, `${from} -> ${to}`);
});

test('every other move is refused', () => {
  for (const [from, to] of [
    [OPEN, IN_PROGRESS], [OPEN, COMPLETED], [ASSIGNED, OPEN], [ASSIGNED, COMPLETED],
    [IN_PROGRESS, CANCELLED], [COMPLETED, OPEN], [CANCELLED, OPEN], [EXPIRED, OPEN], ['Unknown', OPEN],
  ]) assert.equal(canMove(from, to), false, `${from} -> ${to}`);
});

test('Cancelled, Expired and Completed are final states', () => {
  for (const status of [CANCELLED, EXPIRED, COMPLETED]) assert.deepEqual(ALLOWED_MOVES[status], []);
});

test('distanceKm gives the straight-line distance', () => {
  const vehari = toGeoPoint({ lat: 30.045, lng: 72.35 });
  assert.equal(distanceKm(vehari, vehari), 0);
  assert.equal(distanceKm(vehari, toGeoPoint({ lat: 30.045 + 10 / 111.2, lng: 72.35 })), 10);
  assert.equal(distanceKm(vehari, null), null);
});
