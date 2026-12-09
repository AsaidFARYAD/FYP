// Input rules for GET /api/search/providers (FR-2.1, FR-2.4).
import { query } from './common.js';
import { AVAILABILITY, values } from '../constants/enums.js';

export const SORT_OPTIONS = ['best', 'rating', 'distance'];

export const searchProvidersRules = [
  query('q').optional().isString().trim()
    .isLength({ max: 100 }).withMessage('Search text must be at most 100 characters.'),
  query('categoryId').optional().isMongoId().withMessage('Unknown service.'),
  // The searcher's point (D-30). Both or neither.
  query('lat').optional().isFloat({ min: -90, max: 90 }).withMessage('Invalid location.').toFloat(),
  query('lng').optional().isFloat({ min: -180, max: 180 }).withMessage('Invalid location.').toFloat(),
  query('lng').custom((lng, { req }) => (lng === undefined) === (req.query.lat === undefined))
    .withMessage('Send both latitude and longitude.'),
  // Typed area name, used only when no map point is sent (D-34).
  query('area').optional().isString().trim()
    .isLength({ max: 60 }).withMessage('Area must be at most 60 characters.'),
  query('radiusKm').optional().isInt({ min: 1, max: 25 }).withMessage('Radius must be 1 to 25 km.').toInt(),
  // FR-2.4 filters
  query('minRating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be 0 to 5.').toFloat(),
  query('verified').optional().isBoolean().withMessage('verified must be true or false.').toBoolean(true),
  query('availability').optional().isIn(values(AVAILABILITY))
    .withMessage(`Availability must be one of: ${values(AVAILABILITY).join(', ')}.`),
  query('maxPrice').optional().isInt({ min: 0 }).withMessage('Price must be 0 or more.').toInt(),
  // FR-2.4 sort. Sorting by distance needs a location.
  query('sort').optional().isIn(SORT_OPTIONS).withMessage(`Sort must be one of: ${SORT_OPTIONS.join(', ')}.`).bail()
    .custom((sort, { req }) => sort !== 'distance' || req.query.lat !== undefined)
    .withMessage('Choose a location to sort by distance.'),
  query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('Invalid page.').toInt(),
];

// GET /api/search/shops (D-63): keyword, shop category, map point and radius.
export const searchShopsRules = [
  query('q').optional().isString().trim()
    .isLength({ max: 100 }).withMessage('Search text must be at most 100 characters.'),
  query('categoryId').optional().isMongoId().withMessage('Unknown shop category.'),
  query('lat').optional().isFloat({ min: -90, max: 90 }).withMessage('Invalid location.').toFloat(),
  query('lng').optional().isFloat({ min: -180, max: 180 }).withMessage('Invalid location.').toFloat(),
  query('lng').custom((lng, { req }) => (lng === undefined) === (req.query.lat === undefined))
    .withMessage('Send both latitude and longitude.'),
  query('radiusKm').optional().isInt({ min: 1, max: 25 }).withMessage('Radius must be 1 to 25 km.').toInt(),
  query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('Invalid page.').toInt(),
];
