# Increment 4: Postman API test report

SDD Table 4.1 asks for "API tests with Postman for each endpoint" in every increment.

- **Collection:** [docs/postman/increment-4.postman_collection.json](../postman/increment-4.postman_collection.json) (27 requests in 6 folders)
- **Test accounts:** `npm run dev:postman-accounts` (D-49): a customer and two verified providers of AC & Refrigeration Repair, A at 100 m from the job and B about 3 km away
- **Model:** trained on the development sample (D-50), version `v20261209-024624`
- **Run on:** 09/12/2026, local API, local AI service and local MongoDB, with Newman 6
- **Result:**
  - Folders 0–4 with the AI service running: 24 requests, **43 assertions, 0 failed**
  - Folders 0 and 5 with the AI service stopped: 8 requests, **12 assertions, 0 failed**

## What is covered

| Folder | Endpoints | Checks | Requirement | Result |
|---|---|---|---|---|
| 0. Set up | login, `GET /api/providers/me` | logs in the three prepared accounts; reads the service and profile ids | D-49 | Pass |
| 1. Category suggestion | `POST /api/jobs/predict` | no token → 401; provider → 403; too short → 400; English AC text → 3 suggestions, best first, AC & Refrigeration Repair on top, ids and confidences 0–1, threshold 0.6 and `confident` follows it; Roman Urdu wiring text → Electrician | FR-6.1, FR-6.2, D-55 | Pass |
| 2. Availability | `PATCH /api/providers/me/availability` | unknown value → 400; user → 403; B set to Busy | FR-4.4, D-57 | Pass |
| 3. Recommendations | `POST /api/jobs`, `GET /api/jobs/:id/recommendations`, `POST /api/jobs/:id/direct-request` | the post answer has `recommended`, ranked by the AI service; A (near, available) before B (far, busy); every provider has a reason; no phone or email; the owner loads them again; provider → 403; B set to Off is left out, then back to Available; a direct job comes with recommendations and the request is sent to a recommended provider | FR-6.3, FR-6.4, AI-4, D-54 | Pass |
| 4. Search keywords | `POST /api/jobs/predict`, `GET /api/search/providers` | the phrase "ac thanda nahi kar raha gas bharwani hai" is guessed as AC & Refrigeration Repair; search follows the 60% rule: confident → the AC providers are added, not confident → only the text match counts | FR-2.2, D-56 | Pass (the development model was not confident, see below) |
| 5. Fallback (AI service stopped) | `POST /api/jobs/predict`, `POST /api/jobs`, `GET /api/search/providers` | suggestion → 503, so the user chooses by hand; posting still works, ranked by the fallback (no reviews yet, so the nearer provider first, reason = distance); search still finds by text | FR-6.7, REL-3, D-55 | Pass |

**Training samples (FR-6.5):** checked with mongosh after the run. Each job the run posted was stored in `trainingSamples` with its text, the confirmed service and `source: user`.

## What the development model shows

With 16 training lines per service, Naive Bayes gives low, flat confidences: the right service comes first, but at only about 15–25%. So with this model:
- the post job form always shows the three choices (the FR-6.2 path below 60%);
- search keyword mapping (FR-2.2) does not add a service, because it needs at least 60%.

Both "confident" paths are tested in the server tests with a fake AI service (`tests/integration/matching.test.js`). With the collected dataset the confidences are expected to rise; check this again when it is added.

## Not covered by Postman, and where it is tested instead

| Case | Covered by |
|---|---|
| The AI answers too slowly (more than the time limit), answers with an error, or names unknown providers → fallback | Server tests `tests/integration/matching.test.js` with a fake AI service |
| Related services (Cp = 0.5), deactivated and unverified providers, providers outside their radius are not recommended | Server tests `tests/integration/matching.test.js` |
| Matching score of Equation 2.1, Bayesian rating, reasons | Python tests `ai-service/tests/unit/test_ranker.py` |
| Classifier, 80/20 training, metrics, model versions | Python tests `ai-service/tests/unit/test_training.py` and [increment-4-ai-evaluation.md](increment-4-ai-evaluation.md) |
| Pages: suggestion chips, recommendations, send request, availability switch, Urdu | Browser check of 09/12/2026 (PROJECT_PROCESS.md) |

## How to run it again

1. In `ai-service/`: train once with `python -m app.training.train`, then start the service: `uvicorn app.main:app --env-file .env --port 8000`.
2. Start the API: `npm run dev:server` (project root).
3. In `server/`: `npm run dev:postman-accounts`
4. From the project root, folders 0–4:
   `npx newman run docs/postman/increment-4.postman_collection.json --folder "0. Set up: log in the prepared accounts" --folder "1. Category suggestion (FR-6.1, FR-6.2)" --folder "2. Availability (FR-4.4)" --folder "3. Recommendations ranked by the AI service (FR-6.3, FR-6.4, AI-4)" --folder "4. Search keywords mapped by the AI (FR-2.2)"`
5. Stop the AI service, then run folders 0 and 5:
   `npx newman run docs/postman/increment-4.postman_collection.json --folder "0. Set up: log in the prepared accounts" --folder "5. Fallback (FR-6.7): run only with the AI service stopped"`
6. Clean up, in `server/`: `npm run dev:postman-accounts -- remove`. It also deletes the training samples of the jobs the collections posted (their text starts with "Postman test:").

## Test data

After the 09/12/2026 runs and the browser check, every collection was checked by its real name (`users`, `providerProfiles`, `jobRequests`, `offers`, `notifications`, `trainingSamples`): all are empty except the 15 categories and the settings document.
