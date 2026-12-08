# Decisions log

This file records every decision that goes beyond, or clarifies, the SDD. Each entry says who decided and when. Open items stay **OPEN** until the team or the supervisor decides them.

## Decided

| # | Date | Decision | Source |
|---|---|---|---|
| D-1 | 2026-12-07 | Three separate projects: `client/`, `server/`, `ai-service/` | Team (approved structure) |
| D-2 | 2026-12-07 | Exactly the 15 collections of SDD Fig. 4.21. No organizations or memberships collections | SDD + team |
| D-3 | 2026-12-07 | Express owns all business data. The AI service never modifies MongoDB business records | Team correction 6 |
| D-4 | 2026-12-07 | AI endpoints are protected by a shared key in the `X-API-Key` header | SDD CI-3 + team |
| D-5 | 2026-12-07 | Separate folders for validators, constants and database; authentication, authorization and ownership kept separate (`middleware/authenticate`, `middleware/authorize`, `policies/`) | Team corrections 4–5 |
| D-6 | 2026-12-07 | UI translation (English, Urdu, Hindi) lives only in `client/src/i18n/locales/`. It is separate from AI language support (English + Roman Urdu) | Team rule 10 |
| D-7 | 2026-12-07 | React build tool: Vite 8. Tailwind 4 through `@tailwindcss/vite` | SDD names no build tool |
| D-8 | 2026-12-07 | Tests use built-in tools where possible: `node:test` for server and client, `pytest` for the AI service | Team correction 11 |
| D-9 | 2026-12-07 | Mongoose stays on 8.x as the SDD specifies, although 9.x exists | SDD Table 1.2 |
| D-10 | 2026-12-07 | Environment files are loaded with Node's built-in `--env-file`, so no `dotenv` package is needed | Minimal dependencies |
| D-11 | 2026-12-07 | Keep `bcrypt` as the SDD names it. Version 6 ships prebuilt binaries, so Windows needs no C++ build tools. Installed in Inc. 1 | SDD Table 1.2 |
| D-12 | 2026-12-07 | (O-1) `users.role` values are `user`, `provider`, `shop_owner`, `admin`. `shop_owner` is the code spelling of the SDD's "shop owner" | Team |
| D-13 | 2026-12-07 | (O-2) Phone OTP is out of scope. The admin checks the phone number manually during verification | Team |
| D-14 | 2026-12-07 | (O-3) Admins are created only by the seed script; there is no admin-creation endpoint | Team |
| D-15 | 2026-12-07 | (O-4) In the Hindi UI, category names show the English `name`. No schema change | Team |
| D-16 | 2026-12-07 | `trainingSamples.language` values are `en` and `roman_ur`, the code spelling of the SDD's "en / roman ur" (same rule as D-12) | Follows D-12 |
| D-17 | 2026-12-07 | Email-verification links last 24 hours and password-reset links 60 minutes (SDD says only "time-limited"). Only a SHA-256 hash of each link token is stored | Inc. 1 design |
| D-18 | 2026-12-07 | Rate limits (SEC-7): 300 requests per 15 min per IP for the API; 20 per 15 min for `/api/auth/*` | Inc. 1 design |
| D-19 | 2026-12-07 | A password reset raises `tokenVersion`, so every existing session ends | Inc. 1 design, SEC-2 |
| D-20 | 2026-12-07 | Added `POST /api/auth/resend-verification`, required by Fig. 4.3 ("[expired] resend link") but missing from Table 4.2 | SDD Fig. 4.3 |
| D-21 | 2026-12-07 | Login is allowed before email verification. FR-1.3 restricts only posting jobs, sending offers and publishing a shop (`requireVerifiedEmail` middleware). Suspended, blocked and deactivated accounts cannot log in | SDD FR-1.3 |
| D-22 | 2026-12-07 | The provider profile is not created at registration. It is created on the provider's first save (D-29) | Team (O-5) |
| D-23 | 2026-12-07 | Package approval for Inc. 1 Part B: `jsonwebtoken`, `nodemailer`, `helmet`, `cors`, `express-rate-limit`, `express-validator` (server); `react-router`, `axios`, `i18next`, `react-i18next` (client, installed when pages are built) | Team |
| D-24 | 2026-12-07 | Visual direction B "Trusted Local" approved (Figma file `sTfz3ho3M4NQjNV0RBn29X`). Colours: forest `#0F5A3C`, saffron `#E3A23A`, ink `#1C1B17`, stone `#6B665C`, line `#E6E0D2`, cream `#FAF7F0`. Fonts (all OFL, free): Fraunces headings, Inter body, Noto Nastaliq Urdu for Urdu headings, Noto Sans Arabic for Urdu body, Noto Sans Devanagari for Hindi. Photos: Unsplash License (free, commercial use, no attribution required). Icons: Lucide (ISC). Untitled UI and Airbnb kits used as layout reference only, nothing copied | Team |
| D-25 | 2026-12-07 | The Figma Starter plan's tool-call limit stopped the Figma work after the foundations and atom components. The team chose to build the rest of the design directly in code from the approved direction B. The Figma file remains the visual reference | Team |
| D-26 | 2026-12-07 | Fonts are loaded from Google Fonts (free, OFL) with only the weights used. Icons are Lucide SVG paths copied into `components/ui/Icon.jsx` (ISC licence), so no icon package is added. Pages whose increment is not built show an honest "Coming soon, Increment N" page | Inc. 1 front end |
| D-27 | 2026-12-08 | The JWT is kept in `localStorage` (key `ch.token`) so a reload keeps the member signed in until the token expires (24 h). Any 401 on a request that carried the token signs the member out. A member lands on their role's page after login (FR-1.4): provider `/provider`, shop owner `/shop`, admin `/admin/verifications`, user `/`. Pages a role may not use show "not available"; guests are sent to log in | Inc. 1 front end |
| D-28 | 2026-12-08 | The map view (FR-2.5, SI-3, Leaflet 1.9 + OpenStreetMap) is built in Increment 2 with real provider search results. It needs provider profiles with service locations (waiting on O-5); a map of sample providers would show fake locations | Table 4.1 |
| D-29 | 2026-12-08 | (O-5) The provider profile is created on the first save at `/api/providers/me`, not at registration. A provider appears in search and on the map only after setting `serviceLocation` and `serviceRadiusKm` (FR-2.3, $geoNear on the 2dsphere index) | Team |
| D-30 | 2026-12-08 | Locations are set by a pin on the Leaflet/OpenStreetMap map or the browser's "Use my location" (with permission). The typed area stays as the readable label. No geocoding service is used, so no location text leaves the server (SDD SCA-3: areas are coordinates) | Team |
| D-31 | 2026-12-08 | Table 4.2 lists only the main endpoints. Added under them: `GET /api/providers/:id` (public profile opened from search, FR-2.5), `PATCH /api/users/me/password` and `PATCH /api/users/me/deactivate` (FR-1.9, both need the password). Email cannot be changed, because it is the verified login (FR-1.3). Changing the password ends other sessions (as D-19) | FR-1.9, FR-2.5 |
| D-32 | 2026-12-08 | Search "best match" (FR-2.4) sorts by the Bayesian rating, then distance, the order the SDD uses without the AI ranker (FR-6.7). The prior count C in BR-3 is 3 (the SDD says only "a small prior count"); m is the mean rating of reviewed providers. Team may change C | BR-3, FR-6.7 |
| D-33 | 2026-12-08 | Uploads use multer 2.5.0 (MIT; busboy, streamsearch and append-field are MIT), approved by the team. Images only: JPG, PNG or WebP, recognised by the file's first bytes, at most 2 MB each (the SDD asks for type and size checks but gives no values). Files get random names; only the path is stored (REL-2). Photo endpoints added under `/api/providers/me`: `photo`, `work-photos` (at most 6, FR-1.7), `DELETE work-photos/:fileName`. CNIC images go to the private folder and are never served (SEC-5); the admin viewing endpoint comes with the verification queue in Increment 6 | SEC-3, SEC-5, FR-1.7, FR-1.8 |
| D-34 | 2026-12-08 | The "Area" text box of FR-2.1 stays. When no map point is chosen, the typed text is matched against the provider's area name (`users.area`). When a point is chosen, the radius rule of BR-8 applies and the text is ignored. No geocoding (D-30) | FR-2.1, D-30 |
| D-35 | 2026-12-08 | Map: Leaflet 1.9.4 (BSD-2-Clause, no dependencies; listed in the SDD as "Leaflet with OpenStreetMap 1.9.x" and in SI-3) with OpenStreetMap tiles and the required attribution. The map pages load on demand, so the home page does not download Leaflet. OpenStreetMap's public tile server is meant for light use: before a public launch, check its tile usage policy or switch to another free tile source | SI-3 |
| D-36 | 2026-12-08 | After logging out or deactivating, the app reloads at the home page. This fixes the open issue where logging out on a protected page landed on /login, and leaves nothing of the member in memory | FR-1.9 |
| D-37 | 2026-12-08 | Basic notifications are built in Increment 3 (answer to O-6): the server saves in-app notification records in the existing `notifications` collection (job posted → matching providers, offer received, hired, direct request declined or timed out, status changes) and the client shows a simple list behind a bell. Email notifications, settings and the rest of FR-7 stay in Increment 5 | Team, O-6 |
| D-38 | 2026-12-08 | Until the admin verification queue of Increment 6 exists, a development-only script marks chosen test providers as Verified so offers (BR-1) can be tested. It refuses to run when `NODE_ENV` is `production` and is never part of the app (answer to O-7) | Team, O-7 |
| D-39 | 2026-12-08 | When a direct request is declined, or the provider does not reply within 2 hours, the job stays Open and the user is notified. The user then either sends a direct request to another provider or makes the job public so matching providers can send offers (answer to O-8; Fig. 4.15 keeps the job Open) | Team, O-8, UC-08 |
| D-40 | 2026-12-08 | For a direct hire, `acceptedOfferId` stays empty. `assignedProviderId` holds the provider and the `statusHistory` entry records that the hire came from a direct request (answer to O-8) | Team, O-8 |
| D-41 | 2026-12-08 | Scheduler duplicate-run protection uses idempotent conditional updates only (for example, update a job to Expired only where it is still Open and past `expiresAt`). No lock field and no schema change (answer to O-9) | Team default, O-9 |
| D-42 | 2026-12-08 | One optional date field, `directRequestedAt`, is added to `jobRequests`. It is set when a direct request is sent, and the 2-hour timeout (UC-08) is checked against it. No new collection | Team |
| D-43 | 2026-12-08 | The nightly database backup listed for the scheduler (SDD 4.3) moves to Increment 6 ("hardening"), because it needs MongoDB Database Tools on the deployment machine. Increment 3 builds the three job rules: 7-day expiry (BR-5), 48-hour auto-confirm (BR-6) and the 2-hour direct timeout (UC-08) | Team |
| D-44 | 2026-12-08 | Reliability counting (BR-4): `acceptedJobs` goes up by one when a provider is hired, and `completedJobs` goes up by one when the job is confirmed (by the user or automatically after 48 h). If the provider cancels, the accepted job stays counted, so reliability drops. If the user cancels, the accepted count is taken back, so reliability does not change | BR-4, FR-3.7 |
| D-45 | 2026-12-08 | The scheduler runs inside the Express server with a plain timer (no extra library) and checks the three job rules every few minutes, using the conditional updates of D-41. It is switched off in tests, which call the rules directly | SDD 4.3, D-41 |
| D-46 | 2026-12-08 | In Increment 3 a direct request is sent from the provider's public profile page. Sending one from the ranked recommendations (FR-6.3) comes with the AI engine in Increment 4 | FR-3.4, FR-6.3 |

