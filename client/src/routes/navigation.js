// Navigation links for the common navigation bar (UI-1). One bar for everyone; the
// links change with the role. Page groups follow SDD Figure 4.2 (presentation layer).
// `increment` says which SDD increment builds the page, for pages not built yet.

export const ROLES = Object.freeze({
  GUEST: 'guest',
  USER: 'user',
  PROVIDER: 'provider',
  SHOP_OWNER: 'shop_owner',
  ADMIN: 'admin',
});

export const NAV_LINKS = Object.freeze({
  guest: [
    { key: 'search', to: '/search', increment: 2 },
    { key: 'map', to: '/map', increment: 2 },
    { key: 'shops', to: '/shops', increment: 5 },
    { key: 'becomeProvider', to: '/register?role=provider' },
  ],
  user: [
    { key: 'search', to: '/search', increment: 2 },
    { key: 'postJob', to: '/jobs/new', increment: 3 },
    { key: 'myJobs', to: '/jobs', increment: 3 },
    { key: 'offers', to: '/offers', increment: 3 },
    { key: 'reviews', to: '/reviews', increment: 5 },
  ],
  provider: [
    { key: 'dashboard', to: '/provider', increment: 3 },
    { key: 'requests', to: '/provider/requests', increment: 3 },
    { key: 'profile', to: '/provider/profile', increment: 2 },
    { key: 'verification', to: '/provider/verification', increment: 2 },
  ],
  shop_owner: [
    { key: 'shopEditor', to: '/shop', increment: 5 },
    { key: 'catalogue', to: '/shop/catalogue', increment: 5 },
    { key: 'shopOffers', to: '/shop/promotions', increment: 5 },
  ],
  admin: [
    { key: 'verifications', to: '/admin/verifications', increment: 6 },
    { key: 'reports', to: '/admin/reports', increment: 6 },
    { key: 'categories', to: '/admin/categories', increment: 6 },
    { key: 'aiModel', to: '/admin/ai-model', increment: 6 },
  ],
});

export function linksForRole(role) {
  return NAV_LINKS[role] ?? NAV_LINKS.guest;
}

// Pages reached from buttons rather than the navigation bar, not built yet.
const OTHER_PLANNED = [
  { path: '/providers/:id', increment: 2 },
  { path: '/account', increment: 2, signedIn: true },
  { path: '/notifications', increment: 5, signedIn: true },
];

// Every planned (not yet built) page with its increment and who may open it:
// roles = null means anyone; otherwise the roles whose navigation lists the page.
export function plannedPages() {
  const pages = new Map();
  for (const [role, links] of Object.entries(NAV_LINKS)) {
    for (const { to, increment } of links) {
      if (!increment) continue; // already built
      const path = to.split('?')[0];
      const page = pages.get(path) ?? { path, increment, roles: [] };
      if (role === ROLES.GUEST) page.public = true;
      else page.roles.push(role);
      pages.set(path, page);
    }
  }
  const signedInRoles = Object.values(ROLES).filter((r) => r !== ROLES.GUEST);
  for (const p of OTHER_PLANNED) pages.set(p.path, { path: p.path, increment: p.increment, roles: p.signedIn ? signedInRoles : [], public: !p.signedIn });
  return [...pages.values()].map(({ path, increment, roles, public: open }) => ({ path, increment, roles: open ? null : roles }));
}
