// Input rules for the job, offer, direct request and status endpoints
// (FR-3.1 to FR-3.7, FR-4.3, SDD Tables 4.5 and 4.6).
// Posting a job may be multipart (with photos), so every value can arrive as text;
// the rules convert numbers and dates themselves. The map point comes as lat and lng.
import { body, mongoIdParam } from './common.js';

const rupees = (field, label) =>
  body(field).optional({ values: 'falsy' })
    .isInt({ min: 0, max: 10000000 }).withMessage(`${label} must be 0 to 10,000,000 rupees.`).toInt();

export const createJobRules = [
  body('categoryId').isMongoId().withMessage('Choose a service.'),
  body('description').isString().withMessage('Describe the work.').bail().trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be 10 to 1000 characters.'),
  body('lat').isFloat({ min: -90, max: 90 }).withMessage('Choose where the work is on the map.').toFloat(),
  body('lng').isFloat({ min: -180, max: 180 }).withMessage('Choose where the work is on the map.').toFloat(),
  body('address').optional().isString().trim()
    .isLength({ max: 200 }).withMessage('Address must be at most 200 characters.'),
  body('preferredAt').optional({ values: 'falsy' })
    .isISO8601().withMessage('Choose a valid date and time.').bail()
    .custom((value) => new Date(value) > new Date()).withMessage('The preferred time must be in the future.')
    .toDate(),
  rupees('budgetMin', 'Minimum budget'),
  rupees('budgetMax', 'Maximum budget'),
  body('budgetMax').optional({ values: 'falsy' })
    .custom((max, { req }) => !req.body.budgetMin || Number(max) >= Number(req.body.budgetMin))
    .withMessage('Maximum budget must not be less than the minimum.'),
  body('visibility').optional().isIn(['public', 'direct']).withMessage('Choose public or direct.'),
];

// POST /api/jobs/predict (FR-6.1): the same length as a job description.
export const predictRules = [
  body('text').isString().withMessage('Describe the work.').bail().trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be 10 to 1000 characters.'),
];

export const jobIdRules = [mongoIdParam()];

export const offerRules = [
  mongoIdParam(),
  body('price').isInt({ min: 0, max: 10000000 }).withMessage('Price must be 0 to 10,000,000 rupees.').toInt(),
  body('estimatedTime').isString().withMessage('Say how long the work takes.').bail().trim()
    .isLength({ min: 1, max: 50 }).withMessage('Time must be 1 to 50 characters, for example "2 hours".'),
  body('message').optional().isString().trim()
    .isLength({ max: 300 }).withMessage('Message must be at most 300 characters.'),
];

export const directRequestRules = [
  mongoIdParam(),
  body('profileId').isMongoId().withMessage('Choose a provider.'),
];

export const answerDirectRequestRules = [
  mongoIdParam(),
  body('action').isIn(['accept', 'decline', 'makePublic']).withMessage('Unknown action.'),
];

export const statusRules = [
  mongoIdParam(),
  body('action').isIn(['start', 'complete', 'confirm', 'cancel']).withMessage('Unknown action.'),
  body('reason').optional().isString().trim()
    .isLength({ max: 300 }).withMessage('Reason must be at most 300 characters.'),
  body('finalPrice').optional()
    .isInt({ min: 0, max: 10000000 }).withMessage('Final price must be 0 to 10,000,000 rupees.').toInt(),
];
