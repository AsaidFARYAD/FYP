# Project process log

A record of each completed phase: what was done, how it was verified, and what is still open.
Functional requirements come from the SDD. Decisions beyond it are in [docs/decisions-log.md](docs/decisions-log.md).

## Status overview

| Area | Status |
|---|---|
| Project setup (client / server / ai-service) | Done |
| Design (direction B "Trusted Local") | Done: chosen in Figma, built in code after the Figma plan limit (D-24 to D-26) |
| **Increment 1: Foundation** | **Done.** Backend, account pages (register, verify email, login, reset, role guards), Postman 39/39. Open: admin login untested until an admin is seeded (`npm run seed:admin`) |
| **Increment 2: Search and discovery** | **Done.** Backend (provider profile, photos, CNIC upload, account, search), pages (search with map, provider profile, My profile, verification, account), Postman 68/68. Open only: FR-2.6 suggestions (a "could"); FR-2.2 AI keywords belong to Increment 4 |
| **Increment 3: Jobs and offers** | **Done.** Backend (jobs, offers, hiring, direct requests, status, cancellation, notifications, scheduler), pages, browser check, Postman 113/113. Open: two accepts at the very same moment are not tested; recommended providers for a direct request come with Increment 4 (D-46) |
| **Increment 4: AI engine** | **Built and tested on a development sample.** AI service (text cleaning, TF-IDF + Naive Bayes, training with 80/20 test, model versions, matching score with reasons, `/predict-category`, `/recommend`), Express (suggestion, recommendations, 3-second fallback, training samples, search keywords), pages, availability (FR-4.4, missed in Increment 3), browser check, Postman 55/55. **Open:** the collected dataset (D-50): AI-1/AI-2 are not met on the 300-line development sample (accuracy 65%, top-3 85%) and must be measured on the real data; retraining from the admin page was added in Increment 6 (D-73) |
| Increment 5: Shops and trust | Done: backend, pages, browser check, Postman. Decisions D-58 to D-67 |
| **Increment 6: Administration** | **Done.** Decisions D-68 to D-76. Backend (queues, moderation, accounts, merge, statistics, retraining, settings, log, backup), eight admin pages in EN/UR/HI, browser check, Postman 113/113 |
| **Final requirements check** | **Done** (D-77): every SDD requirement checked, report in docs/test-reports/final-requirements-check.md. Open: collected dataset (AI-1/AI-2), deployment items, a short user test (USE-1/2), other browsers (COMP-1), FR-2.6 (a "could") |
| Tests (2026-12-10) | Server 193/193 with the test database (75 without it); AI service 35/35; client 41/41; production build succeeds; `npm run perf:check` passes |
| Git | Branch `main`, pushed to github.com/AsaidFARYAD/FYP (public). Latest work: service requests from providers (top row below; its id is in `git log`, a commit cannot contain its own id). Commit list below |

### Commits on `main`
| Commit | Date | What |
|---|---|---|
| latest | 2026-12-10 | Providers can request a service that is not listed; admin adds, matches or rejects it, D-82 |
| `a1ff9b5` | 2026-12-10 | Service slider with photos for all 15 services, D-81 |
| `c1e6c3c` | 2026-12-10 | Providers map on the home page, D-80 |
| `59b5f02` | 2026-12-10 | New logo (connected neighbours), browser-tab icon and brand files, D-79 |
| `48cb284` | 2026-12-09 | Deployment setup for Render + Atlas: render.yaml, API serves the built client, image sources in the security header, production start, 4 tests, guide, D-78 |
| `966b20a` | 2026-12-09 | README brought up to date: current test counts, 23 seeded categories, full API reference link, first AI model, Postman, performance, backup and dev commands |
| `a024728` | 2026-12-09 | Final requirements check: PER-2 limit, performance script and search speed, real top-rated providers on the home page, 360 px top bar, contrast, API reference, report |
| `a5371ca` | 2026-12-09 | Increment 6 admin pages, translations, browser fixes, Postman collection and report |
| `6651bec` | 2026-12-09 | Increment 6 backend: queues, moderation, accounts, merge, stats, retraining, settings, log, backup, D-76 |
| `daa76de` | 2026-12-09 | Increment 6 decisions D-68 to D-75 |
| `d8fee10` | 2026-12-09 | Increment 5 pages, browser check, Postman collection and report, D-67 |
| `deee58b` | 2026-12-09 | Increment 5 backend: shops, catalogue, promotions, shop search, reviews, reports, messages, email, monthly summary, D-66 |
| `020368c` | 2026-12-09 | Increment 5 decisions D-58 to D-65 |
| `5e67efb` | 2026-12-09 | Increment 4: AI engine, recommendations, fallback, availability, pages, tests, reports, D-50 to D-57 |
| `de97abb` | 2026-12-08 | Increment 3 Postman tests (collection, accounts script, report, D-49) |
| `291a5f0` | 2026-12-08 | Increment 3 browser check: fixes for notifications, prices, history layout |
| `3f419ce` | 2026-12-08 | Increment 3 pages: post job, my jobs, job page, provider dashboard and work, notifications |
| `2b08484` | 2026-12-08 | Increment 3 backend: jobs, offers, hiring, direct requests, status, notifications, scheduler |
| `03d4304` | 2026-12-08 | Increment 3 decisions D-37 to D-46 |
| `b723ebb` | 2026-12-08 | Increment 2 Postman tests (collection, test files, report) |
| `4e29c9d` | 2026-12-08 | Process log: status overview and commit list |
| `16073de` | 2026-12-08 | Increment 2 pages: search with map, provider profile, account |
| `4a8ca7f` | 2026-12-08 | Increment 2 backend: provider profile, photos, CNIC upload, account, search |
| `20a6ddd` | 2026-12-08 | Increment 1 Postman tests, simpler client auth code, flaky server test fixed |
| `af93e0b` | 2026-12-08 | Increment 1 account pages, session handling, role guards |
| `a729183` | 2026-12-07 | Home search follows FR-2.1 (keyword, category, area) |
| `19ac5a6` | 2026-12-07 | Merge of GitHub's initial README history |
| `707d384` | 2026-12-07 | Direction B design system and home page |
| `2bdfed9`, `2388dba` | 2026-12-07 | Increment 1 backend and AI service setup; first UI draft, rolled back |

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

### Figma design system (2026-12-07), stopped at the plan limit
- Page "02 · Design system" created in the Figma file.
- Done and checked by screenshot: 18 colour variables and 17 size variables (spacing, radius, 40/48 px control heights); 19 text styles (EN Fraunces/Inter, UR Noto Nastaliq Urdu/Noto Sans Arabic, HI Noto Sans Devanagari; smallest body size 14 px for UI-2); a Foundations board; atom components bound to the variables: Button (4 variants × 2 sizes), Input (Default/Focus/Error, LTR and RTL, required * and error message under the field for UI-4), Chip, Badge (Verified/Available/Busy/Pending/Sample), Rating, Notification bell, Language switcher (EN/UR/HI).
- Not done in Figma: pattern components (role navigation bar, provider card, search bar, category tile). The Figma Starter plan's MCP tool-call limit was reached first, and the team chose to design in code instead (D-25). These patterns now exist as React components. A partial "Components · Patterns" board may still be on the Figma canvas.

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

---

## Increment 2: Search and discovery

