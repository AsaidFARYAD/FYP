// Real backend endpoint (Increment 1): GET /api/categories
import { api } from './client.js';

export async function fetchCategories({ type } = {}) {
  const { data } = await api.get('/categories', { params: type ? { type } : undefined });
  return data.categories;
}
