# Increment 1: Postman API test report

SDD Table 4.1 asks for "API tests with Postman for each endpoint" in every increment.

- **Collection:** [docs/postman/increment-1.postman_collection.json](../postman/increment-1.postman_collection.json)
- **Environment:** [docs/postman/local.postman_environment.json](../postman/local.postman_environment.json) (admin login details are left empty; never commit real ones)
- **Run on:** 08/12/2026, against the local API (`npm run dev:server`) and local MongoDB
- **Runner:** Newman 6 (Postman's command-line runner), `npx newman run …`
- **Result:** 19 requests, 39 assertions, **0 failed**. 3 admin requests skipped (no admin seeded yet).

## What is covered

| Folder | Endpoint(s) | Checks | Requirement | Result |
|---|---|---|---|---|
| 1. Categories | `GET /api/categories` | 15 service categories, all `service`, sorted by name; unknown `type` → 400 with field error | FR-9.4 | Pass |
| 2. Register | `POST /api/auth/register` | 201 for a new user, not verified yet, no secrets in reply; same email/phone → 409 with both field errors; `role: admin` → 400; invalid name/email/phone/password/area → 400 with all five field errors | FR-1.1, FR-1.2, SEC-8, UI-4 | Pass |
| 3. Login | `POST /api/auth/login` | wrong password → 401, no token; email login → 200 with token and role; phone login → 200 | FR-1.4, D-21 | Pass |
| 4. Current member | `GET /api/users/me` | with token → 200, same account, no secrets; no token → 401; fake token → 401 | SEC-2, SEC-6 | Pass |
| 5. Email links | `verify-email`, `resend-verification`, `forgot`, `reset` | invalid verify link → 400; resend → 200; forgot for unknown email → 200 (same reply); invalid reset link → 400 | FR-1.3, FR-1.6 | Pass |
| 6. Role checks | `GET`/`POST /api/admin/categories` | user token → 403; no token → 401 | FR-1.5, SEC-4 | Pass |
| 7. Admin | admin login, list, update | admin login, list including inactive, bad id → 400 | FR-9.4 | **Skipped**: no admin seeded |

"No secrets" means the reply never contains `passwordHash`, `tokenVersion`, `failedLogins`, `verifyTokenHash` or `resetTokenHash`.

## Not covered by Postman, and where it is tested instead

| Case | Why not in Postman | Covered by |
|---|---|---|
| Opening a real verification or reset link | The token is only in the email | Server tests (`npm test` in `server/`: 67 pass with `TEST_MONGODB_URI` set to a database whose name contains "test"; 53 without one, because the database tests do not run), and the browser test of 08/12/2026 in PROJECT_PROCESS.md |
| Lock after 5 failed logins (423) | Would use most of the 20-per-15-minutes auth limit and lock the account | Server tests |
| Rate limit (429) | Would block the rest of the run | Server tests |
| Admin create/update/deactivate category | Changes the database | Server tests; folder 7 can be run read-only once the admin is seeded |

## How to run it again

1. Start MongoDB and the API: `npm run dev:server` (from the project root).
2. Either import both JSON files into the Postman app and press **Run collection**, or run:
   `npx newman run docs/postman/increment-1.postman_collection.json -e docs/postman/local.postman_environment.json`
3. For folder 7, seed the admin (`npm run seed:admin` in `server/` after filling `ADMIN_*` in `server/.env`) and put the admin email and password in the environment **in Postman only**.
4. Wait 15 minutes between full runs: one run makes 12 of the 20 auth requests allowed per 15 minutes (SEC-7).

Each run creates one user named `postman.<number>@example.com` in the database the API uses. After the 08/12/2026 run it was deleted again.
