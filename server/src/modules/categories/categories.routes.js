// Public: GET /api/categories (SDD Table 4.2).
// Admin:  /api/admin/categories (SDD Table 4.2, FR-9.4): list, add, edit, deactivate, merge (D-68).
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/enums.js';
import {
  listCategoriesRules, createCategoryRules, updateCategoryRules,
} from '../../validators/category.validators.js';
import { mergeCategoryRules } from '../../validators/admin.validators.js';
import * as categories from './categories.controller.js';

export function createCategoriesRouter() {
  const router = Router();
  router.get('/', validate(listCategoriesRules), categories.listPublic);
  return router;
}

export function createAdminCategoriesRouter() {
  const router = Router();
  router.use(authenticate, authorize(ROLES.ADMIN));
  router.get('/', validate(listCategoriesRules), categories.listForAdmin);
  router.post('/', validate(createCategoryRules), categories.create);
  router.patch('/:id', validate(updateCategoryRules), categories.update);
  router.post('/:id/merge', validate(mergeCategoryRules), categories.merge);
  return router;
}
