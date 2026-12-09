// /api/shops (SDD Table 4.2: shop page, catalogue, promotions, FR-5.1 to FR-5.3).
//   GET    /mine                          the owner's shop with status and note (null before creating)
//   POST   /                              create the shop; it waits for approval (BR-9)
//   PUT    /mine                          edit the shop page
//   POST   /mine/logo                     logo image
//   POST   /mine/photos                   add photos, at most 6 (D-66)
//   DELETE /mine/photos/:fileName         remove a photo
//   POST   /mine/promotions               add an offer with an end date (FR-5.3)
//   DELETE /mine/promotions/:promotionId  remove an offer
//   GET    /:id                           public shop page (Approved shops only)
//   GET    /:id/items                     public catalogue
//   POST   /:id/items                     add a product or service (owner, optional picture)
//   PATCH  /:id/items/:itemId             edit an item (owner)
//   DELETE /:id/items/:itemId             remove an item (owner)
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { imageUpload } from '../../middleware/upload.js';
import { ROLES } from '../../constants/enums.js';
import { MAX_SHOP_PHOTOS } from '../../constants/uploads.js';
import {
  saveShopRules, shopIdRules, shopPhotoRules, promotionRules, promotionIdRules,
  createItemRules, updateItemRules, itemIdRules,
} from '../../validators/shop.validators.js';
import * as shops from './shops.controller.js';

export function createShopsRouter() {
  const router = Router();
  const owner = [authenticate, authorize(ROLES.SHOP_OWNER)];
  const itemForm = imageUpload([{ name: 'picture', maxCount: 1 }], { textFields: 4 });

  router.get('/mine', ...owner, shops.getMine);
  router.post('/', ...owner, validate(saveShopRules), shops.create);
  router.put('/mine', ...owner, validate(saveShopRules), shops.updateMine);
  router.post('/mine/logo', ...owner, imageUpload([{ name: 'logo', maxCount: 1 }]), shops.uploadLogo);
  router.post('/mine/photos', ...owner, imageUpload([{ name: 'photos', maxCount: MAX_SHOP_PHOTOS }]), shops.uploadPhotos);
  router.delete('/mine/photos/:fileName', ...owner, validate(shopPhotoRules), shops.deletePhoto);
  router.post('/mine/promotions', ...owner, validate(promotionRules), shops.addPromotion);
  router.delete('/mine/promotions/:promotionId', ...owner, validate(promotionIdRules), shops.deletePromotion);

  router.get('/:id', validate(shopIdRules), shops.getPublic);
  router.get('/:id/items', validate(shopIdRules), shops.listItems);
  router.post('/:id/items', ...owner, itemForm, validate([...shopIdRules, ...createItemRules]), shops.addItem);
  router.patch('/:id/items/:itemId', ...owner, itemForm, validate([...shopIdRules, ...updateItemRules]), shops.updateItem);
  router.delete('/:id/items/:itemId', ...owner, validate([...shopIdRules, ...itemIdRules]), shops.deleteItem);
  return router;
}