### Decisions taken before building (2026-12-08)
- **O-5 answered (D-29):** the provider profile is created on the provider's first save, not at registration. A provider appears in search only after choosing a service location.
- **Location (D-30):** set by a pin on the map or the browser's "Use my location". No geocoding service.
- **Extra endpoints (D-31)** and **best-match order (D-32)** recorded in the decisions log.

### Backend part 1 (2026-12-08): provider profile, own account, provider search
| Endpoint | Requirement | What it does |
|---|---|---|
| `GET /api/providers/me` | FR-1.7 | Provider's own profile; `null` before the first save |
| `PUT /api/providers/me` | FR-1.7 | Creates or replaces the profile: 1–5 active service categories, up to 10 skills, experience, bio, hours, service point, radius 1–25 km (default 10, BR-8), visit charge. Verification, ratings and job counts cannot be set |
| `GET /api/providers/:id` | FR-2.5 | Public profile. No CNIC paths, email, phone or verification note. Hidden if the account is not active |
| `GET /api/search/providers` | FR-2.1–2.4, BR-8 | Keyword (skills, bio, service names and keywords), category, searcher's point and radius; filters rating, verified, availability, max price; sort best, rating, distance; 20 per page |
| `PATCH /api/users/me` | FR-1.9 | Edit name, phone (unique), area, home location |
| `PATCH /api/users/me/password` | FR-1.9 | Needs the current password; other sessions end; returns a new token |
| `PATCH /api/users/me/deactivate` | FR-1.9 | Needs the password; logs out, blocks login, removes the provider from search |

**Search rule (FR-2.3, BR-8):** a provider is shown only if the account is active, a service location is set, the provider is inside the search radius, and the provider's own radius reaches the searcher. Search uses MongoDB `$geoNear` on the 2dsphere index. Result cards list their fields one by one, because an aggregation ignores `select: false`.

**Verified:** new file `server/tests/integration/providers-search.test.js` (15 tests): role guards, field errors, protected fields, public profile with no private data, radius rule, keyword and filters, distance sort, phone conflict, password change ending old sessions, deactivation. Full server suite: 82/82 pass against a local `community_hub_test` database, twice; 53/53 without it. Client tests 24/24. The test database is empty afterwards.

**Not done yet in Increment 2:**
- FR-2.2 (AI keyword mapping) belongs to Increment 4; FR-2.6 (suggestions when nothing is found) is a "could".
- Front end: search page with map (FR-2.5), provider profile page, "My profile" for providers, account page.
- Postman collection for these endpoints.

### Backend part 2 (2026-12-08): photos and CNIC upload
New dependency **multer 2.5.0** (MIT, approved by the team; `npm audit`: 0 vulnerabilities). Decision D-33.

| Endpoint | Requirement | What it does |
|---|---|---|
| `POST /api/providers/me/photo` | FR-1.7 | Sets or replaces the profile photo; the old file is deleted |
| `POST /api/providers/me/work-photos` | FR-1.7 | Adds work photos, at most 6 in total |
| `DELETE /api/providers/me/work-photos/:fileName` | FR-1.7 | Removes one work photo and its file |
| `POST /api/providers/me/verification` | FR-1.8, Fig. 4.14, 4.16 | CNIC front and back to the private folder; profile becomes Pending (202). Allowed from Unverified or Rejected; refused (409) when Pending or Verified |

- Every upload needs a saved profile first (D-29).
- Checks (SEC-3): only JPG, PNG or WebP, recognised by the file's first bytes (a renamed HTML file is refused), at most 2 MB each. Files get random names.
- Public photos are served at `/uploads/...`. CNIC images are in `storage/uploads/private`, which has no address at all (SEC-5).

**Verified:** new file `server/tests/integration/providers-uploads.test.js` (6 tests): role and profile checks, photo saved, served and replaced, fake and oversized files refused, the 6-photo limit, removal, CNIC stored privately and unreachable (also with `../`), Pending, refused while Pending or Verified, resubmission after Rejected deletes the old images. Tests write to a temporary folder that is removed afterwards. Full server suite 88/88 (twice) with the test database, 53/53 without. The real server starts, `/api/health` reports the database connected, and search answers.

**Next:** the Increment 2 pages (search with map, provider profile, "My profile" with photos and CNIC upload, account page), the Vite proxy for `/uploads`, and Postman tests for the new endpoints.

### Front end (2026-12-08): Increment 2 pages
New dependency **Leaflet 1.9.4** (BSD-2-Clause; named in the SDD, SI-3). Decisions D-34 to D-36. Backend change: the search accepts a typed `area` when no map point is sent (D-34, 1 new test).

| Page | Path | Who | Requirement |
|---|---|---|---|
| Search, list or map | `/search`, `/map` | anyone | FR-2.1–2.5: keyword, category, area, map point and radius, filters, sort, pages. All choices are kept in the address. Starts from the member's saved home location |
| Provider profile | `/providers/:id` | anyone | FR-2.5: photo, services, skills, charge, experience, hours, work photos, service area map. No phone or email (SEC-6) |
| My profile | `/provider/profile` | provider | FR-1.7: services (1–5), skills, experience, charge, hours, bio, service point and radius on the map, profile photo, up to 6 work photos |
| Verification | `/provider/verification` | provider | FR-1.8: both CNIC sides, then "Waiting for the administrator"; after rejection the note is shown and new pictures can be sent |
| My account | `/account` | any member | FR-1.9: name, phone, area, home location; change password; deactivate |

Shared pieces: `components/map/MapView.jsx` (Leaflet, names added as text, never as HTML), `components/map/LocationPicker.jsx` ("Use my location" or click), `SelectField`, `TextAreaField`, `Section`, `utils/images.js` (same rules as the server). The provider card now takes a search result; the home page samples use the same shape and stay labelled as samples until Increment 4. All new text is in English, Urdu and Hindi.

**Fixed while testing:** a server-refused file showed "try again" (now says which files are accepted); "1 providers found" (singular forms added); the profile page's lowercase "visit charge" label; on phones the filters pushed results far down (now behind a Filters button); logging out on a protected page landed on /login (D-36).

**Verified in the browser** against the local API and database, with two throwaway provider accounts:
- My profile: empty save shows the service error; services, skills, charge, hours, bio, map point with 10 km circle saved; profile photo and two work photos uploaded and shown through `/uploads`; one removed; an HTML file is refused in the browser, and a fake JPG is refused by the server with a clear message.
- Verification: one side only shows "Add the back of your CNIC"; both sides give "Waiting for the administrator". The pictures are in the private folder; `/uploads/...` and `../` paths cannot reach them (404/403).
- Search from the home page; desktop layout; choosing a point on the map shows distances; price filter with distance sort; map view with the point, circle and providers; profile page opened from a card, with no email or phone in the page.
- Account: phone used by another account is refused; name and home location saved (menu initial updates); wrong current password refused; password changed and this device stays signed in.
- Urdu: search page right-to-left, starts from the saved home location, distances stay left-to-right.
- Deactivate: token cleared, login refused (403), provider gone from search; logging out now lands on the home page.
- Console: only the expected 400/403/409 replies from the wrong inputs above.

Afterwards the two accounts, their profiles and all uploaded files were deleted (0 users, 0 profiles, upload folders empty) and the servers were stopped.

**Checks:** client tests 24/24; production build succeeds, main bundle 478 kB (map 150 kB loads only on map pages); server tests 89/89 with the test database, 53/53 without.

**Still open in Increment 2:** FR-2.6 suggestions ("could"); FR-2.2 AI keywords (Increment 4).

