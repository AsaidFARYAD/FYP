// Input rules for POST /api/reports (FR-7.6).
import { body } from './common.js';

export const createReportRules = [
  body('targetType').isIn(['review', 'profile', 'shop', 'job']).withMessage('Choose what you are reporting.'),
  body('targetId').isMongoId().withMessage('Unknown item.'),
  body('reason').isString().withMessage('Give a reason.').bail().trim()
    .isLength({ min: 3, max: 100 }).withMessage('Reason must be 3 to 100 characters.'),
  body('details').optional().isString().trim()
    .isLength({ max: 1000 }).withMessage('Details must be at most 1000 characters.'),
];
