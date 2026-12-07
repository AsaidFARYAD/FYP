// Input rules for /api/categories and /api/admin/categories (FR-9.4, USE-4).
import { CATEGORY_TYPE, values } from '../constants/enums.js';
import { body, query, mongoIdParam } from './common.js';

const typeMessage = `Type must be one of: ${values(CATEGORY_TYPE).join(', ')}.`;

export const listCategoriesRules = [
  query('type').optional().isIn(values(CATEGORY_TYPE)).withMessage(typeMessage),
];

const optionalFields = [
  body('nameUrdu').optional().trim().isLength({ max: 60 }).withMessage('Urdu name must be at most 60 characters.'),
  body('keywords').optional().isArray({ max: 50 }).withMessage('Keywords must be a list (at most 50).'),
  body('keywords.*').isString().trim().toLowerCase().isLength({ min: 1, max: 40 }),
  body('relatedIds').optional().isArray({ max: 20 }).withMessage('Related categories must be a list.'),
  body('relatedIds.*').isMongoId().withMessage('Invalid related category.'),
];

export const createCategoryRules = [
  body('name').trim().notEmpty().withMessage('Name is required.').bail()
    .isLength({ max: 60 }).withMessage('Name must be at most 60 characters.'),
  body('type').isIn(values(CATEGORY_TYPE)).withMessage(typeMessage),
  ...optionalFields,
];

export const updateCategoryRules = [
  mongoIdParam(),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.').bail()
    .isLength({ max: 60 }).withMessage('Name must be at most 60 characters.'),
  body('type').optional().isIn(values(CATEGORY_TYPE)).withMessage(typeMessage),
  body('isActive').optional().isBoolean({ strict: true }).withMessage('isActive must be true or false.'),
  body('reason').optional().trim().isLength({ max: 500 }),
  ...optionalFields,
];