### Increment 2: Postman API tests (2026-12-08)
Collection `docs/postman/increment-2.postman_collection.json` (39 requests in 5 folders) with two small test files in `docs/postman/files`. It creates its own provider and user, then tests the provider profile, photo and CNIC upload, the public profile, search (radius, keyword, area, filters, sort) and the own account (edit, password change, deactivation).

**Result:** run with Newman 6 against the local API: 39 requests, 68 assertions, 0 failed (9.7 s). The saved files were the real 70-byte test picture; the CNIC copies were in the private folder. Afterwards the two accounts, the profile and the files were deleted (0 users left) and the server was stopped. Report: `docs/test-reports/increment-2-postman.md`.

With this, **Increment 2 is complete**: backend, pages, server tests, browser checks and Postman.

## Increment 3: Jobs and offers

### Decisions before building (2026-12-08)
The open questions O-6 to O-9 were answered, and two more gaps were found while reading the SDD:
- **Notifications (D-37):** basic in-app notifications now (records + a bell list); email and settings stay in Increment 5.
- **Verified test providers (D-38):** a development-only script marks test providers Verified; the admin queue stays in Increment 6.
- **Declined or timed-out direct request (D-39):** the job stays Open; the user picks another provider or makes the job public.
- **Direct hire (D-40):** `acceptedOfferId` stays empty.
- **Scheduler safety (D-41, D-45):** a timer inside the server and conditional updates, so running a rule twice changes nothing.
- **Request time (D-42):** new optional field `directRequestedAt` on `jobRequests`.
- **Backup (D-43):** moved to Increment 6.
- **Reliability (D-44):** provider cancellations lower it, user cancellations do not (BR-4).
- **Where direct requests start (D-46):** the provider's profile page; recommendations come in Increment 4.

**Plan:** (1) backend: jobs, offers, hiring, direct requests, status changes, notifications, scheduler, dev verify script, with server tests; (2) pages: post job, my jobs, job details and offers, provider dashboard, notification bell; (3) Postman.

### Increment 3: Backend (2026-12-08)
New API, all inside the endpoints of SDD Table 4.2 (details in D-47, D-48):

| Endpoint | Who | What |
|---|---|---|
| `POST /api/jobs` | user (email verified) | Post a job: service, description, map point, address, preferred time, budget, up to 3 photos, public or direct (FR-3.1). Expires after 7 days (BR-5). A public job notifies matching verified providers |
| `GET /api/jobs` | user / provider | User: own jobs with offer counts (FR-3.8). Provider: direct requests, sent offers, hired jobs (FR-4.2) |
| `GET /api/jobs/matching` | provider | Open public jobs in the provider's services and radius, newest first, with distance (FR-4.1) |
| `GET /api/jobs/:id` | parties, providers | One job. Address, history and phone only for the parties; phone only after hiring (FR-3.5, FR-3.6) |
| `POST`/`GET /api/jobs/:id/offers` | provider / owner | Send or edit one offer (BR-7), verified providers only (BR-1); the owner compares price, time, rating, reliability, distance (FR-3.3) |
| `PATCH /api/offers/:id/accept` | owner | Hire: job becomes Assigned, other offers closed, providers notified (FR-3.4) |
| `POST`/`PATCH /api/jobs/:id/direct-request` | user / provider | Ask one provider; accept, decline, or make the job public (FR-3.4, D-39, D-40) |
| `PATCH /api/jobs/:id/status` | parties | Start, complete with final price, confirm, cancel with reason (FR-3.5, FR-3.7, FR-4.3) |
| `GET`/`PATCH /api/notifications` | member | List with unread count, mark one or all read (FR-8.1, D-37) |

**How it is built:**
- `server/src/modules/jobs/`: one service per topic (`jobs`, `offers`, `directRequests`, `jobStatus`) and `jobRules.js`, which holds the state machine of Figure 4.15.
- Every status change is one conditional update that only succeeds from the expected status. If two people act at the same moment, only one wins and the other gets 409 (D-41).
- Ownership checks are in `server/src/policies/jobPolicy.js`.
- The scheduler (`server/src/modules/scheduler/`) runs every 5 minutes inside the API (D-45): it expires jobs after 7 days, auto-confirms completed jobs after 48 hours and ends direct requests after 2 hours.
- Reliability counters follow D-44.
- New field `jobRequests.directRequestedAt` (D-42).
- `imageUpload` can now accept text fields alongside photos.
- Development-only script: `npm run dev:verify-provider -- <email>` (D-38). It refuses to run in production.

**Verified:**
- New `tests/integration/jobs.test.js` (22 tests): role and email checks, field errors, photos (at most 3), notifications only to verified providers in range, matching list, private fields hidden before hiring, the offer rules (BR-1, BR-7), hiring and the 409 when a second offer is accepted, phone sharing, every status move and wrong-party and wrong-order attempts, cancellation and reliability, direct requests (decline, make public, accept without an offer, one at a time), and the three scheduler tasks, each run twice to show the second run changes nothing.
- New `tests/unit/jobRules.test.js` (4 tests): the allowed and refused state moves, and the distance helper.
- Full server suite: 115/115 with the test database, 57/57 without it. The test database is empty afterwards. The real API starts and connects to MongoDB with the scheduler on.

**Not built yet:** the pages (next), the Postman collection, and the "recommended providers" step of a direct request (Increment 4, D-46).

### Increment 3: Pages (2026-12-08)
- **User pages:**
  - `/jobs/new`: post a job. From a provider's page it becomes a direct request.
  - `/jobs`: current and past jobs.
  - `/jobs/:id`: details, compare offers (sort by price, rating or distance), accept an offer, direct request status (ask another provider, or make the job public), confirm completion, cancel with a reason, history, and the provider's phone after hiring.
- **Provider pages:**
  - `/provider`: matching jobs, with a warning when the profile is incomplete or not verified.
  - `/provider/requests` ("My work"): direct requests, hired jobs and offers.
  - `/provider/jobs/:id`: send or edit an offer, accept or decline a direct request, start, complete with the final price, cancel.
- **Other changes:**
  - `/notifications`, and the unread count on the bell.
  - "Request this provider" box on the provider page.
  - EN/UR/HI translations for all new pages.
  - The user's "Offers" menu link was removed, because offers are compared on each job's page.
- **Checks:**
  - Client tests: 29/29 (new `jobValidation.test.js`). The build succeeds.
  - The main bundle grew to 516 kB, mostly because of the new translations. All new pages load on demand.
- **Browser check (partial):**
  - Done:
    - As a customer: the empty form shows every error message; posting a job with a map point, address and budget works; the job page shows the details and the history.
    - As a verified provider: the dashboard shows the job 100 m away, and the bell shows 1 unread notification.
    - The test accounts and their data were deleted afterwards.
  - The rest was checked the same day (next section).

### Increment 3: Browser check finished (2026-12-08)
Done with three throwaway accounts (a customer and two verified providers), deleted afterwards. All flows worked:
- **Offer flow:**
  - Provider: offer form errors, offer sent and then editable.
  - Customer: two offers compared, accept shows the confirmation text, phone numbers shared both ways, the other offer closed.
  - Provider: start, the final price is required, complete.
  - Customer: opens the notification, confirms.
  - The history is correct throughout.
- **Direct requests:**
  - Request sent from the provider page.
  - The chosen provider sees it in "My work" and declines.
  - The customer sees "no provider asked" and sends the same job to the second provider from their page.
  - That provider accepts (history: "Direct request accepted").
  - The provider cancels with the reliability warning; a reason is required.
  - Another direct job made public.
