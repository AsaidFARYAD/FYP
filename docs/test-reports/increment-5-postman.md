# Increment 5: Postman API test report

SDD Table 4.1 asks for "API tests with Postman for each endpoint" in every increment.

- **Collection:** [docs/postman/increment-5.postman_collection.json](../postman/increment-5.postman_collection.json) (68 requests in 7 folders)
- **Test accounts:** `npm run dev:postman-accounts` (D-49), now also with a shop owner (`postman3.shop@example.com`)
- **Run on:** 09/12/2026, local API and local MongoDB, with Newman 6 (`npx -y newman@6 run ... --working-dir docs/postman`)
- **Two runs**, because the administrator's approval queue comes in Increment 6 (D-61):
  - Run A, folders 0–2 (the shop is created as Pending): 26 requests, **36 assertions, 0 failed**
  - then `npm run dev:approve-shop -- postman3.shop@example.com`
  - Run B, folders 0 and 3–6: 49 requests, **71 assertions, 0 failed**

## What is covered

| Folder | Endpoints | Checks | Requirement | Result |
|---|---|---|---|---|
| 0. Set up | login, `GET /api/categories?type=shop`, `GET /api/providers/me`, `GET /api/shops/mine` | logs in the four accounts; 8 shop categories exist; reads ids | D-49, D-60 | Pass |
| 1. Shop page | `POST /api/shops`, `GET/PUT /api/shops/mine`, `GET /api/shops/:id`, `POST /api/shops/mine/logo`, `POST /api/shops/mine/photos` | no token → 401; customer → 403; bad name, phone and time → 400 with field errors; a service category → 400; null before creating; created as Pending and open now; second shop → 409; a pending shop is not public (404); edit stays Pending; logo uploaded; a fake image → 400 | FR-5.1, FR-5.4, BR-9, SEC-3, D-61, D-66 | Pass |
| 2. Catalogue and promotions | `POST/PATCH/DELETE /api/shops/:id/items`, `POST /api/shops/mine/promotions` | product and service added; unknown type → 400; another member → 403; product marked not available (price kept); service removed (204); offer that already ended → 400; 5-day offer posted | FR-5.2, FR-5.3 | Pass |
| 3. Public page and search | `GET /api/shops/:id`, `GET /api/shops/:id/items`, `GET /api/search/shops` | the approved shop is public, without status or note, with open/closed, WhatsApp number, offer and item; found by name and by item name; near search gives distance 0 and the offer flag; far search leaves it out; half a location → 400 | FR-5.1 to FR-5.5, D-63 | Pass |
| 4. Job, emails, messages | jobs, offers, `GET/POST /api/jobs/:id/messages`, status changes, `POST /api/reviews` | no messages before hiring (404); hiring; the provider's message; the customer sees 1 unread, reads it, can send; another provider → 404; start and complete; a review before confirmation → 409; confirm | FR-8.2, FR-8.3, D-58 | Pass |
| 5. Reviews and replies | `POST/PATCH /api/reviews`, `POST /api/reviews/:id/reply`, `GET /api/reviews`, `/received`, `/mine` | provider → 403; abusive word → 400 on `comment`; review saved; second → 409; edited to 5; the profile and public list show it; one reply, second → 409; owner reviewing own shop → 403; customer and provider B review the shop; average 3 of 2; owner sees 2 received and replies; the customer's own review | FR-7.1 to FR-7.5, BR-2, D-58, D-59, D-65 | Pass |
| 6. Reports and summary | `POST /api/reports`, `GET /api/providers/me/summary` | report saved as Open; same again → 409; own content → 400; no reason → 400; provider A's summary shows this month's confirmed job and review and reliability 0–1; customer → 403 | FR-7.6, FR-4.5, D-64 | Pass |

**Emails (FR-8.2):** with `SMTP_HOST` empty in development, the API prints each email in its terminal. The run printed "You are hired" to provider A and "Job completed" to the customer, each with the job link. The server tests check the same through the test outbox, and that `emailSent` is recorded.

## Not covered by Postman, and where it is tested instead

| Case | Covered by |
|---|---|
| Open/closed in Pakistan time, past midnight, days not listed | `server/tests/unit/increment5-rules.test.js` |
| The 14-day window after confirmation (needs a date 15 days back) | `server/tests/integration/increment5.test.js` |
| A rejected shop goes back to Pending when edited; a suspended owner's shop is hidden | `server/tests/integration/increment5.test.js` |
| Expired promotions hidden from the public but listed for the owner | `server/tests/integration/increment5.test.js` |
| Messages after a cancellation (read only) | `server/tests/integration/increment5.test.js` |
| Item pictures and shop photos with real files | `server/tests/integration/increment5.test.js` |

## Clean-up

After both runs, `npm run dev:postman-accounts -- remove` deleted the accounts with their shop (and its images), items, reviews, reports, jobs, messages and notifications. mongosh then showed every collection empty except the 23 categories and the settings document.
