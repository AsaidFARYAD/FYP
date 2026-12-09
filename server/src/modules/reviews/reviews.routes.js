// /api/reviews (SDD Table 4.2: review, edit, reply, FR-7.1 to FR-7.5).
//   GET   /?providerId=|?shopId=   public list of visible reviews (FR-7.3)
//   GET   /mine?jobId=|?shopId=    the member's own review, or null
//   GET   /received                reviews of the logged-in provider or shop owner
//   POST  /                        write a review (customer of the job, or any member for a shop)
//   PATCH /:id                     edit the own review
//   POST  /:id/reply               reply once (reviewed provider or shop owner)
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/enums.js';
import {
  createReviewRules, updateReviewRules, replyRules, listReviewsRules, myReviewRules, receivedRules,
} from '../../validators/review.validators.js';
import * as reviews from './reviews.controller.js';

export function createReviewsRouter() {
  const router = Router();
  const member = [authenticate, authorize(ROLES.USER, ROLES.PROVIDER, ROLES.SHOP_OWNER)];
  router.get('/', validate(listReviewsRules), reviews.list);
  router.get('/mine', ...member, validate(myReviewRules), reviews.mine);
  router.get('/received', authenticate, authorize(ROLES.PROVIDER, ROLES.SHOP_OWNER), validate(receivedRules), reviews.received);
  router.post('/', ...member, validate(createReviewRules), reviews.create);
  router.patch('/:id', ...member, validate(updateReviewRules), reviews.update);
  router.post('/:id/reply', authenticate, authorize(ROLES.PROVIDER, ROLES.SHOP_OWNER), validate(replyRules), reviews.reply);
  return router;
}