- **Urdu:** right-to-left layout and translations on the job page.

**Fixed after the check:**
- (1) "A job's status has changed" told too little: it is now three types, started, completed (asks to confirm) and confirmed.
- (2) The offer list kept old job counts after confirming; it now reloads.
- (3) "Final price (Rs.) / Rs. 950" said Rs. twice; the label is now "Final price".
- (4) The area was shown next to the full address; it is now hidden when the address is known.
- (5) In Urdu, the history dates were pushed to the left; they now sit under their entry.
- (6) Typed descriptions and offer messages follow their own text direction.

After the fixes:
- Server tests 115/115 with the test database.
- Client tests 29/29.
- The build succeeds.
- The fixes were seen working in the browser.

**Not reproduced:** once, a page reload showed the login page. It happened while the API restarted after a code change. Later reloads kept the session.

### Increment 3: Postman API tests (2026-12-08)
Collection `docs/postman/increment-3.postman_collection.json` (64 requests in 8 folders). It covers posting a job (with a photo), the matching list, what a provider sees before and after hiring, offers and editing them, hiring, the status changes up to confirmation, direct requests (decline, make public, accept), cancellation and notifications.

Postman cannot open a verification email or act as the administrator, so a development-only script prepares the accounts first (D-49): `npm run dev:postman-accounts` in `server/` makes a customer with a verified email and two verified providers; `npm run dev:postman-accounts -- remove` deletes them and everything the run made. Like `dev:verify-provider` (D-38) it refuses to run in production.

**Result:** run with Newman 6 against the local API: 64 requests, 113 assertions, 0 failed (6.3 s). The accounts were made again and the collection passed a second time. Afterwards everything was removed (0 users, profiles, jobs, offers, notifications; no job photos) and the server was stopped. Report: `docs/test-reports/increment-3-postman.md`.

**Not tested:** two accepts sent at the very same moment. The scheduler rules (expiry, auto-confirm, direct time-out) are covered by the server tests, because Postman cannot wait hours or days.

With this, **Increment 3 is complete**: backend, pages, server tests, browser check and Postman. **Next:** Increment 4 (AI engine), which needs answers to O-10, O-11 and O-12 first.

## Increment 4: AI engine

### Decisions before building (2026-12-08)
The team answered the three open questions (all with the recommended option):
- **O-12, dataset:** the collected dataset does not exist yet. Build everything now on a small development sample, clearly marked; measure AI-1/AI-2 when the real data arrives (D-50).
- **O-10, retraining data:** Express reads `trainingSamples` and sends them to `/retrain`; the AI service never touches MongoDB (D-51).
- **O-11, model records:** the AI service returns the metrics, Express writes `modelVersions` (D-52).

Other details the SDD leaves open: classifier settings and libraries (D-53), who is recommended and how the reason is sent (D-54), the 503 answer when suggestions are not available and the training sample of every posted job (D-55), search keywords (D-56).

**Gap found in Increment 3 (D-57):** FR-4.4 (providers set Available, Busy or Off) was never built, though Increment 3 covers module 4. It is built now because the matching score uses availability. FR-4.5 (monthly summary) was also missed; it is open item O-19 (proposed for Increment 5).

### AI service (Python, `ai-service/`)
| File | Class in Fig. 4.10 | What it does |
|---|---|---|
| `app/preprocessing/text.py` | TextPreprocessor | Lower-case, letters and digits only, one spelling per Roman Urdu word, English and Roman Urdu stop words removed |
| `app/classifier/model.py` | CategoryClassifier | TF-IDF (words and word pairs) + Multinomial Naive Bayes; top 3 categories with confidence |
| `app/training/trainer.py` | ModelTrainer, Metrics | 80/20 stratified split, accuracy, macro F1, top-3 accuracy, AI-1/AI-2 check |
| `app/training/registry.py` | ModelRegistry | Saves `models/<version>.joblib` and its metrics; activates a new model only if it is better |
| `app/training/train.py` | – | The training command (D-52) |
| `app/ranking/ranker.py` | ProviderRanker | Equation 2.1 with the settings weights, Bayesian rating (BR-3), reliability (BR-4), the two strongest factors as the reason (AI-4) |
| `app/main.py` | AIServiceAPI | `POST /predict-category`, `POST /recommend`, both behind the shared key (CI-3); a newly activated model is loaded without a restart |

Libraries: scikit-learn 1.9.1 with NumPy, SciPy, joblib, threadpoolctl (BSD-3-Clause) and narwhals (MIT). The download from PyPI was very slow on 08/12; the files were fetched directly and each one checked against its SHA-256 on PyPI before installing.

**Development sample:** `ai-service/data/raw/dev-sample.csv`, 300 lines (20 per service, English and Roman Urdu), with `ai-service/data/README.md` explaining the format for the collected dataset.

### Express (`server/`)
| Endpoint | Who | What |
|---|---|---|
| `POST /api/jobs/predict` | user | Top services for a description, with the 60% rule (FR-6.1, FR-6.2); 503 when the AI cannot answer |
| `POST /api/jobs` | user | Now also stores a training sample (FR-6.5) and answers with `recommended` (Fig. 4.12) |
| `GET /api/jobs/:id/recommendations` | job owner | Ranked providers while the job is Open (FR-6.3, FR-6.4) |
| `PATCH /api/providers/me/availability` | provider | Available, Busy or Off (FR-4.4) |
| `GET /api/search/providers` | anyone | A keyword also matches the service the AI is confident about (FR-2.2) |

`src/modules/matching/`: `aiClient.js` (3-second limit, shared key), `matching.service.js` (eligibility with `$geoNear`, AI ranking, fallback sort by Bayesian rating then distance, FR-6.7), `rating.js` (the Bayesian average, now shared with search).

### Pages (`client/`)
- **Post a job:** the description comes first; when the user leaves the box, the suggested service is chosen (at 60% or more) or the top three are offered as buttons; if suggestions are not available, the user picks the service.
- **Job page:** "Recommended providers" while the job is open, each with its reason in English, Urdu or Hindi; for a direct job with nobody asked, each card has "Send the request" (D-54). A note says when the fallback order is used.
- **Provider dashboard:** Available / Busy / Off switch.

### Tests (2026-12-09)
- **AI service:** 29/29 (text cleaning, ranker and Equation 2.1, training and model versions, endpoints with and without the key and model).
- **Server:** 128/128 with the test database. New `tests/integration/matching.test.js` (13 tests) uses a fake AI service: suggestion, unknown names dropped, 60% rule, training sample, eligibility (Off, unverified, outside radius, deactivated left out; related service at half), AI order used, fallback on error, unknown ids and timeout, owner only, no providers nearby, search keywords, availability. Test cleanup now also removes training samples.
- **Client:** 29/29. Production build succeeds (main bundle 523 kB).
- **Model on the development sample:** accuracy 65%, macro F1 0.639, top-3 85%; AI-1 and AI-2 not met, as expected with 16 training lines per service. Top confidences stay below 0.25, so the form always offers three choices for now. Report: `docs/test-reports/increment-4-ai-evaluation.md`.

### Browser check (2026-12-09)
With the AI service, API and client running and the Postman test accounts:
- Post a job: a Roman Urdu description ("ac thanda nahi kar raha, gas bharwani hai") showed "Which service is this?" with AC & Refrigeration Repair (22%) first; choosing it filled the service.
- Public job page: both providers recommended, nearest first, "Why: offers this service, 100 m away".
- Direct job page: "Send the request" on provider B, the confirmation text, then "Waiting for Postman Provider B to answer".
- Urdu: the recommendations section right-to-left, the reason in Urdu.
- Provider dashboard: switched to Off, still Off after reloading.

