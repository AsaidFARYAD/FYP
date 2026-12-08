// Builds the /search query string from the FR-2.1 fields: keyword (q), category and area.
// Empty fields are left out, so a search with nothing filled in opens plain /search.
export function buildSearchQuery({ keyword = '', category = '', area = '' } = {}) {
  const params = new URLSearchParams();
  if (keyword.trim()) params.set('q', keyword.trim());
  if (category) params.set('category', category);
  if (area.trim()) params.set('area', area.trim());
  const query = params.toString();
  return query ? `?${query}` : '';
}
