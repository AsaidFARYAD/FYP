// UI-1: one navigation bar whose links depend on the role; every link has a translation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAV_LINKS, ROLES, linksForRole } from '../../src/routes/navigation.js';

const load = (code) => JSON.parse(readFileSync(new URL(`../../src/i18n/locales/${code}.json`, import.meta.url), 'utf8'));

test('every role, including guest, has navigation links', () => {
  for (const role of Object.values(ROLES)) assert.ok(linksForRole(role).length > 0, role);
});

test('the four SDD roles plus guest, and no other', () => {
  assert.deepEqual(Object.keys(NAV_LINKS).sort(), ['admin', 'guest', 'provider', 'shop_owner', 'user']);
});

test('unknown roles fall back to the guest links', () => {
  assert.equal(linksForRole('superuser'), NAV_LINKS.guest);
});

test('every link label exists in all three languages', () => {
  for (const code of ['en', 'ur', 'hi']) {
    const nav = load(code).nav;
    for (const links of Object.values(NAV_LINKS)) for (const l of links) assert.ok(nav[l.key], `${code}: nav.${l.key}`);
  }
});

import { PLANNED_PAGES } from '../../src/routes/navigation.js';

test('built pages are not listed as planned (every page is built since Increment 6)', () => {
  const byPath = Object.fromEntries(PLANNED_PAGES.map((p) => [p.path, p]));
  for (const built of ['/register', '/search', '/account', '/provider/profile', '/jobs', '/provider', '/notifications',
    '/shops', '/shop', '/shop/catalogue', '/shop/promotions', '/admin', '/admin/verifications', '/admin/ai-model']) {
    assert.equal(byPath[built], undefined, `${built} is built, not planned`);
  }
});

test('every navigation link goes to a built or planned page', () => {
  // Built pages (AppRoutes.jsx). Increment 2 added search, map, account and the provider
  // pages; Increment 3 the job pages, the provider dashboard and notifications;
  // Increment 5 the shop pages and the received-reviews pages; Increment 6 the admin pages.
  const built = ['/', '/register', '/search', '/map', '/account', '/provider/profile', '/provider/verification',
    '/jobs/new', '/jobs', '/provider', '/provider/requests', '/notifications',
    '/shops', '/shop', '/shop/catalogue', '/shop/promotions', '/shop/reviews', '/provider/reviews',
    '/admin', '/admin/verifications', '/admin/shops', '/admin/reports', '/admin/users', '/admin/categories', '/admin/ai-model'];
  const planned = PLANNED_PAGES.map((p) => p.path);
  for (const links of Object.values(NAV_LINKS)) {
    for (const { to } of links) assert.ok([...built, ...planned].includes(to.split('?')[0]), to);
  }
});
