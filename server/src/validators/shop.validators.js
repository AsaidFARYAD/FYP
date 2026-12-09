// Input rules for /api/shops (FR-5.1 to FR-5.3, SDD Table 4.7, D-62).
import { body, param, mongoIdParam, locationField } from './common.js';
import { PHONE_REGEX } from '../constants/enums.js';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const optionalPhone = (field, label) =>
  body(field).optional({ values: 'falsy' }).trim()
    .matches(PHONE_REGEX).withMessage(`${label} must be 11 digits in the format 03XXXXXXXXX.`);

// POST /api/shops and PUT /api/shops/mine: the whole shop page (FR-5.1).
export const saveShopRules = [
  body('name').isString().withMessage('Enter the shop name.').bail().trim()
    .isLength({ min: 2, max: 80 }).withMessage('Shop name must be 2 to 80 characters.'),
  body('categoryId').isMongoId().withMessage('Choose a shop category.'),
  body('description').optional().isString().trim()
    .isLength({ max: 500 }).withMessage('Description must be at most 500 characters.'),
  body('address').optional().isString().trim()
    .isLength({ max: 200 }).withMessage('Address must be at most 200 characters.'),
  ...locationField('location'),
  optionalPhone('phone', 'Phone'),
  optionalPhone('whatsapp', 'WhatsApp number'),
  // D-62: one entry per open day; a missing day is closed.
  body('timings').optional().isArray({ max: 7 }).withMessage('Give at most one opening time per day.').bail()
    .custom((list) => new Set(list.map((t) => t?.day)).size === list.length)
    .withMessage('Each day can appear only once.'),
  body('timings.*.day').isIn(DAYS).withMessage('Unknown day.'),
  body('timings.*.open').matches(TIME).withMessage('Opening time must be HH:MM (24-hour).'),
  body('timings.*.close').matches(TIME).withMessage('Closing time must be HH:MM (24-hour).'),
  body('timings.*').custom((t) => t.open !== t.close).withMessage('Opening and closing times must differ.'),
];

export const shopIdRules = [mongoIdParam()];

// A stored photo's file name: 32 hex characters and an image extension.
export const shopPhotoRules = [
  param('fileName').matches(/^[a-f0-9]{32}\.(jpg|png|webp)$/).withMessage('Photo not found.'),
];

// FR-5.3: a promotion with an end date in the future.
export const promotionRules = [
  body('title').isString().withMessage('Enter the offer text.').bail().trim()
    .isLength({ min: 2, max: 120 }).withMessage('Offer text must be 2 to 120 characters.'),
  body('endDate').isISO8601().withMessage('Choose the last day of the offer.').bail()
    .custom((value) => new Date(value) > new Date()).withMessage('The end date must be in the future.')
    .toDate(),
];

export const promotionIdRules = [mongoIdParam('promotionId')];

// FR-5.2: a product or service. Sent as multipart form data (with an optional
// picture), so numbers and booleans arrive as text.
const itemFields = (optional) => {
  const maybe = (rule) => (optional ? rule.optional() : rule);
  return [
    maybe(body('name')).isString().withMessage('Enter the item name.').bail().trim()
      .isLength({ min: 1, max: 80 }).withMessage('Item name must be 1 to 80 characters.'),
    maybe(body('type')).isIn(['product', 'service']).withMessage('Choose product or service.'),
    body('price').optional({ values: 'falsy' })
      .isInt({ min: 0, max: 10000000 }).withMessage('Price must be 0 to 10,000,000 rupees.').toInt(),
    body('isAvailable').optional().isBoolean().withMessage('Availability must be true or false.').toBoolean(true),
  ];
};
export const createItemRules = itemFields(false);
export const updateItemRules = [mongoIdParam('itemId'), ...itemFields(true)];
export const itemIdRules = [mongoIdParam('itemId')];
