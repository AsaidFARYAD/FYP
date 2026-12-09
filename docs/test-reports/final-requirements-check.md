# Final requirements check (2026-12-09)

Every requirement ID in the SDD, checked against the code and the tests after Increment 6. Gaps found during the check were fixed and recorded as D-77.

**Status:**
- **Met:** built and tested.
- **Met locally:** measured on the development machine; it has to be measured again after deployment.
- **Deployment:** can only be done on the hosted system.
- **Open:** not done; the reason is given.

**Tests at the time of the check:** server 183/183 with the test database (71 without it), AI service 35/35, client 41/41, production build succeeds. Postman: Increment 1 39/39, Increment 2 68/68, Increment 3 113/113, Increment 4 55/55, Increment 5 107/107, Increment 6 113/113 assertions.

## Functional requirements

| ID | Status | Evidence |
|---|---|---|
| FR-1.1 to FR-1.6 | Met | Increment 1: register, verify email, login by email or phone, roles, password reset. `server/tests/integration/auth.test.js`, Postman Increment 1 |
| FR-1.7, FR-1.8 | Met | Provider profile, photos, CNIC upload (private storage). `providers-uploads.test.js`, Postman Increment 2 |
| FR-1.9 | Met | Edit account, change password, deactivate. Postman Increment 2 |
| FR-2.1 to FR-2.5 | Met | Search by keyword, category and area; Roman Urdu keywords mapped by the AI (FR-2.2, Increment 4); filters, sort, cards and map. `providers-search.test.js` |
| FR-2.6 | **Open** | "Could" priority: suggesting related categories or nearby areas when nothing is found. Not built; it can be added on top of the related-category links the admin now maintains (FR-9.4) |
| FR-3.1 to FR-3.8 | Met | Increment 3: jobs with up to 3 photos, offers, hiring, direct requests, status, phone after assignment, cancellation, job history. `jobs.test.js`, Postman Increment 3 |
| FR-4.1 to FR-4.3 | Met | Matching jobs, own offers and jobs, start and complete. Postman Increment 3 |
| FR-4.4 | Met | Availability (added in Increment 4) |
| FR-4.5 | Met | Monthly summary. Postman Increment 5 |
| FR-5.1 to FR-5.5 | Met | Increment 5: shop page, catalogue, promotions, open/closed, call/WhatsApp/map. `increment5.test.js`, Postman Increment 5 |
| FR-6.1 to FR-6.5, FR-6.7 | Met | Increment 4: prediction, top-3 choice, ranking with reasons, training samples, 3-second fallback. `matching.test.js`, AI service tests |
| FR-6.6 | Met | Increment 6: retraining from the admin page; only a more accurate model is activated |
| FR-7.1 to FR-7.6 | Met | Increment 5: reviews, shop reviews, averages, abusive words, replies, reports |
| FR-8.1 to FR-8.3 | Met | Notifications (Increment 3), emails (Increments 5 and 6), job messages (Increment 5) |
| FR-9.1 to FR-9.6 | Met | Increment 6: queues, moderation, categories with merge, statistics, action log. `increment6.test.js`, Postman Increment 6 |

## Business rules

| ID | Status | Evidence |
|---|---|---|
| BR-1 | Met | Only verified providers send offers or are recommended (`jobs.test.js`, `matching.test.js`) |
| BR-2 | Met | One review per completed job within 14 days (`increment5.test.js`) |
| BR-3 | Met | Bayesian average in search and ranking (`server/src/modules/matching/rating.js`) |
| BR-4 | Met | Reliability from completed and accepted jobs; provider cancellations count |
| BR-5, BR-6 | Met | 7-day expiry and 48-hour auto-confirm in the scheduler (unit tests) |
| BR-7 | Met | One editable offer per provider and job (unique index, tests) |
| BR-8 | Met | 10 km default; the provider's own radius must reach the searcher |
| BR-9 | Met | New shops wait for approval; edits to approved shops publish at once; rejected shops go back to Pending |
| BR-10 | Met | Three upheld reports in 30 days suspend the account (`increment6.test.js`) |

## Performance (`npm run perf:check`, 10,000 generated providers, local machine)

| ID | Status | Result |
|---|---|---|
| PER-1 | Met locally | 95% of 200 searches within 0.7 s (limit 3 s); under 100 members at once the slowest kind of search took 2.2 s at the 95th percentile. The 4G part is measured after deployment |
| PER-2 | Met locally | Prediction 95% within 28 ms (limit 1 s); ranking 500 providers within 64 ms (limit 2 s). The AI service limit was raised from 200 to 500 to meet this (D-77) |
| PER-3 | Deployment | The home page now loads 2 photos (227 KB) instead of 8 (about 1.2 MB) and the main script is 178 KB compressed. Load time on a mid-range phone over 4G can only be measured on the hosted site |
| PER-4 | Met locally | 100 members at once, 500 requests, 0 errors; 95% finished their five requests within 4.5 s (was 18 s before the search fix, D-77) |

## Security

