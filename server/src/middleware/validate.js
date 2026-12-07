// Step 6 of the middleware chain: input validation (FR-1.2, UI-4).
// Runs a list of express-validator rules from src/validators, then returns
// field-level errors like { message, errors: { email: 'Enter a valid email' } }.
import { validationResult, matchedData } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      const errors = {};
      for (const e of result.array()) {
        const field = e.path ?? e.param ?? 'request';
        if (!errors[field]) errors[field] = e.msg; // first message per field
      }
      throw ApiError.badRequest('Please correct the highlighted fields.', errors);
    }
    // Only fields that have a rule reach the controller: unexpected fields such as
    // "role: admin" on other routes, or "emailVerified", are dropped (mass assignment).
    req.valid = matchedData(req, { onlyValidData: true });
    next();
  },
];