## Open: must be decided before the increment named

| # | Needed by | Question |
|---|---|---|
| O-10 | Inc. 4 | Retraining data: should the AI service read `trainingSamples` read-only (Fig. 2.1, 4.7.2), or should Express send the samples in the `/retrain` request (SDD 4.3: "the only component allowed to read and write the database")? |
| O-11 | Inc. 4 | Who writes `modelVersions`? Recommended under D-3: the AI service returns metrics and Express writes the record |
| O-12 | Inc. 4 | Does the 1,500-sample dataset exist yet? |
| O-13 | Inc. 5 | Does the review window start at `completedAt` or `confirmedAt`? Who may review a shop, and is there a unique index on (reviewer, shop)? |
| O-14 | Inc. 5 | Shop keyword search through the AI: the dataset covers service categories only |
| O-15 | Inc. 6 | Category merge: what happens to jobs, providers and samples that reference the merged category? Where are warnings recorded? |
| O-16 | Inc. 6 | Free hosting usually wipes local disks on restart, which affects uploaded files and model files. Where are they kept in production? Is `mongodump` available on the host? |
| O-17 | Inc. 5 | Shop timings format: the SDD gives `{day, open, close}` only. The model uses `mon`…`sun` and 24-hour `HH:MM` for now. Confirm, and say how "closed all day" is shown |
| O-18 | Inc. 5 | The SDD lists the 15 service categories but no shop categories (the mockup shows "Electrical goods"). Which shop categories should be seeded? Or are they added by the admin only? |
