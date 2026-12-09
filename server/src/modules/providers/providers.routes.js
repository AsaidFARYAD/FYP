// /api/providers (SDD Table 4.2, FR-1.7, FR-2.5).
//   GET /me   the provider's own profile (null before the first save)
//   PUT /me   create or update the own profile
//   POST   /me/photo                   profile photo (FR-1.7)
//   POST   /me/work-photos             add work photos, at most 6 (FR-1.7)
//   DELETE /me/work-photos/:fileName   remove a work photo
//   POST   /me/verification            CNIC front and back, private storage (FR-1.8, SEC-5)
//   PATCH  /me/availability            Available, Busy or Off (FR-4.4)
//   GET    /me/summary                 this month's jobs, rating and reliability (FR-4.5)
//   GET /:id  public profile opened from search results
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/enums.js';
import { imageUpload } from '../../middleware/upload.js';
import { MAX_WORK_PHOTOS } from '../../constants/uploads.js';
import { saveProfileRules, providerIdRules, workPhotoRules, availabilityRules } from '../../validators/provider.validators.js';
import * as providers from './providers.controller.js';

export function createProvidersRouter() {
  const router = Router();
  router.get('/me', authenticate, authorize(ROLES.PROVIDER), providers.getMine);
  router.put('/me', authenticate, authorize(ROLES.PROVIDER), validate(saveProfileRules), providers.saveMine);
  router.post('/me/photo', authenticate, authorize(ROLES.PROVIDER),
    imageUpload([{ name: 'photo', maxCount: 1 }]), providers.uploadPhoto);
  router.post('/me/work-photos', authenticate, authorize(ROLES.PROVIDER),
    imageUpload([{ name: 'photos', maxCount: MAX_WORK_PHOTOS }]), providers.uploadWorkPhotos);
  router.delete('/me/work-photos/:fileName', authenticate, authorize(ROLES.PROVIDER),
    validate(workPhotoRules), providers.deleteWorkPhoto);
  router.post('/me/verification', authenticate, authorize(ROLES.PROVIDER),
    imageUpload([{ name: 'cnicFront', maxCount: 1 }, { name: 'cnicBack', maxCount: 1 }]), providers.requestVerification);
  router.patch('/me/availability', authenticate, authorize(ROLES.PROVIDER), validate(availabilityRules),
    providers.setAvailability);
  router.get('/me/summary', authenticate, authorize(ROLES.PROVIDER), providers.summary);
  router.get('/:id', validate(providerIdRules), providers.getPublic);
  return router;
}
