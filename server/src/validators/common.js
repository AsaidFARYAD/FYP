// Reusable validation rules (express-validator), so each rule is written once (DRY).
import { body, param, query } from 'express-validator';
import { PHONE_REGEX, PASSWORD_REGEX } from '../constants/enums.js';

export const emailField = (field = 'email') =>
  body(field)
    .trim()
    .notEmpty().withMessage('Email is required.').bail()
    .isEmail().withMessage('Enter a valid email address.').bail()
    .isLength({ max: 100 }).withMessage('Email must be at most 100 characters.')
    .toLowerCase();

export const phoneField = (field = 'phone') =>
  body(field)
    .trim()
    .notEmpty().withMessage('Phone number is required.').bail()
    .matches(PHONE_REGEX).withMessage('Phone must be 11 digits in the format 03XXXXXXXXX.');

// FR-1.2: at least 8 characters with letters and digits.
// Max 72 because bcrypt ignores anything after 72 bytes.
export const passwordField = (field = 'password') =>
  body(field)
    .isString().withMessage('Password is required.').bail()
    .matches(PASSWORD_REGEX).withMessage('Password must be at least 8 characters and contain letters and digits.').bail()
    .isLength({ max: 72 }).withMessage('Password must be at most 72 characters.');

export const oneTimeTokenField = (location) =>
  location('token')
    .trim()
    .notEmpty().withMessage('The link is missing its token.').bail()
    .isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('The link is invalid.');

export const mongoIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage('Invalid identifier.');

export { body, param, query };

// A map point sent as { lat, lng } (D-30: chosen by a pin on the map or "Use my location").
// Both numbers are needed; the service turns them into a GeoJSON point.
export const locationField = (field) => [
  body(`${field}.lat`).optional()
    .isFloat({ min: -90, max: 90 }).withMessage('Choose a point on the map.').toFloat(),
  body(`${field}.lng`).optional()
    .isFloat({ min: -180, max: 180 }).withMessage('Choose a point on the map.').toFloat(),
  body(field).optional()
    .custom((value) => value !== null && typeof value === 'object' && value.lat != null && value.lng != null)
    .withMessage('Choose a point on the map.'),
];
