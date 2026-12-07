# Mongoose models

This folder holds **exactly 15 models**, one per collection in SDD Figure 4.21, plus `index.js`, which re-exports them all.

| File | Collection | SDD source |
|---|---|---|
| `User.js` | `users` | Table 4.3 |
| `ProviderProfile.js` | `providerProfiles` | Table 4.4 |
| `Category.js` | `categories` | Fig. 4.21 |
| `JobRequest.js` | `jobRequests` | Table 4.5 |
| `Offer.js` | `offers` | Table 4.6 |
| `Shop.js` | `shops` | Table 4.7 |
| `CatalogueItem.js` | `catalogueItems` | Table 4.7 |
| `Review.js` | `reviews` | Table 4.6 |
| `Report.js` | `reports` | Fig. 4.21 |
| `Notification.js` | `notifications` | Fig. 4.21 |
| `Message.js` | `messages` | Fig. 4.21 |
| `TrainingSample.js` | `trainingSamples` | Fig. 4.21 |
| `ModelVersion.js` | `modelVersions` | Fig. 4.21 |
| `AdminLog.js` | `adminLogs` | Fig. 4.21 |
| `Setting.js` | `settings` | Fig. 4.21 |

Rules:
- Each model passes its collection name from `src/constants/collections.js` explicitly, so Mongoose does not rename it.
- Allowed values (roles, statuses and so on) come from `src/constants/enums.js`.
- Sensitive fields are `select: false`: `passwordHash`, `emailToken`, `resetToken`, `verification.cnicFront`, `verification.cnicBack` (SDD 4.9.3).
- Models describe data only. Business rules live in services, and ownership checks in `src/policies`.
- Do not add a collection without SDD approval. `tests/unit/collections.test.js` and `tests/unit/models.test.js` enforce this.
