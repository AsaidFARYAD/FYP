// Input rules for /api/auth (FR-1.1, FR-1.2, FR-1.4, FR-1.6).
import { REGISTERABLE_ROLES } from '../constants/enums.js';
import {
  body, query, emailField, phoneField, passwordField, oneTimeTokenField,
} from './common.js';

export const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.').bail()
    .isLength({ min: 3, max: 60 }).withMessage('Name must be 3 to 60 characters.'),
  emailField(),
  phoneField(),
  passwordField(),
  body('area')
    .trim()
    .notEmpty().withMessage('Area is required.').bail()
    .isLength({ max: 60 }).withMessage('Area must be at most 60 characters.'),
  // SEC-8: "admin" is not in this list, so { role: "admin" } is rejected here.
  body('role')
    .isIn(REGISTERABLE_ROLES)
    .withMessage(`Role must be one of: ${REGISTERABLE_ROLES.join(', ')}.`),
];

export const loginRules = [
  body('identifier')
    .trim()
    .notEmpty().withMessage('Enter your email or phone number.')
    .isLength({ max: 100 }),
  body('password').isString().notEmpty().withMessage('Enter your password.').isLength({ max: 72 }),
];

export const verifyEmailRules = [oneTimeTokenField(query)];

export const resendVerificationRules = [emailField()];

export const forgotPasswordRules = [emailField()];

export const resetPasswordRules = [oneTimeTokenField(body), passwordField()];
