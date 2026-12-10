# API reference (MAIN-3)

Base URL in development: `http://localhost:5000`. Bodies are JSON unless marked *form* (multipart, for pictures). Protected routes need `Authorization: Bearer <token>` (CI-2). Every `/api` request counts towards 300 requests per 15 minutes per address; `/api/auth` has a stricter 20 (SEC-7).

The error format is the same everywhere:
```json
{ "message": "Please correct the highlighted fields.", "errors": { "price": "Price must be 0 to 10,000,000 rupees." } }
```
Common answers: `400` wrong input (with `errors` per field), `401` no or expired token, `403` wrong role or not your item, `404` not found or not visible to you, `409` the state does not allow it (for example deciding something twice), `503` the AI service is not available.

Authentication, the own account and categories are in [increment-1.md](increment-1.md). Each increment's Postman collection in [docs/postman](../postman) calls every route below, and its report is in [docs/test-reports](../test-reports).

**Who:** U = user (customer), P = service provider, S = shop owner, A = administrator, M = any signed-in member, all = also visitors.

## Own account: `/api/users` (Increment 2, FR-1.9)

| Method and path | Who | Body | Success |
|---|---|---|---|
| `PATCH /api/users/me` | M | any of `name, phone, area, location {lat, lng}` | `200 { user }`; `409` phone taken |
| `PATCH /api/users/me/password` | M | `currentPassword, newPassword` | `200`, sessions on other devices end |
| `PATCH /api/users/me/deactivate` | M | `password` | `200`, the account is deactivated and the session ends |

## Providers: `/api/providers` (Increments 2–5)

| Method and path | Who | Body / query | Success |
|---|---|---|---|
| `GET /api/providers/me` | P | | `200 { profile }` (null before the first save), with own verification status and note |
| `PUT /api/providers/me` | P | `categoryIds[]` (1–5 services; 0 allowed only with a waiting service request), optional `requestedService` (a service that is not listed, 3–60 characters; `''` withdraws a waiting request, D-82), `skills[], experienceYears, bio, workingHours, serviceLocation {lat, lng}, serviceRadiusKm (1–25), visitCharge` | `200 { profile }`; verification fields in the body are ignored |
| `POST /api/providers/me/photo` | P | *form* `photo` | `200`; only JPEG, PNG or WebP, at most 2 MB each |
| `POST /api/providers/me/work-photos` | P | *form* `photos` (at most 6 in total) | `200` |
| `DELETE /api/providers/me/work-photos/:fileName` | P | | `200` |
| `POST /api/providers/me/verification` | P | *form* `cnicFront, cnicBack` | `202`, waits for the admin; stored outside public folders (SEC-5); `409` while already waiting |
| `PATCH /api/providers/me/availability` | P | `availability`: `available`, `busy` or `off` | `200` (FR-4.4) |
| `GET /api/providers/me/summary` | P | | `200 { summary }`: this month's jobs, rating and reliability (FR-4.5) |
| `GET /api/providers/:id` | all | | `200 { profile }`: public profile without phone, CNIC or account details (SEC-6) |

## Search: `/api/search` (Increments 2 and 5, FR-2.1 to FR-2.5)

| Method and path | Query | Success |
|---|---|---|
| `GET /api/search/providers` | optional `q, categoryId, lat & lng (together), area, radiusKm (1–25, default from settings), minRating, verified, availability, maxPrice, sort (best, rating, distance), page` | `200 { providers, total, page, pageSize, radiusKm }`: active providers whose own radius reaches the point (BR-8); best = Bayesian rating then distance (BR-3) |
| `GET /api/search/shops` | optional `q` (name or item), `categoryId, lat & lng, radiusKm, page` | `200 { shops, total, page, pageSize }`: approved shops with open/closed and offer flag |

## Jobs and offers: `/api/jobs`, `/api/offers` (Increments 3 and 4)

