// Allowed values from the SDD (Figure 4.21, data dictionaries 4.3 to 4.7, state
// diagrams 4.15 to 4.17). Models, validators and services import from here, so a
// value is never typed twice.

// users.role (Table 4.3; spelling decision D-12)
export const ROLES = Object.freeze({
  USER: 'user',
  PROVIDER: 'provider',
  SHOP_OWNER: 'shop_owner',
  ADMIN: 'admin',
});

// SEC-8: registration accepts only these. "admin" is never accepted from input.
export const REGISTERABLE_ROLES = Object.freeze([ROLES.USER, ROLES.PROVIDER, ROLES.SHOP_OWNER]);

// users.status (Table 4.3, Figure 4.16)
export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BLOCKED: 'blocked',
  DEACTIVATED: 'deactivated',
});

// providerProfiles.availability (FR-4.4; Ap = 1 / 0.5 / 0)
export const AVAILABILITY = Object.freeze({
  AVAILABLE: 'available',
  BUSY: 'busy',
  OFF: 'off',
});

// providerProfiles.verification.status (Figure 4.16)
export const VERIFICATION_STATUS = Object.freeze({
  UNVERIFIED: 'unverified',
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
});

// categories.type (Figure 4.21)
export const CATEGORY_TYPE = Object.freeze({ SERVICE: 'service', SHOP: 'shop' });

// jobRequests.status (FR-3.5, Figure 4.15). Written exactly as the SDD's JobStatus.
export const JOB_STATUS = Object.freeze({
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'InProgress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
});

// jobRequests.visibility (FR-3.4)
export const JOB_VISIBILITY = Object.freeze({ PUBLIC: 'public', DIRECT: 'direct' });

// offers.status (Table 4.6)
export const OFFER_STATUS = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
});

// shops.status (Table 4.7, Figure 4.17)
export const SHOP_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
});

// catalogueItems.type (Table 4.7)
export const CATALOGUE_ITEM_TYPE = Object.freeze({ PRODUCT: 'product', SERVICE: 'service' });

// reviews.targetType and reviews.status (Table 4.6, Figure 4.21)
export const REVIEW_TARGET = Object.freeze({ PROVIDER: 'provider', SHOP: 'shop' });
export const REVIEW_STATUS = Object.freeze({ VISIBLE: 'visible', HIDDEN: 'hidden' });

// reports.targetType and reports.status (Figure 4.21)
export const REPORT_TARGET = Object.freeze({
  REVIEW: 'review',
  PROFILE: 'profile',
  SHOP: 'shop',
  JOB: 'job',
});
export const REPORT_STATUS = Object.freeze({
  OPEN: 'open',
  DISMISSED: 'dismissed',
  UPHELD: 'upheld',
});

// trainingSamples (Figure 4.21; spelling decision D-16)
export const SAMPLE_LANGUAGE = Object.freeze({ EN: 'en', ROMAN_UR: 'roman_ur' });
export const SAMPLE_SOURCE = Object.freeze({ SEED: 'seed', USER: 'user' });

// Formats (Table 4.3, FR-1.2)
export const PHONE_REGEX = /^03\d{9}$/; // 03XXXXXXXXX, 11 digits
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/; // >= 8 chars, letters and digits

export const values = (enumObject) => Object.values(enumObject);

// notifications.type (FR-8.1, D-37). The client picks the wording from this type.
export const NOTIFICATION_TYPE = Object.freeze({
  JOB_MATCH: 'job_match', // a new public job matches the provider
  OFFER_RECEIVED: 'offer_received',
  OFFER_ACCEPTED: 'offer_accepted',
  OFFER_REJECTED: 'offer_rejected', // another offer was accepted, or the job closed
  DIRECT_REQUEST: 'direct_request',
  DIRECT_ACCEPTED: 'direct_accepted',
  DIRECT_DECLINED: 'direct_declined',
  DIRECT_TIMED_OUT: 'direct_timed_out',
  DIRECT_WITHDRAWN: 'direct_withdrawn',
  JOB_STARTED: 'job_started',
  JOB_COMPLETED: 'job_completed', // the customer is asked to confirm
  JOB_CONFIRMED: 'job_confirmed', // by the customer, or automatically after 48 h
  JOB_CANCELLED: 'job_cancelled',
  JOB_EXPIRED: 'job_expired',
  REVIEW_RECEIVED: 'review_received', // FR-8.1 reviews
  REVIEW_REPLIED: 'review_replied',
  VERIFICATION_RESULT: 'verification_result', // FR-9.1 approved or rejected
  SHOP_RESULT: 'shop_result', // FR-9.2 approved, rejected, suspended or restored
  ACCOUNT_WARNING: 'account_warning', // FR-9.3, D-71
  PARTY_SUSPENDED: 'party_suspended', // the other party of an active job was suspended or blocked (D-72)
  SERVICE_REQUEST: 'service_request', // to administrators: a provider asks for a service that is not listed (D-82)
  SERVICE_REQUEST_RESULT: 'service_request_result', // to the provider: added, matched to an existing service, or rejected
});

// A provider's request for a service that is not in the list (D-82).
export const SERVICE_REQUEST_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

// The largest service radius a provider can choose (FR-1.7, BR-8).
export const MAX_SERVICE_RADIUS_KM = 25;
