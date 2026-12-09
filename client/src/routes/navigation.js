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
    { key: 'myJobs', to: '/jobs' }, // offers are compared on each job's page (FR-3.3)
    { key: 'shops', to: '/shops' }, // reviews are written on the job and shop pages (FR-7.1, FR-7.2)
  ],
  provider: [
    { key: 'dashboard', to: '/provider' },
    { key: 'requests', to: '/provider/requests' },
    { key: 'profile', to: '/provider/profile' },
    { key: 'verification', to: '/provider/verification' },
    { key: 'reviews', to: '/provider/reviews' },
  ],
  shop_owner: [
    { key: 'shopEditor', to: '/shop' },
    { key: 'catalogue', to: '/shop/catalogue' },
    { key: 'shopOffers', to: '/shop/promotions' },
    { key: 'reviews', to: '/shop/reviews' },
  ],
  // Module 9. Settings and the action log are opened from the dashboard.
  admin: [
    { key: 'dashboard', to: '/admin', end: true }, // only exact /admin
    { key: 'verifications', to: '/admin/verifications' },
    { key: 'shopApprovals', to: '/admin/shops' },
    { key: 'reports', to: '/admin/reports' },
    { key: 'members', to: '/admin/users' },
    { key: 'categories', to: '/admin/categories' },
    { key: 'aiModel', to: '/admin/ai-model' },
  ],
});

export function linksForRole(role) {
  return NAV_LINKS[role] ?? NAV_LINKS.guest;
}

// Pages that are planned but not built yet. Each one shows "Coming soon (Increment N)".
// roles: who may open it. null = anyone, including guests.
export const SIGNED_IN = ['user', 'provider', 'shop_owner', 'admin'];

// Every planned page is built since Increment 6, so the list is empty; the mechanism
// stays for pages added later.
export const PLANNED_PAGES = Object.freeze([]);
