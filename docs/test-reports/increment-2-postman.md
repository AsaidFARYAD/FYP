# Increment 2: Postman API test report

SDD Table 4.1 asks for "API tests with Postman for each endpoint" in every increment.

- **Collection:** [docs/postman/increment-2.postman_collection.json](../postman/increment-2.postman_collection.json)
- **Test files:** [docs/postman/files](../postman/files): `test-photo.png` (a 1×1 picture) and `not-an-image.jpg` (an HTML text file named like a picture)
- **Run on:** 08/12/2026, against the local API (`npm run dev:server`) and local MongoDB
- **Runner:** Newman 6
- **Result:** 39 requests, 68 assertions, **0 failed**, 9.7 s

## What is covered

| Folder | Endpoints | Checks | Requirement | Result |
|---|---|---|---|---|
| 0. Set up | categories, register, login | picks a service category; creates a provider and a user with new emails | — | Pass |
| 1. Provider profile | `GET`, `PUT /api/providers/me` | no token → 401; user → 403; no profile before the first save; invalid services, radius, charge and location → 400 with field errors; first save creates the profile; cannot set itself verified, rated or give itself completed jobs | FR-1.7, FR-1.5, D-29 | Pass |
| 2. Photos and CNIC | `POST /me/photo`, `/me/verification`, `GET /uploads/...` | HTML file named `.jpg` → 400; PNG saved with a random name and served as `image/png`; one CNIC side → 400; both → 202 Pending; again → 409; own profile shows Pending and never the CNIC paths | FR-1.7, FR-1.8, SEC-3, SEC-5, D-33 | Pass |
| 3. Public profile and search | `GET /api/providers/:id`, `GET /api/search/providers` | public profile has no email, phone, CNIC or verification details; bad id → 400; search near the provider finds it at 0 km; far away (Lahore) does not (BR-8); keyword matches a skill; typed area matches without a point; verified filter and price filter leave it out; distance sort without a location → 400; latitude without longitude → 400 | FR-2.1–2.5, BR-8, SEC-6, D-34 | Pass |
| 4. Own account | `PATCH /api/users/me`, `/me/password`, `/me/deactivate` | name and home location saved, role and email unchanged; another account's phone → 409; wrong current password → 400; password changed, old token → 401, new password logs in; wrong password for deactivation → 400; after deactivation: token → 401, login → 403, gone from search, public profile → 404 | FR-1.9, D-19, D-31, SEC-8 | Pass |

## Not covered by Postman, and where it is tested instead

| Case | Covered by |
|---|---|
| Files over 2 MB, the 6 work photo limit, removing a work photo, resubmitting after Rejected | Server tests `tests/integration/providers-uploads.test.js` |
| CNIC images unreachable through `/uploads` and `../` paths | Server upload tests, and the browser check of 08/12/2026 (PROJECT_PROCESS.md) |
| Radius rule from both sides (provider's own radius smaller than the distance) | Server tests `tests/integration/providers-search.test.js` |
| The admin's verification decision | Increment 6 (admin queue) |

## How to run it again

1. Start MongoDB and the API: `npm run dev:server` (from the project root).
2. Newman, from the project root:
   `npx newman run docs/postman/increment-2.postman_collection.json --working-dir docs/postman`
   In the Postman app: import the collection, set **Settings > General > Working directory** to the `docs/postman` folder (so the upload files are found), then **Run collection**.
3. One run makes 6 of the 20 auth requests allowed per 15 minutes (SEC-7). Running it together with the Increment 1 collection (12) stays under the limit.

## Test data

Each run creates a provider and a user (`postman.provider.<number>@example.com`, `postman.user.<number>@example.com`), one profile, one photo in `server/storage/uploads/public/providers` and two CNIC copies in `server/storage/uploads/private/cnic`. The provider is deactivated by the last folder. To remove them from the development database:

```
mongosh mongodb://127.0.0.1:27017/community_hub --eval "const ids = db.users.find({ email: /^postman\.(provider|user)\.\d+@example\.com$/ }).toArray().map(u => u._id); db.providerProfiles.deleteMany({ userId: { \$in: ids } }); db.users.deleteMany({ _id: { \$in: ids } });"
```

and delete the files in the two upload folders (keep `.gitkeep`). After the 08/12/2026 run all of this was removed.
