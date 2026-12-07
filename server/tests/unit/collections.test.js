// Guards rule: exactly the 15 SDD collections, no organizations/memberships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLLECTIONS } from '../../src/constants/collections.js';

const SDD_COLLECTIONS = [
  'users', 'providerProfiles', 'categories', 'jobRequests', 'offers',
  'shops', 'catalogueItems', 'reviews', 'reports', 'notifications',
  'messages', 'trainingSamples', 'modelVersions', 'adminLogs', 'settings',
];

test('exactly the 15 collections of SDD Figure 4.21 are declared', () => {
  const declared = Object.values(COLLECTIONS);
  assert.equal(declared.length, 15);
  assert.deepEqual([...declared].sort(), [...SDD_COLLECTIONS].sort());
});

test('no collection outside the SDD is declared', () => {
  const declared = Object.values(COLLECTIONS);
  for (const forbidden of ['organizations', 'memberships']) {
    assert.ok(!declared.includes(forbidden), `${forbidden} must not exist`);
  }
});
