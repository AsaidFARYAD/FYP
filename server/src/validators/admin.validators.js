// Input rules for the administrator endpoints (SDD Table 4.2, FR-9.1 to FR-9.6, FR-6.6, AI-3).
import { body, query, param, mongoIdParam } from './common.js';
import { ROLES, ACCOUNT_STATUS, SHOP_STATUS, REPORT_STATUS, values } from '../constants/enums.js';

const page = query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('Invalid page.').toInt();

// Every decision carries a reason or note, which is logged (FR-9.6).
const reasonField = (field = 'reason', { required = true } = {}) => {
  const chain = body(field);
  return (required ? chain : chain.optional({ values: 'falsy' }))
    .isString().withMessage('Write a short reason.').bail().trim()
    .isLength({ min: required ? 3 : 0, max: 500 }).withMessage('The reason must be 3 to 500 characters.');
};

// ---- Verification queue (FR-9.1) ----
export const verificationListRules = [page];

// Service requests (D-82): add as a new service, match to an existing one, or reject with a note.
export const serviceRequestDecisionRules = [
  mongoIdParam(),
  body('decision').isIn(['add', 'existing', 'reject']).withMessage('Choose add, existing or reject.'),
  body('name').if(body('decision').equals('add'))
    .isString().withMessage('Write the service name.').bail().trim()
    .isLength({ min: 3, max: 60 }).withMessage('The name must be 3 to 60 characters.'),
  body('nameUrdu').if(body('decision').equals('add')).optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 60 }).withMessage('The Urdu name must be at most 60 characters.'),
  body('categoryId').if(body('decision').equals('existing'))
    .isMongoId().withMessage('Choose a listed service.'),
  body('note').if(body('decision').equals('reject'))
    .isString().withMessage('Tell the provider why.').bail().trim()
    .isLength({ min: 3, max: 500 }).withMessage('The note must be 3 to 500 characters.'),
];
export const cnicRules = [mongoIdParam(), param('side').isIn(['front', 'back']).withMessage('Unknown side.')];
export const verificationDecisionRules = [
  mongoIdParam(),
  body('decision').isIn(['approve', 'reject']).withMessage('Choose approve or reject.'),
  // A rejection must tell the provider what to fix (Figure 4.14); a note is optional when approving.
  body('note').if(body('decision').equals('reject'))
    .isString().withMessage('Tell the provider what to fix.').bail().trim()
    .isLength({ min: 3, max: 500 }).withMessage('The note must be 3 to 500 characters.'),
  body('note').if(body('decision').equals('approve')).optional().isString().trim()
    .isLength({ max: 500 }).withMessage('The note must be at most 500 characters.'),
];

// ---- Shop approval (FR-9.2) ----
export const shopListRules = [
  query('status').optional().isIn(values(SHOP_STATUS)).withMessage('Unknown status.'),
  page,
];
export const shopDecisionRules = [
  mongoIdParam(),
  body('action').isIn(['approve', 'reject', 'suspend', 'restore']).withMessage('Choose an action.'),
  body('note').if(body('action').isIn(['reject', 'suspend']))
    .isString().withMessage('Write a short note for the owner.').bail().trim()
    .isLength({ min: 3, max: 500 }).withMessage('The note must be 3 to 500 characters.'),
  body('note').if(body('action').isIn(['approve', 'restore'])).optional().isString().trim()
    .isLength({ max: 500 }).withMessage('The note must be at most 500 characters.'),
];

// ---- Moderation (FR-9.3) ----
export const reportListRules = [
  query('status').optional().isIn(values(REPORT_STATUS)).withMessage('Unknown status.'),
  page,
];
export const reportDecisionRules = [
  mongoIdParam(),
  body('action').isIn(['dismiss', 'hide', 'warn', 'suspend', 'block']).withMessage('Choose an action.'),
  reasonField(),
];
export const userListRules = [
  query('role').optional().isIn(values(ROLES)).withMessage('Unknown role.'),
  query('status').optional().isIn(values(ACCOUNT_STATUS)).withMessage('Unknown status.'),
  query('q').optional().isString().trim().isLength({ max: 60 }).withMessage('Search must be at most 60 characters.'),
  page,
];
export const userActionRules = [
  mongoIdParam(),
  body('action').isIn(['warn', 'suspend', 'block', 'reinstate']).withMessage('Choose an action.'),
  reasonField(),
];
export const contentActionRules = [
  param('type').isIn(['review', 'job', 'shop']).withMessage('Unknown content type.'),
  mongoIdParam(),
  body('action').isIn(['hide', 'restore']).withMessage('Choose hide or restore.'),
  reasonField(),
];

// ---- Categories (FR-9.4, D-68) ----
export const mergeCategoryRules = [
  mongoIdParam(),
  body('targetId').isMongoId().withMessage('Choose the category to merge into.'),
  reasonField(),
];

// ---- Model (FR-6.6) and logs (FR-9.6) ----
export const logListRules = [page];

// ---- Settings (AI-3, D-75) ----
const fraction = (field) => body(field).optional().isFloat({ min: 0, max: 1 }).withMessage('Must be between 0 and 1.').toFloat();
const whole = (field, min, max) => body(field).optional()
  .isInt({ min, max }).withMessage(`Must be a whole number from ${min} to ${max}.`).toInt();

export const settingsRules = [
  ...['w1', 'w2', 'w3', 'w4', 'w5'].map((w) => fraction(`weights.${w}`)),
  body('weights').optional().custom((weights) => {
    const keys = ['w1', 'w2', 'w3', 'w4', 'w5'];
    if (!keys.every((k) => weights?.[k] != null)) throw new Error('Give all five weights.');
    const sum = keys.reduce((total, k) => total + Number(weights[k]), 0);
    if (Math.abs(sum - 1) > 0.001) throw new Error(`The five weights must add up to 1 (now ${Math.round(sum * 1000) / 1000}).`);
    return true;
  }),
  fraction('confidenceThreshold'),
  whole('defaultRadiusKm', 1, 25),
  whole('dMaxKm', 1, 50),
  whole('jobExpiryDays', 1, 60),
  whole('autoConfirmHours', 1, 240),
  whole('reviewWindowDays', 1, 60),
  whole('directTimeoutHours', 1, 48),
  whole('reportThreshold', 1, 20),
  whole('reportWindowDays', 1, 365),
  reasonField('reason', { required: false }),
];
