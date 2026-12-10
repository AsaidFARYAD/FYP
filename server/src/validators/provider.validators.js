// Input rules for PUT /api/providers/me (FR-1.7, SDD Table 4.4).
// Verification, ratings and job counts are not here: providers cannot set them.
// Photos come with file uploads in a later step.
import { body, param, mongoIdParam, locationField } from './common.js';

export const saveProfileRules = [
  // 0 is allowed only together with a requested service (checked in the service, D-82).
  body('categoryIds')
    .isArray({ max: 5 }).withMessage('Choose 1 to 5 services you offer.'),
  body('categoryIds.*').isMongoId().withMessage('Unknown service.'),
  // A service that is not in the list (D-82). An empty string withdraws a waiting request.
  body('requestedService').optional().isString().withMessage('Write the name of your service.').bail().trim()
    .isLength({ max: 60 }).withMessage('The service name must be at most 60 characters.')
    .custom((v) => v === '' || v.length >= 3).withMessage('The service name must be at least 3 characters.'),
  body('skills').optional()
    .isArray({ max: 10 }).withMessage('Add at most 10 skills.'),
  body('skills.*').isString().trim()
    .isLength({ min: 1, max: 40 }).withMessage('Each skill must be 1 to 40 characters.'),
  body('experienceYears').optional()
    .isInt({ min: 0, max: 50 }).withMessage('Experience must be 0 to 50 years.').toInt(),
  body('bio').optional().isString().trim()
    .isLength({ max: 1000 }).withMessage('About you must be at most 1000 characters.'),
  body('workingHours').optional().isString().trim()
    .isLength({ max: 100 }).withMessage('Working hours must be at most 100 characters.'),
  ...locationField('serviceLocation'),
  body('serviceRadiusKm').optional()
    .isInt({ min: 1, max: 25 }).withMessage('Service radius must be 1 to 25 km.').toInt(),
  body('visitCharge').optional()
    .isInt({ min: 0, max: 100000 }).withMessage('Visit charge must be 0 to 100,000 rupees.').toInt(),
];

export const providerIdRules = [mongoIdParam()];

// PATCH /api/providers/me/availability (FR-4.4).
export const availabilityRules = [
  body('availability').isIn(['available', 'busy', 'off']).withMessage('Choose Available, Busy or Off.'),
];

// A stored work photo's file name: 32 hex characters and an image extension.
export const workPhotoRules = [
  param('fileName').matches(/^[a-f0-9]{32}\.(jpg|png|webp)$/).withMessage('Photo not found.'),
];
