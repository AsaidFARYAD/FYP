// GET /api/search/providers (FR-2.1 to FR-2.4). Empty values are left out.
import { api } from './client.js';

export function searchProviders(params) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null && v !== false));
  return api.get('/search/providers', { params: clean }).then((r) => r.data);
}
