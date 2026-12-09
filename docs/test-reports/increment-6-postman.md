# Increment 6: Postman API test report

SDD Table 4.1 asks for "API tests with Postman for each endpoint" in every increment.

- **Collection:** [docs/postman/increment-6.postman_collection.json](../postman/increment-6.postman_collection.json) (77 requests in 9 folders)
- **Test accounts:** `npm run dev:postman-accounts` (D-49). For this increment it also makes a development-only admin (`postman3.admin@example.com`) and an unverified provider (`postman3.provider.c@example.com`) (D-76). There is still no public admin registration (SEC-8, D-14).
- **Run on:** 09/12/2026, local API, local AI service and local MongoDB, with Newman 6 (`npx -y newman@6 run docs/postman/increment-6.postman_collection.json --working-dir docs/postman`)
- **Result:** one run of all folders: 77 requests, **113 assertions, 0 failed** (8.7 s, average response 30 ms)
- The run makes 8 login requests (limit 20 per 15 minutes, SEC-7).

## What is covered

| Folder | Endpoints | Checks | Requirement | Result |
|---|---|---|---|---|
| 0. Set up | login, `GET /api/categories?type=shop`, `GET /api/providers/me` | logs in the six accounts; reads the ids | D-49, D-76 | Pass |
| 1. Only the admin | `/api/admin/stats`, `/users`, `/api/admin/categories` | no token → 401; customer, provider and shop owner → 403 | SEC-3, SEC-8 | Pass |
| 2. Provider verification | `POST /api/providers/me/verification`, `GET /api/admin/verifications`, `GET /api/admin/verifications/:id/cnic/:side`, `PATCH /api/admin/verifications/:id` | CNIC upload → 202; the queue lists provider C without any CNIC path; the admin gets the front picture as an image; unknown side → 400; a provider asking for the picture → 403; reject without a note → 400; reject with a note; deciding again → 409; the provider sees the note; sends again; approve → Verified; the provider got a `verification_result` notification | FR-9.1, UC-12, SEC-5, Figure 4.16 | Pass |
| 3. Shop approval | `POST /api/shops`, `GET /api/admin/shops`, `PATCH /api/admin/shops/:id`, `PUT /api/shops/mine`, `GET /api/shops/:id` | new shop Pending and in the queue; reject without a note → 400; reject with a note; the owner edits → Pending again; approve → public; suspend without a note → 400; suspend → hidden (404); restore → public again | FR-9.2, BR-9, Figure 4.17 | Pass |
| 4. Reports and moderation | `POST /api/reports`, `GET /api/admin/reports`, `PATCH /api/admin/reports/:id`, `PATCH /api/admin/content/:type/:id`, `GET /api/jobs/:id` | job and profile reported; open list shows the content owner and the threshold 3; no reason → 400; uphold by hiding the job; deciding again → 409; a provider cannot open the hidden job (404); the customer sees `hidden: true`; restore → the provider can open it; hiding a profile → 400 and the report stays Open; warn provider A (not auto-suspended, 1 of 3); provider A got an `account_warning` notification | FR-9.3, BR-10, D-70, D-71, D-76 | Pass |
| 5. Accounts | `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/users/me`, login | search finds provider B without password fields; short reason → 400; suspend; the old token → 401 (session ended); login → 403; reinstate; login works again; acting on an admin account → 403 | FR-9.3, D-72 | Pass |
| 6. Categories and merge | `POST /api/admin/categories`, `POST /api/admin/categories/:id/merge`, `GET /api/admin/categories`, `GET /api/categories` | two test categories added; duplicate name → 409; merge into itself → 400; into a shop type → 400; merge; the merged one is inactive with `mergedInto` set and gone from the public list | FR-9.4, D-68 | Pass |
| 7. Statistics, settings, log | `GET /api/admin/stats`, `GET/POST /api/admin/settings`, `GET /api/admin/logs` | statistics with members, jobs by category and area, top providers, active shops, queues; weights add up to 1; weights adding to 1.15 → 400; three values outside the limits → 400 with field errors; the same settings saved back (nothing left changed); the log lists this run's actions, newest first | FR-9.5, FR-9.6, AI-3, D-74, D-75 | Pass |
| 8. Model retraining | `GET /api/admin/model`, `POST /api/admin/model/retrain` | versions and sample counts; retraining on the real AI service gives a version, accuracy 0–1 and a decision, with the posted job text sent; one version in use afterwards | FR-6.6, UC-16, D-73 | Pass |

**Retraining numbers:** the AI service still trains on the 300-line development sample plus the stored job texts (D-50). In the browser check the new model reached 72.1% accuracy against 65% before, on a different random 80/20 split of 301 texts. This shows that retraining and the "only if better" rule work; it is **not** the evaluation of AI-1/AI-2, which needs the collected dataset.

## Not covered by Postman, and where it is tested instead

| Case | Covered by |
|---|---|
| Three upheld reports in 30 days suspend the account automatically (BR-10) and end its sessions | `server/tests/integration/increment6.test.js` |
| Hiding a review recalculates the rating | `server/tests/integration/increment6.test.js` |
| Decision emails (verification, shop, warning) | `server/tests/integration/increment6.test.js` (test outbox) |
| Retraining when the AI service is down (503) and when the new model is not better | `server/tests/integration/increment6.test.js` (fake AI service) |
| Backup timing, file names and keeping 14 | `server/tests/unit/increment6-rules.test.js` |
| The AI service `/retrain` endpoint itself | `ai-service/tests` (5 tests) |
| The admin pages, Urdu RTL and phone width | Browser check in PROJECT_PROCESS.md |

## Clean-up

After the run, `npm run dev:postman-accounts -- remove` deleted the six accounts with their CNIC pictures, shop, job, reports, notifications and admin log entries, and the two "Postman Test" categories. The retrained model version stays in the AI service and in `modelVersions`, as a real retraining would.
