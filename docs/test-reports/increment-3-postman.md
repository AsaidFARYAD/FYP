# Increment 3: Postman API test report

SDD Table 4.1 asks for "API tests with Postman for each endpoint" in every increment.

- **Collection:** [docs/postman/increment-3.postman_collection.json](../postman/increment-3.postman_collection.json)
- **Test file:** [docs/postman/files/test-photo.png](../postman/files/test-photo.png), used as the job photo
- **Test accounts:** made by `npm run dev:postman-accounts` (D-49): a customer with a verified email and two verified providers (A and B, about 3 km apart, same service)
- **Run on:** 08/12/2026, against the local API (`npm run dev:server`) and local MongoDB
- **Runner:** Newman 6
- **Result:** 64 requests, 113 assertions, **0 failed**, 6.3 s. The accounts were then made again and the collection run a second time, with the same result

## What is covered

| Folder | Endpoints | Checks | Requirement | Result |
|---|---|---|---|---|
| 0. Set up | `POST /api/auth/login`, `GET /api/providers/me` | logs in the three prepared accounts; provider A is verified; reads the service and both profile ids | D-49 | Pass |
| 1. Post a job | `POST /api/jobs` | no token → 401; provider → 403; missing service, short description, no map point, past time, budget max below min → 400 with field errors; job with a photo → 201, Open, public, random photo name, expires 7 days later, history starts with Open; 4 photos → 400 | FR-3.1, FR-1.5, BR-5 | Pass |
| 2. Matching and notifications | `GET /api/jobs/matching`, `GET /api/jobs/:id`, `GET`/`PATCH /api/notifications` | provider A sees the job 0.1 km away with no offer yet; user → 403; before hiring, no address, exact point, history or customer phone; provider A got a `job_match` notification; another member cannot mark it read (404); mark one read, mark all read, unread count 0 | FR-4.1, FR-3.6, FR-8.1, D-37, D-48 | Pass |
| 3. Offers | `POST`/`GET /api/jobs/:id/offers` | invalid price and time → 400; user → 403; A sends (201); sending again edits the same offer (200); B sends (201); the customer sees both with price, time, rating, distance, verified badge and completed jobs, but no phone or email; B sees only its own offer; the customer got `offer_received` | FR-3.2, FR-3.3, BR-7, BR-1 | Pass |
| 4. Hiring | `PATCH /api/offers/:id/accept`, `GET /api/jobs/:id` | provider cannot accept (403); the customer accepts A: Assigned, hired by offer, A's phone shown; second accept → 409; A cannot edit the offer any more (409); B's offer is rejected and B got `offer_rejected`; A now sees the address and the customer's phone | FR-3.4, FR-3.6, BR-7 | Pass |
| 5. Status changes | `PATCH /api/jobs/:id/status`, `GET /api/providers/:id` | customer cannot start (403); complete before start → 409; unknown action → 400; provider B (not hired) → 404; A starts (InProgress); the customer cannot cancel after the start (409); complete without a price → 400; complete at Rs 950; the customer got `job_completed`; provider cannot confirm (403); the customer confirms; confirm again → 409; history Open → Assigned → InProgress → Completed → Completed (confirmed); A's public profile shows 1 completed job | FR-3.5, FR-3.7, FR-4.3, BR-4, BR-6 | Pass |
| 6. Direct requests and cancellation | `POST`/`PATCH /api/jobs/:id/direct-request`, `PATCH /api/jobs/:id/status` | direct job takes no offers (409); request to B; a second request while waiting → 409; A cannot see the job (404); B sees it in its requests and declines; the job stays Open with no request (D-39); the customer makes it public; cancel without a reason → 400; the customer cancels; a second direct job sent to A; A accepts: Assigned, hired by direct request, customer phone shown (D-40); A cancels before starting; the customer got `job_cancelled`, `direct_declined` and `direct_accepted` | FR-3.4, FR-3.7, D-39, D-40, D-47 | Pass |
| 7. Own lists | `GET /api/jobs` | the customer sees the run's 3 jobs, all their own, the first with 2 offers; provider A sees its two hired jobs (Completed and Cancelled) and its accepted offer | FR-3.8, FR-4.2 | Pass |

## Not covered by Postman, and where it is tested instead

| Case | Covered by |
|---|---|
| Scheduler rules: 7-day expiry (BR-5), 48-hour auto-confirm (BR-6), 2-hour direct request time-out (UC-08). Postman cannot wait days or hours | Server tests `tests/integration/jobs.test.js` call the three rules directly (D-45) |
| Unverified provider cannot send an offer (BR-1); provider outside its radius or service | Server tests `tests/integration/jobs.test.js` |
| Two accepts sent at the very same moment | **Not tested yet.** The accept is one conditional update (D-41), so only one should win; a later second accept is refused with 409 in both the server tests and this collection |
| Allowed status moves of Figure 4.15 | Server tests `tests/unit/jobRules.test.js` |
| Reliability counts after a cancellation (D-44) | Server tests `tests/integration/jobs.test.js` |
| The pages, Urdu right-to-left layout, the notification bell | Browser check of 08/12/2026 (PROJECT_PROCESS.md) |

## How to run it again

1. Start MongoDB and the API: `npm run dev:server` (from the project root).
2. Prepare the accounts, from `server/`: `npm run dev:postman-accounts`
3. Newman, from the project root:
   `npx newman run docs/postman/increment-3.postman_collection.json --working-dir docs/postman`
   In the Postman app: import the collection, set **Settings > General > Working directory** to the `docs/postman` folder (so the photo is found), then **Run collection**.
4. Clean up, from `server/`: `npm run dev:postman-accounts -- remove`

Step 2 must be repeated before every run, because the run leaves the jobs it made behind (folder 7 counts them). One run makes 3 of the 20 auth requests allowed per 15 minutes (SEC-7).

## Test data

The script makes `postman3.customer@example.com`, `postman3.provider.a@example.com` and `postman3.provider.b@example.com` (password `Postman123`, development database only). The run adds 3 jobs, 1 job photo, 2 offers and the notifications. `npm run dev:postman-accounts -- remove` deletes all of it. After the 08/12/2026 runs: 0 users, 0 profiles, 0 jobs, 0 offers, 0 notifications and no job photos were left.

**Correction (09/12/2026):** the 08/12 check counted `jobrequests` and `providerprofiles`, names that do not exist (the collections are `jobRequests` and `providerProfiles`), so those two zeros proved nothing. On 09/12 every collection was checked by its real name and all were empty except the 15 categories and the settings document.
