// Calls to /api/shops and /api/search/shops (FR-5.1 to FR-5.5, D-63, D-66).
import { api } from './client.js';

// ---- The owner's own shop ----
export const fetchMyShop = () => api.get('/shops/mine').then((r) => r.data.shop); // null before creating
export const createShop = (shop) => api.post('/shops', shop).then((r) => r.data.shop);
export const updateShop = (shop) => api.put('/shops/mine', shop).then((r) => r.data.shop);

function formWith(field, files) {
  const form = new FormData();
  for (const file of files) form.append(field, file);
  return form;
}
export const uploadLogo = (file) => api.post('/shops/mine/logo', formWith('logo', [file])).then((r) => r.data.shop);
export const uploadShopPhotos = (files) => api.post('/shops/mine/photos', formWith('photos', files)).then((r) => r.data.shop);
// url is like /uploads/shops/<fileName>
export const deleteShopPhoto = (url) => api.delete(`/shops/mine/photos/${url.split('/').pop()}`).then((r) => r.data.shop);

export const addPromotion = (promotion) => api.post('/shops/mine/promotions', promotion).then((r) => r.data.shop);
export const deletePromotion = (id) => api.delete(`/shops/mine/promotions/${id}`).then((r) => r.data.shop);

// ---- Catalogue items (FR-5.2). Sent as form data so a picture can be included. ----
function itemForm(item, picture) {
  const form = new FormData();
  for (const [key, value] of Object.entries(item)) if (value !== undefined && value !== '') form.append(key, String(value));
  if (picture) form.append('picture', picture);
  return form;
}
export const addItem = (shopId, item, picture) =>
  api.post(`/shops/${shopId}/items`, itemForm(item, picture)).then((r) => r.data.item);
export const updateItem = (shopId, itemId, item, picture) =>
  api.patch(`/shops/${shopId}/items/${itemId}`, itemForm(item, picture)).then((r) => r.data.item);
export const deleteItem = (shopId, itemId) => api.delete(`/shops/${shopId}/items/${itemId}`);

// ---- Public ----
export const fetchShop = (id) => api.get(`/shops/${id}`).then((r) => r.data.shop);

export function searchShops(params) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  return api.get('/search/shops', { params: clean }).then((r) => r.data);
}