Not checked in the browser: the map click (the map zoomed out during the check); posting itself is unchanged since Increment 3, so the two check jobs were posted from the page with the API.

### Postman (2026-12-09)
Collection `docs/postman/increment-4.postman_collection.json` (27 requests). Folders 0–4 with the AI service: 24 requests, 43 assertions, 0 failed. Folders 0 and 5 with the AI service stopped: 8 requests, 12 assertions, 0 failed. Report: `docs/test-reports/increment-4-postman.md`. `dev:postman-accounts` now also removes the training samples of the Postman jobs.

**Correction to the Increment 3 cleanup check:** that check used the lowercase collection names `jobrequests` and `providerprofiles`, which do not exist, so those zeros proved nothing. On 09/12 every collection was checked by its real name: all empty except the 15 categories and the settings document.

**Next:** the collected dataset (then retrain and repeat the evaluation report), and Increment 5 (shops and trust).

## Increment 5: Shops and trust

### Decisions before building (2026-12-09)
The team answered the open questions (all with the recommended option):
- **Reviews (O-13):** the 14 days start when the job is confirmed (D-58). Any member except the owner may review a shop once and edit it; checked in code, no new index (D-59).
- **Shop categories (O-18):** 8 are seeded (D-60).
- **Shop approval:** new shops are Pending; until the admin queue of Increment 6, a development-only command approves test shops (D-61).
- **Timings (O-17):** `mon`…`sun`, `HH:MM`; a missing day is closed; past midnight allowed; Pakistan time (D-62).
- **Shop search (O-14):** text match only, no AI (D-63).
- **FR-4.5 (O-19):** the provider's monthly summary is built now (D-64).
- **Abusive words, reports, email:** D-65.

**Scope (SDD Table 4.1, modules 5, 7, 8):** shop page with logo and photos, catalogue items, promotions, open/closed status, call/WhatsApp/map links (FR-5.1 to FR-5.5); shop search and map; provider and shop reviews with Bayesian ratings, abusive-word check and one owner reply (FR-7.1 to FR-7.5); reports (FR-7.6); review notifications and email for hiring and completion (FR-8.1, FR-8.2); job messages (FR-8.3); provider monthly summary (FR-4.5).

**Plan:** (1) backend with server tests; (2) pages; (3) browser check and Postman.

### Backend (2026-12-09)
| Part | What was built |
|---|---|
| Shop categories | 8 shop categories added to `npm run seed:categories` (D-60); the dev database now has 23 categories |
| Dev approval | `npm run dev:approve-shop -- owner@email [approve \| reject "note"]`, refuses to run in production (D-61) |
| Shops (FR-5.1 to FR-5.5) | `/api/shops`: create (Pending), `/mine` view and edit (a Rejected shop goes back to Pending), logo, up to 6 photos, promotions with end dates (hidden after expiry), catalogue items with optional picture, public page for Approved shops of active owners only. Open/closed from timings in Pakistan time, including past midnight (`shopHours.js`, D-62). Phone and WhatsApp numbers are returned for the call/WhatsApp links |
| Shop search (D-63) | `GET /api/search/shops`: keyword on name, description, category and item names; map point and radius; text only, no AI |
| Reviews (FR-7.1 to FR-7.5) | `/api/reviews`: provider review by the job's customer within 14 days of confirmation (D-58); shop review by any member except the owner, once (D-59); edit; one reply; abusive-word check (`abusiveWords.js`, D-65); rating average and count recalculated; review notifications |
| Reports (FR-7.6) | `POST /api/reports`: review, profile, shop or job, with reason; saved as Open with the content owner; one open report per member and item. Moderation is Increment 6 |
| Email (FR-8.2) | `notify(..., { email: true })` also emails; used for hiring (offer accepted, direct request accepted) and job completion; `emailSent` is recorded. Verification emails come with Increment 6 |
| Messages (FR-8.3) | `/api/jobs/:id/messages`: only the customer and the hired provider; sending while Assigned, In Progress or Completed; unread count on the job page |
| Monthly summary (FR-4.5) | `GET /api/providers/me/summary`: this month's confirmed jobs, this month's reviews, reliability (D-64) |

**Tests:** server 160/160 with the test database (66 without it). New: `tests/unit/increment5-rules.test.js` (8: open/closed, abusive words, month range) and `tests/integration/increment5.test.js` (24). The test database was empty afterwards. The unit tests caught one bug before commit: the abusive-word pattern was written with a broken word-boundary pattern, so nothing matched; fixed.

### Pages (2026-12-09)
| Page | Path | What it does |
|---|---|---|
| My shop | `/shop` | Create and edit the shop: type, description, phone, WhatsApp, opening times per day (unticked = closed), address, map point; status badge, Pending/Rejected/Suspended notices; logo and up to 6 photos |
| Catalogue | `/shop/catalogue` | Add, edit (including availability and picture) and remove products and services |
| Promotions | `/shop/promotions` | Post an offer with a last day; active and ended offers listed; remove |
| Reviews | `/shop/reviews`, `/provider/reviews` | Reviews received, with one reply each |
| Local shops | `/shops` | Search by keyword and shop type; list and map; click the map to search within 10 km |
| Shop page | `/shops/:id` | Logo, open/closed badge, rating, Call / WhatsApp / Directions links (D-67), offers, catalogue, opening times, map, photos, reviews, write or edit a review, report |
| Job pages | `/jobs/:id`, `/provider/jobs/:id` | Messages after hiring with an unread count; the customer rates the provider after confirmation, within 14 days |
| Provider page | `/providers/:id` | Reviews with replies, report link |
| Provider dashboard | `/provider` | This month's summary: jobs completed, rating, reliability |

Navigation: the user's "Reviews" link became "Local shops"; providers and shop owners have "Reviews" (D-67). EN/UR/HI texts added for all of these.

**Client tests:** 35/35 (new `tests/unit/shops.test.js`: opening-time form, shop checks, item and offer checks, WhatsApp/call/directions links). Build OK.

### Browser check (2026-12-09, in-app browser, narrow window)
With the Postman accounts:
- shop owner: empty form shows field errors; shop created as Pending with three open days and a map point; logo, 2 photos and 2 items added (files made in the page, because the browser tool cannot pick files); offer posted ("until 20/12/2026", Showing); item marked Not available;
- after `dev:approve-shop`: Local shops lists it ("Closed now", correct for a Wednesday that was not ticked); search "wiring" finds it by item; the shop page shows logo, links (`tel:`, `wa.me/92…`, OpenStreetMap directions), offer, catalogue, timings; no review form for the owner;
- customer: a comment with an abusive word is refused with the message; the real review shows 4.0 (1) and the form switches to edit; a shop report is saved (reason stored in English);
- a job taken through to confirmation: the customer's job page shows the review form and messages (opened automatically for 1 unread); review 5 stars; message sent;
- Urdu: the job page is right-to-left with Urdu texts;
- provider: dashboard summary "This month (12/2026)": 1 job, 5.0 (1), 100%; reply sent from Reviews; messages visible on the provider job page; the public profile shows the review and reply.

Two fixes from the check: the reply label said "owner" also for providers (now "Reply"); the message box got an explicit label link. Only console error: the expected 400 of the abusive review.