| ID | Status | Evidence |
|---|---|---|
| SEC-1 | Met | bcrypt hashes; the hash is never returned (`select: false`, tests) |
| SEC-2 | Met | JWT for 24 hours; `tokenVersion` ends sessions on suspend, block, password change (tested in Postman Increment 6) |
| SEC-3 | Deployment | HTTPS comes from the host |
| SEC-4 | Met | `authenticate`/`authorize` on every protected route; Postman checks 401/403 in every increment |
| SEC-5 | Met | CNIC files outside public folders, streamed only to admins (Postman Increment 6) |
| SEC-6 | Met | Phone only to the two parties after hiring (`jobs.service.js`, tests); never in search or public profiles |
| SEC-7 | Met | helmet headers, JSON size limit, input validation, rate limits (300 and 20 per 15 min), upload type checked by file signature |
| SEC-8 | Met | No admin registration; `role: admin` refused; `npm run seed:admin` |

## Reliability, scalability, maintainability, compatibility

| ID | Status | Evidence |
|---|---|---|
| REL-1 | Deployment | 99% monthly availability depends on the host |
| REL-2 | Met | `npm run backup`, keeps 14; nightly when `BACKUP_ENABLED=true` (tried with mongodump); production storage at deployment (D-69) |
| REL-3 | Met | Fallback sorting when the AI service fails (`matching.test.js`) |
| SCA-1 | Met | No server-side sessions in the API or the AI service; JWT only |
| SCA-2 | Met | Category/status and 2dsphere indexes; measured with 10,000 providers (PER-1, PER-4); report indexes added (D-77) |
| SCA-3 | Met | New categories through the admin page; towns are only data (locations and areas) |
| MAIN-1 | Met | `server/src/modules/<module>/` with routes, controller and service files; models separate |
| MAIN-2 | Met | The AI service is Python/FastAPI, reached only through its HTTP API with a key |
| MAIN-3 | Met | GitHub with commit history; API documented in [docs/api](../api/README.md) (completed in this check) |
| COMP-1 | **Partly** | Tested in a Chromium browser on desktop and phone sizes. Firefox, Safari and real phones still need a manual check before the demo |
| COMP-2 | Met | Every public page and 21 signed-in pages checked at 360 px without sideways scrolling (the top bar was fixed, D-77); layouts are limited to 1280 px, so 1920 px screens show centred content |

## Usability and interface

| ID | Status | Evidence |
|---|---|---|
| USE-1, USE-2 | **Open** | Time to post a job (3 min) and to create a shop page (15 min) need a short test with real first-time users. The forms are short and checked, but no timing with users has been done |
| USE-3 | Met | Main actions reachable from the navigation and dashboards; buttons at least 40 px high |
| USE-4 | Met | All 23 categories have English and Urdu names |
| USE-5 | Met | Short error messages beside fields; contrast checked: all text colours at least 4.5:1 after the "Available" badge fix (D-77) |
| UI-1 | Met | Separate pages per role with a shared top bar |
| UI-2 | Met | Base text 16 px, smallest reading text 14 px; buttons at least 40 px |
| UI-3 | Met | Provider cards show name, photo, verified badge, rating, distance, availability |
| UI-4 | Met | Required fields marked; messages beside fields |
| UI-5 | Met | Dates DD/MM/YYYY; prices in Rs. |
| HI-1 | Met | Runs in a normal browser; no special hardware |
| HI-2 | Met | Location asked only when the user taps "Use my location"; a map pin otherwise |
| HI-3 | Met | Image inputs open the camera or gallery on phones (profile, work, job, CNIC, shop) |
| SI-1 | Met / Deployment | Mongoose; development uses local MongoDB, MongoDB Atlas at deployment |
| SI-2 | Met | `/predict-category` and `/recommend` with JSON |
| SI-3 | Met | Leaflet with OpenStreetMap tiles |
| SI-4 | Met | Nodemailer over SMTP (printed in development) |
| CI-1 | Met / Deployment | REST with JSON; HTTPS at deployment |
| CI-2 | Met | JWT in the Authorization header |
| CI-3 | Met | AI service needs the `X-API-Key` only the server has |

## AI model

| ID | Status | Evidence |
|---|---|---|
| AI-1, AI-2 | **Open** | Need the collected dataset (D-50). On the 300-line development sample: accuracy 65–72%, top-3 85–90%, which is below the targets; these numbers only show that the pipeline works |
| AI-3 | Met | Weights changed on the settings page without code changes |
| AI-4 | Met | Each recommendation shows its two strongest factors and a sentence |

## Use cases

UC-01 to UC-18 are covered through the requirements above. Each use case's main flow was run in the browser during its increment's browser check and through the Postman collections.

## Still to do

1. **The collected dataset**, then the AI-1/AI-2 evaluation.
2. **Deployment:**
   - HTTPS (SEC-3, CI-1), MongoDB Atlas (SI-1), backups storage (REL-2).
   - Measure PER-1 over 4G and PER-3 on a phone.
   - Availability monitoring (REL-1).
3. **A short test with 3–5 real users** for USE-1 and USE-2, and a check in Firefox, Safari and on a real phone (COMP-1).
4. **Optional:** FR-2.6 (a "could").
