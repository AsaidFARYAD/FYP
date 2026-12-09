import { api } from './client.js';

// GET /api/categories?type=service: active service categories, sorted by name (FR-9.4).
export async function fetchServiceCategories() {
  const { data } = await api.get('/categories', { params: { type: 'service' } });
  return data.categories;
}

// GET /api/categories?type=shop: active shop categories (D-60).
export async function fetchShopCategories() {
  const { data } = await api.get('/categories', { params: { type: 'shop' } });
  return data.categories;
}
