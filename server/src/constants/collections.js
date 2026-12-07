// The exact 15 MongoDB collections of SDD Figure 4.21 / Table 4.8.
// Every Mongoose model in src/models must pass one of these names explicitly as the
// collection name, because Mongoose would otherwise rename e.g. "providerProfiles"
// to "providerprofiles". Adding a collection requires SDD approval
// (tests/unit/collections.test.js fails if this list changes).

export const COLLECTIONS = Object.freeze({
  USERS: 'users',
  PROVIDER_PROFILES: 'providerProfiles',
  CATEGORIES: 'categories',
  JOB_REQUESTS: 'jobRequests',
  OFFERS: 'offers',
  SHOPS: 'shops',
  CATALOGUE_ITEMS: 'catalogueItems',
  REVIEWS: 'reviews',
  REPORTS: 'reports',
  NOTIFICATIONS: 'notifications',
  MESSAGES: 'messages',
  TRAINING_SAMPLES: 'trainingSamples',
  MODEL_VERSIONS: 'modelVersions',
  ADMIN_LOGS: 'adminLogs',
  SETTINGS: 'settings',
});
