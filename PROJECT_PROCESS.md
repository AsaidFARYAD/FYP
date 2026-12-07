# Project process log

A record of each completed phase: what was done, how it was verified, and what is still open.
Functional requirements come from the SDD. Decisions beyond it are in [docs/decisions-log.md](docs/decisions-log.md).

## Status overview

| Area | Status |
|---|---|
| Project setup (client / server / ai-service) | Done |
| Increment 1 backend (models, auth, categories, seeds) | Done: 67 server tests passing |
| Frontend UI build | **Phase 2 (design system + homepage) done.** Phase 3 waits for review |
| Increments 2–6 backend | Not started |
| Git | Not initialised (milestones cannot be committed yet) |

---

## Frontend UI build

### Phase 1: Inspection (2026-12-07), complete

**Existing frontend**
- React 19.3.1, Vite 8.4.1, Tailwind CSS 4.3.5 (`@tailwindcss/vite`) installed. The production build succeeds (219 kB JS, 5 kB CSS).
- Only a setup-check screen (`App.jsx`) exists. There are no routes, layouts, components or pages; the planned folders under `client/src` are empty.
- Centralised translation files exist (`src/i18n/locales/en|ur|hi.json`, 3 keys each) with `languages.js` (direction per language) and a key-parity test (4 tests passing).
- `vite.config.js` proxies `/api` to the Express server on port 5000.

**Backend APIs available for the frontend now (Increment 1)**
- `/api/auth/register`, `verify-email`, `resend-verification`, `login`, `forgot`, `reset`
- `/api/users/me`
- `/api/categories` (public), `/api/admin/categories` (admin)
- Every other screen (search, profiles, jobs, offers, shops, reviews, notifications, messages, admin queues, AI) has **no backend yet**. Those screens will use clearly labelled preview data until their increment is built.

**Findings recorded for approval:** see the inspection report in the conversation of 2026-12-07 (dependencies to approve, SDD constraints on the UI, implementation plan).

### Phase 2: Design system, public layout and homepage (2026-12-07), complete

**Built (client/src)**
- Design tokens in `styles/index.css`: purple brand scale, surface/ink colours, shadows, radius, animations, glass and 3D utilities (mirrored for RTL), and Urdu/Hindi font switching.
- i18n setup in `i18n/index.js`: EN/UR/HI, choice saved in localStorage, `<html lang/dir>` updated on every switch. All text is in `locales/*.json`.
- UI components (`components/ui`): Button, Input/Select/Textarea, Card, Badge, Skeleton/Spinner/EmptyState/PreviewBadge, Modal, Table, Tabs, Toast, Avatar/Rating.
- Domain cards: ProviderCard (no phone, SEC-6), ShopCard, JobCard, OfferCard, Job/Offer status badges, NotificationItem.
- Layout: Logo, LanguageSelector, Navbar (transparent over hero, glass on scroll, mobile menu), Footer, PublicLayout. Routes in `routes/router.jsx`; unbuilt screens show ComingSoonPage.
- Homepage: 3D-inspired hero with search (sends to `/search?q=&area=`), **categories from the real API** (loading, error and empty states), how it works, recommended providers and local shops (**preview data, badged**), provider/shop join cards, CTA.
- Dev-only `/design-system` catalogue page (not included in production routes).

**Verified**
- `npm test` (client): 5 pass. Tests cover locale key parity and a new check that every `t('key')` used in code exists in en.json.
- `npm run build`: succeeds. Bundle is 503 kB (warning above 500 kB). Route lazy-loading is planned in Phase 3.
- Browser (desktop and 375 px mobile): no console errors with the API running; no horizontal overflow in EN, UR and HI; Urdu switches to RTL with Naskh font and Urdu category names from the API; mobile menu works; modal (Escape, focus return, scroll lock) and toasts work.
- Fixed during testing: OfferCard name squeezed by price; JobCard budget wrapping and invalid `dd` markup; Modal re-focusing on parent re-render; section "See all" button stretching on mobile.

**Notes / open**
- `server/.env` values are still empty, so `npm run dev:server` fails until MONGODB_URI, JWT_SECRET and AI_SERVICE_API_KEY are filled in. The browser test used temporary values and a separate `community_hub_preview` database seeded with the 15 categories; `server/.env` was not changed.
- Hero search links to `/search`, which is built in Phase 3.
