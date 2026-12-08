# Project process log

A record of each completed phase: what was done, how it was verified, and what is still open.
Functional requirements come from the SDD. Decisions beyond it are in [docs/decisions-log.md](docs/decisions-log.md).

## Status overview

| Area | Status |
|---|---|
| Project setup (client / server / ai-service) | Done |
| Increment 1 backend (models, auth, categories, seeds) | Done: 67 server tests passing; Postman: 39/39 assertions pass (admin folder waits for seeded admin) |
| Frontend UI build | **Phase 1 (inspection) done.** **Phase 2 (design system + home page) built in code** from Figma direction B |
| Increments 2–6 backend | Not started |
| Git | Initialised 2026-12-07, branch `main`. Remote `origin` = github.com/AsaidFARYAD/FYP (public, not pushed yet) |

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


### Phase 2 attempt: rolled back (2026-12-07)
A coded purple/3D design system and homepage were built, then rolled back at the team's request: the UI will be designed in Figma first and Phase 2 redone from the approved frames. The client is back to its pre-Phase-2 state. The rolled-back code is kept in Git history (first commit `2388dba`) for reference only.

### Figma design: visual direction (2026-12-07)
- Figma file: https://www.figma.com/design/sTfz3ho3M4NQjNV0RBn29X (created and edited through the Figma integration).
- Three directions were built as real frames (desktop home, Urdu RTL mobile, notes): A Warm Marketplace, B Trusted Local, C Precision.
- **Direction B "Trusted Local" approved by the team.** Tokens, fonts and licences are recorded in decision D-24.
- Checked: Urdu RTL reading order for mixed numbers (numbers kept as separate LTR text), no phone numbers shown (SEC-6), sample data labelled.
- Not possible: copying Figma Community files (Untitled UI, Airbnb kit) through the integration; they were used as layout references only. Koala UI's Figma file is paid, so it was not used.

### Figma design system (2026-12-07), in progress
- Page "02 · Design system" created in the Figma file.
- Done and checked by screenshot: 18 colour variables and 17 size variables (spacing, radius, 40/48 px control heights); 19 text styles (EN Fraunces/Inter, UR Noto Nastaliq Urdu/Noto Sans Arabic, HI Noto Sans Devanagari; smallest body size 14 px for UI-2); a Foundations board; atom components bound to the variables: Button (4 variants × 2 sizes), Input (Default/Focus/Error, LTR and RTL, required * and error message under the field for UI-4), Chip, Badge (Verified/Available/Busy/Pending/Sample), Rating, Notification bell, Language switcher (EN/UR/HI).
- Not done: pattern components (role navigation bar, provider card, search bar, category tile). The Figma Starter plan's MCP tool-call limit was reached before they could be built. A first attempt failed on a script error, so a partial "Components · Patterns" board may be on the canvas; it is removed and rebuilt by the next attempt.

### Phase 2: design system and home page in code (2026-12-07)
Built from the approved direction B after the Figma plan limit was reached (D-25, D-26).

**Installed** (approved in D-23): `react-router`, `i18next`, `react-i18next`, `axios`.

**Built**
- Tokens in `client/src/styles/index.css` (same values as the Figma variables); per-language fonts (Fraunces/Inter, Noto Nastaliq Urdu/Noto Sans Arabic, Noto Sans Devanagari); `ltr-nums` keeps numbers left-to-right inside Urdu.
- i18n (`src/i18n/index.js`): EN/UR/HI, remembered in localStorage; `<html lang dir>` follow the language, so Urdu turns the page right-to-left.
- UI components (`components/ui`): Icon, Button (40/48 px, UI-2), TextField (required *, message under the field, UI-4), Badge, Rating, LanguageSwitcher.
- Layout: common NavBar with role-based links (UI-1, `routes/navigation.js`), mobile menu, Footer.
- Home page: photo hero with search (keyword, category, area — FR-2.1), trust row, categories **from the real `GET /api/categories?type=service`** with loading and error states, recommended providers (**clearly labelled sample data** until Increment 2; UI-3 fields; no phone, SEC-6), join band.
- `utils/format.js`: Rs. prices and DD/MM/YYYY dates (UI-5), distance, category name by language (D-15).
- Routes: home, "Coming soon (Increment N)" for planned pages, 404.
- Photos copied into `client/src/assets/photos` with `CREDITS.md` (Unsplash License).