| Method and path | Who | Body / query | Success |
|---|---|---|---|
| `POST /api/jobs/predict` | U | `text` | `200 { predictions }`: top 3 services with confidence (FR-6.1); `503` when the AI service is down |
| `POST /api/jobs` | U (email verified) | *form or JSON* `categoryId, description, lat, lng`, optional `address, preferredAt, budgetMax, visibility (public, direct), photos` (up to 3) | `201 { job, recommended }`; Open, expires after 7 days (BR-5); the text is saved as a training sample (FR-6.5) |
| `GET /api/jobs` | M | | `200`: a user's own jobs (FR-3.8); a provider's direct requests, sent offers and hired jobs (FR-4.2) |
| `GET /api/jobs/matching` | P | | `200`: open jobs in the provider's services and area (FR-4.1) |
| `GET /api/jobs/:id` | M | | `200 { job }`: what this viewer may see; phones only between the two parties after hiring (FR-3.6) |
| `GET /api/jobs/:id/recommendations` | U (owner) | | `200 { rankedBy, providers }` while Open: up to 10 with reasons, `rankedBy` `ai` or `fallback` (FR-6.3, FR-6.4, FR-6.7) |
| `POST /api/jobs/:id/offers` | P (verified) | `price, estimatedTime`, optional `message` | `201`/`200`: one offer per job, editable until someone is hired (BR-7) |
| `GET /api/jobs/:id/offers` | M | | `200 { offers }`: the owner sees all, a provider only their own (FR-3.3) |
| `PATCH /api/offers/:id/accept` | U (owner) | | `200`: hired; the job becomes Assigned, other offers are declined (FR-3.4) |
| `POST /api/jobs/:id/direct-request` | U | `profileId` | `200`: asks one provider; answer within 2 hours (UC-08) |
| `PATCH /api/jobs/:id/direct-request` | M | `action`: provider `accept` or `decline`; owner `makePublic` | `200` |
| `PATCH /api/jobs/:id/status` | M (a party) | `action`: `start`, `complete` (optional `finalPrice`), `confirm`, `cancel` (with `reason`) | `200`; auto-confirm after 48 hours (BR-6) |
| `GET /api/jobs/:id/messages` | U/P (the two parties after hiring) | | `200 { messages }`, marks incoming ones read (FR-8.3) |
| `POST /api/jobs/:id/messages` | U/P (the two parties) | `text` | `201`; read-only after cancellation |

## Notifications: `/api/notifications` (Increment 3, FR-8.1)

| Method and path | Who | Success |
|---|---|---|
| `GET /api/notifications` | M | `200 { notifications, unreadCount }` |
| `PATCH /api/notifications/read-all` | M | `200` |
| `PATCH /api/notifications/:id/read` | M | `200` |

## Shops: `/api/shops` (Increment 5, FR-5.1 to FR-5.5)

| Method and path | Who | Body | Success |
|---|---|---|---|
| `GET /api/shops/mine` | S | | `200 { shop }` with status and the admin's note (null before creating) |
| `POST /api/shops` | S | `name, categoryId` (shop type), `location {lat, lng}`, optional `description, address, phone, whatsapp, timings [{day, open, close}]` | `201 { shop }`, Pending until approved (BR-9); one shop per owner (`409`) |
| `PUT /api/shops/mine` | S | the same fields as creating | `200`; edits to an approved shop publish at once, a rejected shop goes back to Pending (BR-9) |
| `POST /api/shops/mine/logo` | S | *form* `logo` | `200` |
| `POST /api/shops/mine/photos` | S | *form* `photos` (at most 6) | `200` |
| `DELETE /api/shops/mine/photos/:fileName` | S | | `200` |
| `POST /api/shops/mine/promotions` | S | `title, endDate` (in the future) | `201`; shown until the end date (FR-5.3) |
| `DELETE /api/shops/mine/promotions/:promotionId` | S | | `200` |
| `GET /api/shops/:id` | all | | `200 { shop }`: approved shops only, with open/closed (FR-5.4) and call/WhatsApp/map details (FR-5.5) |
| `GET /api/shops/:id/items` | all | | `200 { items }` |
| `POST /api/shops/:id/items` | S (owner) | *form* `name, type (product, service), price`, optional `description, isAvailable, picture` | `201 { item }` (FR-5.2) |
| `PATCH /api/shops/:id/items/:itemId` | S (owner) | any of the same | `200` |
| `DELETE /api/shops/:id/items/:itemId` | S (owner) | | `204` |

## Reviews and reports (Increment 5, FR-7.1 to FR-7.6)

