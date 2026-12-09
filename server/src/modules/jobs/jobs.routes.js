// /api/jobs and /api/offers (SDD Table 4.2; FR-3.1 to FR-3.8, FR-4.1 to FR-4.3).
//   POST  /api/jobs                       user: post a job, up to 3 photos (FR-3.1);
//                                         answers with recommended providers (FR-6.3)
//   POST  /api/jobs/predict               user: suggested services for a text (FR-6.1)
//   GET   /api/jobs/:id/recommendations   owner: ranked providers while Open (FR-6.3, FR-6.4)
//   GET   /api/jobs                       user: own jobs (FR-3.8); provider: direct
//                                         requests, sent offers, hired jobs (FR-4.2)
//   GET   /api/jobs/matching              provider: open jobs that match (FR-4.1)
//   GET   /api/jobs/:id                   one job, as much as the viewer may see (FR-3.5)
//   POST  /api/jobs/:id/offers            provider: send or edit an offer (FR-3.2)
//   GET   /api/jobs/:id/offers            owner: all offers; provider: own (FR-3.3)
//   POST  /api/jobs/:id/direct-request    user: ask one provider (FR-3.4)
//   PATCH /api/jobs/:id/direct-request    provider: accept/decline; user: make public
//   PATCH /api/jobs/:id/status            parties: start, complete, confirm, cancel
//   PATCH /api/offers/:id/accept          owner: hire by accepting an offer (FR-3.4)
// Ownership ("is this your job?") is checked in the services with src/policies/jobPolicy.js.
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize, requireVerifiedEmail } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { imageUpload } from '../../middleware/upload.js';
import { ROLES } from '../../constants/enums.js';
import {
  createJobRules, predictRules, jobIdRules, offerRules, directRequestRules, answerDirectRequestRules, statusRules,
} from '../../validators/job.validators.js';
import * as jobs from './jobs.controller.js';

const MAX_JOB_PHOTOS = 3; // FR-3.1
const member = authorize(ROLES.USER, ROLES.PROVIDER);

export function createJobsRouter() {
  const router = Router();
  router.post('/', authenticate, authorize(ROLES.USER), requireVerifiedEmail,
    imageUpload([{ name: 'photos', maxCount: MAX_JOB_PHOTOS }], { textFields: 20 }),
    validate(createJobRules), jobs.create);
  router.post('/predict', authenticate, authorize(ROLES.USER), validate(predictRules), jobs.predict);
  router.get('/', authenticate, member, jobs.listMine);
  router.get('/matching', authenticate, authorize(ROLES.PROVIDER), jobs.matching);
  router.get('/:id', authenticate, member, validate(jobIdRules), jobs.getOne);
  router.get('/:id/recommendations', authenticate, authorize(ROLES.USER), validate(jobIdRules), jobs.recommendations);
  router.post('/:id/offers', authenticate, authorize(ROLES.PROVIDER), requireVerifiedEmail,
    validate(offerRules), jobs.sendOffer);
  router.get('/:id/offers', authenticate, member, validate(jobIdRules), jobs.listOffers);
  router.post('/:id/direct-request', authenticate, authorize(ROLES.USER),
    validate(directRequestRules), jobs.sendDirectRequest);
  router.patch('/:id/direct-request', authenticate, member, validate(answerDirectRequestRules), jobs.answerDirectRequest);
  router.patch('/:id/status', authenticate, member, validate(statusRules), jobs.changeStatus);
  return router;
}

export function createOffersRouter() {
  const router = Router();
  router.patch('/:id/accept', authenticate, authorize(ROLES.USER), validate(jobIdRules), jobs.acceptOffer);
  return router;
}
