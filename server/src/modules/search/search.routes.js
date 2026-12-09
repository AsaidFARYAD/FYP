// /api/search (SDD Table 4.2, FR-2.1 to FR-2.4). Public: visitors can search.
// /api/search/shops comes with shops in Increment 5.
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { searchProvidersRules, searchShopsRules } from '../../validators/search.validators.js';
import * as search from './search.controller.js';

export function createSearchRouter() {
  const router = Router();
  router.get('/providers', validate(searchProvidersRules), search.providers);
  router.get('/shops', validate(searchShopsRules), search.shops);
  return router;
}
