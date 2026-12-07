import { api } from './client.js';

// GET /api/categories?type=service: active service categories, sorted by name (FR-9.4).
export async function fetchServiceCategories() {
  const { data } = await api.get('/categories', { params: { type: 'service' } });
  return data.categories;
}