### Postman (2026-12-09)
`docs/postman/increment-5.postman_collection.json`, 68 requests in 7 folders. Run A (folders 0–2): 26 requests, 36 assertions, 0 failed. After `dev:approve-shop`, run B (folders 0, 3–6): 49 requests, 71 assertions, 0 failed. Hiring and completion emails were printed in the API terminal. Report: `docs/test-reports/increment-5-postman.md`. `dev:postman-accounts` now also creates a shop owner and removes shops, items, images, reviews, reports and messages.

**Tests at the end:** server 160/160 with the test database (66 without), client 35/35, AI service 29/29. Clean-up: the dev database has only the 23 categories and the settings document; uploads are empty; the browser token was removed.

**Known small points (not bugs):** the Report link is also shown to the owner of the shop or profile; the server refuses that report with a clear message. Reviews of hidden content are not handled yet; hiding comes with moderation in Increment 6.

**Next:** Increment 6 (administration), which needs answers to O-15 and O-16; the admin seed; the collected dataset for AI-1/AI-2.

## Increment 6: Administration

SDD Table 4.1: verification and approval queues, moderation, statistics, model retraining (Module 9, FR-9.1 to FR-9.6, FR-6.6). Endpoints of SDD Table 4.x: `/api/admin/verifications`, `/shops`, `/reports`, `/users`, `/categories`, `/stats`, `/model`, `/settings`.

### Decisions (2026-12-09)
Asked and answered:
- **Category merge (O-15, D-68):** everything that points to the merged category moves to the target; the merged one is deactivated, not deleted.
- **Storage and backups (O-16, D-69):** `npm run backup` with mongodump, keep the last 14; the midnight job runs it when enabled; production storage decided at deployment.
- **Hiding (D-70):** reviews use their existing `hidden` status (found in the SDD schema while building); jobs get `isHidden`; shops hidden by suspending them, profiles by suspending the account.
- **Warnings (D-71):** notification and email with the reason, saved in `adminLogs`.

Taken from the SDD, written down where it left details open:
- **Account control and BR-10 (D-72):** suspend/block ends sessions and tells the other party of active jobs; three upheld reports in 30 days suspend automatically.
- **Retraining (D-73):** Express sends `trainingSamples` to the AI service's `/retrain`; the new model is activated only if more accurate; Express writes `modelVersions`.
- **Statistics (D-74):** members by role, jobs by category and by the customer's area, top 10 providers, active shops, queue sizes.
- **Settings, log list, CNIC viewing (D-75).**
- **Smaller details (D-76):** account actions follow the account state diagram; a profile cannot be "hidden"; decisions are emailed; Postman gets a dev-only admin account.

### Backend (2026-12-09)
| Part | Endpoints / files | What it does |
|---|---|---|
| Verification queue (FR-9.1) | `GET /api/admin/verifications`, `GET /api/admin/verifications/:id/cnic/front\|back`, `PATCH /api/admin/verifications/:id` | Pending providers, oldest first, with services and skills; CNIC pictures sent only to admins, not cached (SEC-5); approve, or reject with a note; the provider gets a notification and an email |
| Shop approval (FR-9.2) | `GET /api/admin/shops?status=`, `PATCH /api/admin/shops/:id` | Approve or reject (note needed) a Pending shop; suspend an approved shop (hidden from the public) and restore it; owner told by notification and email |
| Moderation (FR-9.3) | `GET /api/admin/reports?status=`, `PATCH /api/admin/reports/:id`, `PATCH /api/admin/content/:type/:id` | Reports with the reported text, reporter, owner and the owner's upheld reports in 30 days; dismiss, hide (review hidden and rating recalculated, job hidden from providers, shop suspended), warn, suspend, block; hide/restore content directly |
| Accounts (FR-9.3, BR-10) | `GET /api/admin/users?role=&status=&q=`, `PATCH /api/admin/users/:id` | Search members; warn (notification + email), suspend and block (sessions end, the other party of active jobs is told), reinstate; admins cannot be changed; three upheld reports in 30 days suspend automatically (`user.auto_suspend`) |
| Categories (FR-9.4) | `POST /api/admin/categories/:id/merge` | Moves jobs, providers, shops, training samples and related links to the target; deactivates the old one |
| Statistics (FR-9.5) | `GET /api/admin/stats` | Members by role and status, jobs by status, category and customer area, top 10 providers, active shops, queue sizes |
| Retraining (FR-6.6) | `GET /api/admin/model`, `POST /api/admin/model/retrain`; AI service `POST /retrain` | Express sends the stored samples with their category names; the AI service trains on the base CSV plus them, 80/20, and activates only a more accurate model; Express records both versions in `modelVersions` |
| Settings (AI-3), log (FR-9.6) | `GET/POST /api/admin/settings`, `GET /api/admin/logs` | Change business-rule values (weights must add up to 1); every change logged; the action log, newest first |
| Hidden jobs (D-70) | jobs, offers, recommendations, direct requests | A hidden job leaves the provider feed, takes no offers or requests; its owner sees it marked |
| Backup (REL-2, D-69) | `npm run backup`, scheduler | mongodump archive in `server/storage/backups`, newest 14 kept; at midnight Pakistan time when `BACKUP_ENABLED=true`. Tried on the dev database: the archive was written |

**Tests:** `tests/unit/increment6-rules.test.js` (4: backup timing, file names, keeping 14, weights rule) and `tests/integration/increment6.test.js` (17: admin-only access, verification with CNIC pictures and emails, shop approve/suspend/restore, report dismiss/hide/warn, profile hide refused, BR-10 auto-suspension ending sessions, suspend/reinstate/block, hidden job, merge, statistics, settings, retraining with a fake AI service including the 503 case, the log). AI service: 5 new `/retrain` tests. Results: server 181/181 with the test database (70 without), AI service 34/34.

**Found while building:** reviews already have `status: hidden` in the SDD schema, so D-70 was corrected to use it; only jobs got the new `isHidden` field. The CNIC upload answers 202, which the first test run caught.

### Pages (2026-12-09)
| Page | Route | What it shows |
|---|---|---|
| Dashboard (FR-9.5) | `/admin` | Queue counts with links, members by role and status, jobs by service, area and status, top-rated providers, active shops |
| Provider verification (FR-9.1) | `/admin/verifications` | Waiting providers with details; CNIC pictures load only on request (SEC-5); approve, or reject with a required note |
| Shop approval (FR-9.2) | `/admin/shops` | Filters Waiting / Approved / Suspended / Changes needed; approve, reject, suspend (note required), restore |
| Reports (FR-9.3) | `/admin/reports` | Open / Upheld / Dismissed; the reported content, reporter, owner and upheld count; only the actions that fit (no "hide" for a profile); restore hidden content |
| Members (FR-9.3) | `/admin/users` | Search by name, email or phone, filter by role and status; warn, suspend, block, reinstate with a reason |
| Categories (FR-9.4) | `/admin/categories` | Services and shop types; add, edit (English and Urdu name), activate/deactivate, merge with a warning |
| AI model (FR-6.6) | `/admin/ai-model` | Stored job texts, retrain button, the new model compared with the current one, all versions against the AI-1/AI-2 targets, a note that the numbers come from the development sample |
| Settings and log (AI-3, FR-9.6) | `/admin/settings` | Matching weights with a live sum, business-rule values with their limits, the action log |

