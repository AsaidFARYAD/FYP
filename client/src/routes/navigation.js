// Navigation links for the common navigation bar (UI-1). One bar for everyone; the
// links change with the role. Page groups follow SDD Figure 4.2 (presentation layer).

export const ROLES = Object.freeze({
  GUEST: 'guest',
  USER: 'user',
  PROVIDER: 'provider',
  SHOP_OWNER: 'shop_owner',
  ADMIN: 'admin',
});

export const NAV_LINKS = Object.freeze({
  guest: [
    { key: 'search', to: '/search' },
    { key: 'map', to: '/map' },
    { key: 'shops', to: '/shops' },
    { key: 'becomeProvider', to: '/register?role=provider' },
  ],
  user: [
    { key: 'search', to: '/search' },
    { key: 'postJob', to: '/jobs/new' },
    { key: 'myJobs', to: '/jobs' },
    { key: 'offers', to: '/offers' },
    { key: 'reviews', to: '/reviews' },
  ],
  provider: [
    { key: 'dashboard', to: '/provider' },
    { key: 'requests', to: '/provider/requests' },
    { key: 'profile', to: '/provider/profile' },
    { key: 'verification', to: '/provider/verification' },
  ],
  shop_owner: [
    { key: 'shopEditor', to: '/shop' },
    { key: 'catalogue', to: '/shop/catalogue' },
    { key: 'shopOffers', to: '/shop/promotions' },
  ],
  admin: [
    { key: 'verifications', to: '/admin/verifications' },
    { key: 'reports', to: '/admin/reports' },
    { key: 'categories', to: '/admin/categories' },
    { key: 'aiModel', to: '/admin/ai-model' },
  ],
});

export function linksForRole(role) {
  return NAV_LINKS[role] ?? NAV_LINKS.guest;
}

// Pages that are planned but not built yet. Each one shows "Coming soon (Increment N)".
// roles: who may open it. null = anyone, including guests.
const SIGNED_IN = ['user', 'provider', 'shop_owner', 'admin'];

export const PLANNED_PAGES = Object.freeze([
  // Public pages
  { path: '/search', increment: 2, roles: null },
  { path: '/map', increment: 2, roles: null },
  { path: '/providers/:id', increment: 2, roles: null },
  { path: '/shops', increment: 5, roles: null },
  // Any signed-in member
  { path: '/account', increment: 2, roles: SIGNED_IN },
  { path: '/notifications', increment: 5, roles: SIGNED_IN },
  // User pages
  { path: '/jobs/new', increment: 3, roles: ['user'] },
  { path: '/jobs', increment: 3, roles: ['user'] },
  { path: '/offers', increment: 3, roles: ['user'] },
  { path: '/reviews', increment: 5, roles: ['user'] },
  // Provider pages
  { path: '/provider', increment: 3, roles: ['provider'] },
  { path: '/provider/requests', increment: 3, roles: ['provider'] },
  { path: '/provider/profile', increment: 2, roles: ['provider'] },
  { path: '/provider/verification', increment: 2, roles: ['provider'] },
  // Shop owner pages
  { path: '/shop', increment: 5, roles: ['shop_owner'] },
  { path: '/shop/catalogue', increment: 5, roles: ['shop_owner'] },
  { path: '/shop/promotions', increment: 5, roles: ['shop_owner'] },
  // Admin pages
  { path: '/admin/verifications', increment: 6, roles: ['admin'] },
  { path: '/admin/reports', increment: 6, roles: ['admin'] },
  { path: '/admin/categories', increment: 6, roles: ['admin'] },
  { path: '/admin/ai-model', increment: 6, roles: ['admin'] },
]);