**Verified**
- `npm test` (client): 15 passing (locale key parity, formats, navigation per role, search query).
- `npm run build`: succeeds (JS 409 kB, 133 kB gzip; CSS 27 kB).
- Checked in the browser at 1440 px, 1024 px and 375 px: English, Urdu (RTL, Nastaliq headings, numbers stay LTR, no horizontal scroll) and Hindi. Categories loaded from the running server.

**Not done yet**: login/register pages, AuthContext (the navbar shows guest links for everyone), and every page after the home page. The JS bundle (133 kB gzip) has not been measured against PER-3 on a real phone.

**Fix (2026-12-08): home search follows FR-2.1.** The first version had a "When?" field, but date and time belong to job posting (FR-3.1), not provider search. The search bar now has keyword (English or Roman Urdu, FR-2.2), category (loaded from `/api/categories`, shared with the category grid so it is fetched once) and area. `utils/searchQuery.js` builds `/search?q=&category=&area=`, leaving out empty fields. Checked in the browser: desktop, and Urdu on mobile with Urdu category names; one categories request per page.

### Increment 1 front end: accounts (2026-12-08), complete
**Built**
- `context/AuthContext.jsx`: keeps the JWT and the member (SDD 4.4); checks the token with `GET /api/users/me` on load; signs out on any 401 (D-27).
- `api/client.js` adds `Authorization: Bearer` to requests; `api/auth.js` wraps the Increment 1 endpoints.
- Pages: `/register` (role choice User / Service provider / Shop owner, never admin, SEC-8), `/login` (email or phone, FR-1.4), `/verify-email`, `/forgot-password`, `/reset-password` (FR-1.3, FR-1.6).
- `utils/validation.js` mirrors the server rules (FR-1.2) so mistakes show under each field (UI-4); server field errors (e.g. email or phone already used) show there too.
- Role guard `routes/RequireRole.jsx` (FR-1.5 on the client): role pages are limited to their roles; guests go to log in and come back. Login and sign-up redirect when already signed in.
- Navigation bar uses the real role; account menu with name, role and log out; banner asking unverified members to verify (FR-1.3, D-21) with "send a new link".
- 502/503/504 show "cannot reach the server" instead of a generic error.

**Verified**
- `npm test` (client): 23 passing (adds validation, planned-page guards, and a check that every translation key used in the code exists).
- `npm run build` succeeds.
- End to end in the browser against the local API and database: sign-up as provider → verification email printed by the API → wrong password refused → correct login by phone opens `/provider` with provider links and the verify banner → reload keeps the session → `/admin/verifications` shows "not available" → verification link verifies and the banner disappears → reusing the link is refused → log out clears the token → forgot password and reset in Urdu on mobile (mismatch message, then success). The throwaway test account was deleted from the local database afterwards.

**Why there is no map yet:** see D-28. The map (FR-2.5) belongs to Increment 2 search.

**Not done**: account/profile page (FR-1.9, Increment 2); the bell's unread count (notifications, Increment 5).

### Increment 1: Postman API tests and code simplification (2026-12-08)
**Postman (SDD Table 4.1):** collection `docs/postman/increment-1.postman_collection.json` (22 requests in 7 folders). Run with Newman 6 against the local API: 19 requests, 39 assertions, 0 failed; the 3 admin requests were skipped because no admin is seeded yet. Report: `docs/test-reports/increment-1-postman.md`. The test user the run created was deleted.

**Simplified for readability (same behaviour):**
- `routes/navigation.js`: the routes for unbuilt pages are now a plain written-out list (`PLANNED_PAGES`) instead of being generated from the navigation links.
- `context/AuthContext.jsx`: plain functions, no `useCallback`/`useMemo`; the token is read and saved in one place (`api/client.js`: `readToken`, `saveToken`).
- `hooks/useServiceCategories.js`: no shared cache; the home page loads the categories once and passes them to the search bar and the grid.
- `api/client.js`: comments explain each step.

**Verified:** client tests 24 passing (adds "every navigation link goes to a built or planned page"); build succeeds; browser check as a shop owner: login lands on `/shop`, reload keeps the session, `/provider` shows "not available", log out clears the token. The test account was deleted.

**Flaky server test found and fixed:** while re-checking the test count, the lockout test (UC-02) failed in 1 of 5 full runs. Cause: `node --test` runs test files at the same time, and when `categories.test.js` finished, its cleanup deleted every test user, including the one `auth.test.js` was still using. Fix: `npm test` and `npm run test:integration` now run the files one at a time (`--test-concurrency=1`). After the fix, 6 full runs in a row passed 67/67 against a local `community_hub_test` database (53 tests run when no test database is set).