Shared parts are in `client/src/components/admin/AdminParts.jsx` (header, filters, pager, the decision form that asks for a reason and confirmation). The rules the pages check before sending (reason length, weights add up to 1, whole numbers inside the limits) are in `client/src/utils/admin.js` with 6 unit tests. The navigation for the admin has 7 links; after login the admin goes to `/admin`. A job hidden by the admin shows a notice to its owner. All texts in English, Urdu and Hindi (188 new keys each).

### Browser check (2026-12-09)
With the dev Postman accounts, the API, the AI service and the website running locally, logged in as the dev admin:
- **Dashboard:** counts matched the data (1 provider waiting, 1 shop, 2 reports).
- **Verification:** the two CNIC pictures loaded; "Reject" without a note showed "Please write a short reason."; with a note the provider left the queue.
- **Shop:** approved, and the shop then appeared in the public shop search.
- **Reports:** the profile report offered no "Hide content"; the job was hidden and the provider warned; both showed under Upheld with "1 of 3".
- **Members:** suspending provider B made their login fail with "This account is not active"; reinstating worked.
- **Categories:** a test category was added through the form and merged into another; it showed "Merged into …" and Inactive.
- **AI model:** retraining on the real AI service took a few seconds; the new version (72.1%) was better than the old (65%) and became active.
- **Settings:** weights adding to 1.15 were refused with a message; saving valid values worked and was logged.
- **Urdu:** right-to-left layout and translated labels on every admin page; phone width (375 px) without sideways scrolling of the page.

**Fixed during the check:**
1. "Dashboard" stayed highlighted on every admin page, because `/admin` also matches `/admin/...`. The link now matches only the exact path.
2. The action log on the settings page did not show the new `settings.update` entry until reload. It now reloads after each save.
3. A model trained earlier by the command got the retraining time as its "trained" time. The version name holds the real UTC training time (for example `v20261209-024624`), so both records now take their time from it (`versionTime`, 1 new unit test).
4. In Urdu the members table showed numbers against the wrong columns: `ltr-nums` on the whole table body turned the rows left-to-right. It now sits on each number only (dashboard and model tables).
5. On a phone the model versions table squeezed its numbers together; its cells now keep their width and the table scrolls inside its box.

**Postman:** [docs/test-reports/increment-6-postman.md](docs/test-reports/increment-6-postman.md): 77 requests, 113 assertions, 0 failed. The first run had 9 failures from one wrong request in the collection (the shop edit sent one field, but `PUT /api/shops/mine` takes the whole page); after fixing the request all passed. The clean-up script now also deletes the "Postman Test" categories.

**Tests after the fixes:** server 182/182 with the test database (71 without), AI service 34/34, client 41/41, production build succeeds.

**Still open:** the collected dataset (D-50) for AI-1/AI-2; deployment (production storage and backups, D-69); seeding the real admin account (`npm run seed:admin`) on the deployed database.

## Final requirements check (2026-12-09)

Every requirement ID in the SDD (61 functional, 10 business rules and about 50 non-functional and interface requirements) was checked against the code and the tests. The full table with the evidence for each one is in [docs/test-reports/final-requirements-check.md](docs/test-reports/final-requirements-check.md). Decision D-77 records what changed.

**Found and fixed:**
1. **PER-2:** the SDD asks for ranking of up to 500 providers, but the AI service accepted only 200, so with more providers the app quietly used the plain sort. The limit is now 500 and Express sends the nearest 500 (1 new AI test that also checks the 2-second limit).
2. **Performance was never measured.** `npm run perf:check` now builds a throw-away database with 10,000 generated providers (SCA-2), starts the API inside the script and measures PER-1, PER-2 and PER-4. Each simulated member uses its own forwarded address, so the rate limit sees different people, as on the real host.
3. **Search under load:** with 100 members at once, a search without a chosen service took 17 s, because the account of every provider in the area was joined before one page was cut out. Now the few non-active accounts are read first and left out in the profile query, and account and category details are joined only for the 20 cards shown: 2.2 s, with the same results (1 new test that a suspended provider is left out and not counted).
4. **The home page still showed made-up sample providers** from the design preview. It now shows the four best-rated verified providers from the normal search and hides the section when there are none. The category tiles use 480 px copies of the photos, so the home page loads 2 photos instead of 8 (about 1.2 MB less).
5. **COMP-2:** on a 360 px phone the top bar of every signed-in page was 44 px too wide; spacing and the logo text are smaller on narrow screens only. Checked: all public pages and 21 signed-in pages, in English, Urdu and Hindi.
6. **USE-5:** the green text of the "Available" badge had a contrast of 4.22:1 (needs 4.5:1); it now uses the darker green (6.93:1).
7. **MAIN-3:** only Increment 1's API was documented; [docs/api/README.md](docs/api/README.md) now lists every endpoint of Increments 2 to 6 and the AI service, checked against the routes, validators and controllers.
8. Reports got two indexes (admin queue, BR-10 count). `vite preview` got the same `/api` proxy as the dev server, so the production build can be checked locally (launch entry `client-build`).

**Performance (local machine, 10,000 providers):** PER-1 95% of searches within 0.7 s (limit 3 s); PER-2 prediction within 28 ms (limit 1 s), ranking 500 providers within 64 ms (limit 2 s); PER-4 100 members at once, 500 requests, 0 errors. PER-3 (home page on a phone over 4G) and the 4G part of PER-1 can only be measured after deployment.

**Tests after the check:** server 183/183 with the test database (71 without), AI service 35/35, client 41/41, production build succeeds.

**Still open:** the collected dataset for AI-1/AI-2 (D-50); deployment (HTTPS, MongoDB Atlas, backup storage, availability, PER-3); a short test with 3–5 first-time users for USE-1/USE-2; a check in Firefox, Safari and on a real phone (COMP-1); FR-2.6, a "could" that was not built.

## README update (2026-12-09)

While writing the viva guide, the README was found out of date. It now gives the current test counts (server 183, or 71 without the test database; client 41; AI 35), says the seed adds 15 service and 8 shop categories, links the full API reference (docs/api/README.md) instead of the Increment 1 page, describes the real home page instead of the setup card, and lists the first AI model training, Postman (Newman), `perf:check`, `backup` and development commands. No code changed.

## Deployment setup (2026-12-09)

The team chose **Render (free web services) + MongoDB Atlas (Free cluster)** (D-78). The code is now ready to deploy; the deployment itself needs the team's own accounts and is described step by step in [docs/deployment.md](docs/deployment.md).

