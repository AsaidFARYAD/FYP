// Input rules for /api/reviews (FR-7.1 to FR-7.5, D-58, D-59).
import { body, query, mongoIdParam } from './common.js';

const rating = (optional) => {
  const rule = body('rating');
  return (optional ? rule.optional() : rule)
    .isInt({ min: 1, max: 5 }).withMessage('Choose 1 to 5 stars.').toInt();
};
const comment = body('comment').optional().isString().trim()
  .isLength({ max: 500 }).withMessage('Comment must be at most 500 characters.');

// POST /api/reviews: a provider review names the completed job; a shop review the shop.
export const createReviewRules = [
  body('targetType').isIn(['provider', 'shop']).withMessage('Choose what you are reviewing.'),
  body('jobId').if(body('targetType').equals('provider')).isMongoId().withMessage('Unknown job.'),
  body('shopId').if(body('targetType').equals('shop')).isMongoId().withMessage('Unknown shop.'),
  rating(false),
  comment,
];

export const updateReviewRules = [mongoIdParam(), rating(true), comment];

export const replyRules = [
  mongoIdParam(),
  body('text').isString().withMessage('Write a reply.').bail().trim()
    .isLength({ min: 1, max: 500 }).withMessage('Reply must be 1 to 500 characters.'),
];

// GET /api/reviews?providerId=… (profile id) or ?shopId=…
export const listReviewsRules = [
  query('providerId').optional().isMongoId().withMessage('Unknown provider.'),
  query('shopId').optional().isMongoId().withMessage('Unknown shop.'),
  query('shopId').custom((shopId, { req }) => Boolean(shopId) !== Boolean(req.query.providerId))
    .withMessage('Give a provider or a shop.'),
  query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('Invalid page.').toInt(),
];

// GET /api/reviews/mine?jobId=… or ?shopId=…: the member's own review, if any.
export const myReviewRules = [
  query('jobId').optional().isMongoId().withMessage('Unknown job.'),
  query('shopId').optional().isMongoId().withMessage('Unknown shop.'),
  query('shopId').custom((shopId, { req }) => Boolean(shopId) !== Boolean(req.query.jobId))
    .withMessage('Give a job or a shop.'),
];

export const receivedRules = [
  query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('Invalid page.').toInt(),
];