| Method and path | Who | Body / query | Success |
|---|---|---|---|
| `GET /api/reviews` | all | `providerId` or `shopId`, optional `page` | `200 { reviews, total }`: visible reviews only |
| `GET /api/reviews/mine` | M | `jobId` or `shopId` | `200 { review }` or null |
| `GET /api/reviews/received` | P, S | optional `page` | `200 { reviews, total }` |
| `POST /api/reviews` | M | `targetType: provider` with `jobId`, or `targetType: shop` with `shopId`; `rating` 1–5, optional `comment` | `201 { review }`; one per completed job within 14 days (BR-2), one per member and shop; abusive words refused (FR-7.4) |
| `PATCH /api/reviews/:id` | M (author) | `rating` and/or `comment` | `200` |
| `POST /api/reviews/:id/reply` | P, S (reviewed) | `text` | `200`; once per review (FR-7.5) |
| `POST /api/reports` | U, P, S | `targetType` (`review, profile, shop, job`), `targetId, reason`, optional `details` | `201 { report }`, Open; not about own content (`400`), not twice while open (`409`) |

## Administration: `/api/admin` (Increment 6, Module 9). Admin only

| Method and path | Body / query | Success |
|---|---|---|
| `GET /api/admin/verifications` | optional `page` | `200 { providers, total }`: waiting providers, oldest first, no CNIC paths |
| `GET /api/admin/verifications/:id/cnic/front` (or `/back`) | | `200` the image, not cached (SEC-5) |
| `PATCH /api/admin/verifications/:id` | `decision`: `approve`, or `reject` with `note` | `200 { verification }`; the provider gets a notification and an email |
| `GET /api/admin/service-requests` | | `200 { requests }`: services providers asked for that are not listed, oldest first (D-82) |
| `PATCH /api/admin/service-requests/:id` (provider profile id) | `decision`: `add` (with `name`, optional `nameUrdu`), `existing` (with `categoryId`), or `reject` (with `note`) | `200 { request }`; `add` creates the service category; the provider gets the service, a notification and an email; `409` if already decided or the name is taken |
| `GET /api/admin/shops` | optional `status` (`pending, approved, suspended, rejected`), `page` | `200 { shops, total }` |
| `PATCH /api/admin/shops/:id` | `action`: `approve`, `reject` (with `note`), `suspend` (with `note`), `restore` | `200 { shop }` |
| `GET /api/admin/reports` | optional `status` (`open, upheld, dismissed`), `page` | `200 { reports, total, reportThreshold }` with the content, reporter, owner and the owner's upheld reports in 30 days |
| `PATCH /api/admin/reports/:id` | `action` (`dismiss, hide, warn, suspend, block`), `reason` (3–500) | `200 { report }` with `autoSuspended` (BR-10); `hide` on a profile → `400` |
| `PATCH /api/admin/content/:type/:id` | type `review, job` or `shop`; `action` `hide` or `restore`, `reason` | `200 { content }` |
| `GET /api/admin/users` | optional `role, status, q` (name, email, phone), `page` | `200 { users, total }` |
| `PATCH /api/admin/users/:id` | `action` (`warn, suspend, block, reinstate`), `reason` | `200 { user }`; suspend/block end the sessions; admins `403` |
| `POST /api/admin/categories/:id/merge` | `targetId, reason` | `200 { merged }`: moves everything to the target, deactivates the old one (D-68) |
| `GET /api/admin/stats` | | `200 { stats }`: members, jobs by status, category and area, top providers, active shops, queues (FR-9.5) |
| `GET /api/admin/model` | | `200 { versions, samples, retraining }` |
| `POST /api/admin/model/retrain` | | `200 { result }`: new version, metrics, whether it was activated (FR-6.6); `503` AI service down; `409` already running |
| `GET /api/admin/settings` | | `200 { settings }` |
| `POST /api/admin/settings` | any of `weights {w1..w5}` (add up to 1), `confidenceThreshold, defaultRadiusKm, dMaxKm, jobExpiryDays, autoConfirmHours, reviewWindowDays, directTimeoutHours, reportThreshold, reportWindowDays`, optional `reason` | `200 { settings }`, logged (AI-3) |
| `GET /api/admin/logs` | optional `page` | `200 { logs, total }`: every admin action, newest first (FR-9.6) |

## AI service (internal, MAIN-2, CI-3)

Only the Express server calls it, with the shared key in `X-API-Key`; the browser never does.

| Method and path | Body | Success |
|---|---|---|
| `GET /health` | | `200 { status: "ok" }` |
| `POST /predict-category` | `text` | `200 { version, predictions }` (top 3); `503` no trained model |
| `POST /recommend` | `weights, dMaxKm, meanRating, priorCount, candidates` (at most 500) | `200 { ranked }` with score and reasons per provider (Equation 2.1) |
| `POST /retrain` | `samples [{text, label}]` | `200 { version, metrics, activated, previous, skippedLabels }`; `422` too little data |