**What changed:**
1. `render.yaml`: two Render web services. `community-hub-ai` trains its first model during the build. `community-hub-api` builds the React app and starts the API with `npm run start:prod`, which needs no `.env` file. `JWT_SECRET` and the AI key are generated by Render; the database address, the AI address and the site address are typed in once.
2. The API serves the built React app when `CLIENT_DIST_DIR` is set (`server/src/app.js`): page paths return `index.html`, while `/api` and `/uploads` keep their 404 answers. Website and API share one address, so no proxy or CORS setup is needed.
3. The security header (helmet) now allows images from OpenStreetMap tiles and `blob:` (the admin's CNIC view). Without this, the map would be blank in production.
4. New test file `tests/integration/production-client.test.js` (4 tests): page paths, built files, 404s and the image rule.

**How it was checked:**
- The client was built and the API started in production mode on port 5050 (launch entry `server-prod`).
- The home page and categories loaded from one address, and a reloaded deep link (`/search`) worked.
- All 9 map tiles loaded with no blocked content in the console; unknown `/api` and `/uploads` paths answered 404, and a wrong login answered 401.
- Tests: server 187/187 with the test database (75 without), AI 35/35, client 41/41.

**Not done yet (needs the team's accounts):**
- Creating the Atlas cluster and the Render services, then the live checks.
- PER-3 and PER-1 on a phone over 4G, and the uptime monitor (REL-1).
- Render's documentation site could not be reached from this network; the Blueprint fields were checked against Render's official reference files on GitHub. Render validates `render.yaml` when the Blueprint is created.

## New logo (2026-12-10)

The team replaced the plain map-pin logo, which looked like many map apps, with a mark of its own (D-79). Four first ideas and six merged versions were compared at large, top-bar and browser-tab sizes. The team chose **"connected neighbours"**: a roof (home and trust) over three neighbours joined by one line (the hub that connects them), in forest green and white only.

- `client/src/components/layout/LogoMark.jsx` draws it; `Logo.jsx` (top bar and footer) uses it.
- `client/public/favicon.svg` is the new browser-tab icon. There was none before.
- `docs/brand/logo.svg` and `docs/brand/logo-light.svg` (green on white) are for the report and slides.
- **Checked:** the top bar on desktop, and a 360 px phone in Urdu (right to left) with no sideways scrolling. The tab icon is served as `image/svg+xml` and included in the build. Client tests 41/41.

## Providers map on the home page (2026-12-10)

The team asked for a map on the home page so visitors can see providers around them without opening the search page (D-80).

- `client/src/components/providers/ProvidersMap.jsx`: a new section "Providers on the map", placed under the categories. It reuses `MapView` and the normal provider search, so the server did not change.
- At first the map shows the best-rated verified providers. **Use my location**, or a tap on the map, shows the verified providers who cover that spot, with the radius circle. **Show all again** goes back. A dot opens the provider's profile. **Open full map search** opens the search page on its map view, at the same spot.
- Text in English, Urdu and Hindi.
- The map library still loads separately, so the main script grew by only about 1.5 KB compressed (PER-3).
- **Checked in the browser** with the temporary Postman test accounts, removed afterwards:
  - 2 dots shown, map tiles load, and a dot opens the profile.
  - A simulated location in Vehari shows "2 verified providers cover the chosen spot".
  - Location refused: an error message is shown, and tapping the map still works.
  - 360 px phone in English and Urdu (right to left): no sideways scrolling.
  - Client tests 41/41, and the build passes.
- A real phone's location prompt was not tested; the browser pane cannot share a location.

## Service slider on the home page (2026-12-10)

The team asked for more services with photos in "Browse by service", as a slider (D-81).

- Before: 6 photo tiles, and the other 9 services as small text chips.
- Now: all 15 services are photo tiles in one sliding row. 8 new free Unsplash photos (Beautician, Catering, Cleaner, Driver, Home Tutor, Mason, Mobile & Computer Repair, Welder) are in `client/src/assets/photos/tiles/`, with their IDs in `CREDITS.md`.
- On a phone you swipe; the cut-off tile at the edge shows there is more. On larger screens, round arrow buttons move one screenful, and each arrow hides at its end.
- **Problem found while testing:** in Urdu, Chrome moved the row unevenly when scrolling by a distance, because of the tile snapping. The arrows now scroll to a specific tile, which works the same in both directions.
- **Checked in the browser:**
  - All 15 photos load; arrows go 0 → 6 → 9 (end) → 3 → 0 tiles, in both English and Urdu.
  - 360 px phone in Urdu: the row starts from the right, with no sideways scrolling of the page.
  - No console errors; client tests 41/41; the build passes.

## Service requests from providers (2026-12-10)

**The gap:** the admin can add new categories (FR-9.4), but a provider whose work is not in the list had no way to tell the admin. The team asked for a request flow (D-82).

**How it works:**

1. **Provider,** on My profile: ticks **"My service is not in the list"**, types the service (for example "Solar Panel Installer") and saves. The form refuses a name that is already listed and points to it ("tick Electrician above"). A waiting request shows **"Waiting for the administrator"**.
2. **Every admin** gets a notification. At the top of **Admin → Categories**, a **Requested services** list shows each request with the provider's name, area, phone, current services and skills.
3. **The admin decides:**
   - **Add as new service:** can fix the spelling and add the Urdu name; the service is created and added to the provider's profile.
   - **Already listed:** chooses the matching service, which the provider gets.
   - **Reject:** with a reason the provider sees.
4. **Provider:** is told in the app and by email. Every decision is in the admin action log.

**Design points for the viva:**
- **No new collection:** the request is stored on the provider profile (`serviceRequest`), so there are still exactly 15.
- A provider may save a profile with **only** a waiting request (no listed service), but is **not shown in search** until they have a real service. Customers never see unchecked names.
- One request at a time. A provider who already offers 5 services must remove one first (FR-1.7).
- If two admins decide at once, the second gets "already decided" (409).

**Files:**
- Server: `modules/admin/serviceRequests.service.js` (new); changes in `providers.service.js`, `ProviderProfile.js`, `search.service.js`, and the admin routes, controller and validators.
- Client: `components/providers/ServiceRequestField.jsx` and `components/admin/ServiceRequests.jsx` (new); changes in `ProviderProfilePage.jsx` and `CategoriesPage.jsx`. Text in EN, UR and HI.
- Tests: `server/tests/integration/service-requests.test.js` (6 new tests).

**Checked:**
- Server 193/193 with the test database (75 without); client 41/41; the build passes.
- In the browser, with the Postman test accounts:
  - typing "electrician" was refused with a pointer to Electrician;
  - "Solar Panel Installer" was saved as waiting, and the admin's bell showed 1;
  - the admin added it with an Urdu name, and the provider got the service and the notification.
- The test service and notifications were removed from the local database afterwards.
- Not checked: the email itself (no SMTP locally; it is printed in the API window), and the new admin list on a phone screen.

## Demo data and real screenshots for the report (2026-12-12)

**Why:** the report's user-interface figures were drawn mockups, and on a fresh database every screen is empty. Real screenshots of the built system need realistic data.

**What was added (D-83):**
- `npm run dev:demo-data` in `server` (development only). It creates fixed `demo.*@example.com` accounts around Vehari, all with the password `Demo12345`:
  - an admin, 4 customers, 10 verified providers, 1 provider waiting for verification and 1 provider with a waiting service request;
  - 2 approved shops with catalogues and offers, and 1 shop waiting for approval;
  - open, assigned and completed jobs with offers, messages, reviews, notifications and one open report.
- Ratings come from the app's own `refreshRating`, so they match what the app would compute.
- Work photos are copies of the licensed service photos; the CNIC images are grey placeholders (`server/scripts/demo-assets`), not real cards.
- Running it again first removes the old demo data; `npm run dev:demo-data -- remove` only removes it.

**Screenshots:** 13 screens (search, post a job with the AI suggestion, provider dashboard, shop page, admin verification, home page, home map, job offers, assigned job, admin dashboard, service requests, Urdu search, mobile home) were taken from the running site with headless Edge at 1440 px wide (390 px for the phone). The report files themselves are kept outside the repository.

**Checked:**
- The script ran twice in a row: the second run removed the 20 demo accounts, 17 jobs and 3 shops and created them again, with no leftover photo files.
- Ratings and reliability looked right (for example 4.67 from 3 reviews).
- Every screenshot was looked at; the Postman test accounts were set to deactivated only while the screenshots were taken and then set back to active.
- Not checked: no server or client code changed, so the test suites were not re-run.
