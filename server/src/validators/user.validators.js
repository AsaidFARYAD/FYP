// Input rules for /api/users/me (FR-1.9). Email and role cannot be changed here.
import { body, phoneField, passwordField, locationField } from './common.js';

export const updateMeRules = [
  body('name').optional().trim()
    .isLength({ min: 3, max: 60 }).withMessage('Name must be 3 to 60 characters.'),
  phoneField().optional(),
  body('area').optional().trim()
    .notEmpty().withMessage('Area is required.').bail()
    .isLength({ max: 60 }).withMessage('Area must be at most 60 characters.'),
  ...locationField('location'),
];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Enter your current password.').isLength({ max: 72 }),
  passwordField('newPassword'),
];

export const deactivateRules = [
  body('password').isString().notEmpty().withMessage('Enter your password.').isLength({ max: 72 }),
];
