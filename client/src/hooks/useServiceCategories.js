// Loads the active service categories once per page visit and shares them between
// the search bar and the category grid (GET /api/categories?type=service, FR-9.4).
import { useCallback, useEffect, useState } from 'react';
import { fetchServiceCategories } from '../api/categories.js';

let cached = null; // the in-flight or finished request, shared by every caller

export function useServiceCategories() {
  const [state, setState] = useState({ status: 'loading', categories: [] });

  const load = useCallback((force = false) => {
    if (force || !cached) cached = fetchServiceCategories();
    setState({ status: 'loading', categories: [] });
    cached
      .then((categories) => setState({ status: 'ready', categories }))
      .catch(() => {
        cached = null; // let "Try again" start a fresh request
        setState({ status: 'error', categories: [] });
      });
  }, []);

  useEffect(() => load(), [load]);

  return { ...state, retry: () => load(true) };
}
