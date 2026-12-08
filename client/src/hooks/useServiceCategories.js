// Loads the active service categories (GET /api/categories?type=service, FR-9.4).
// Used once by the home page, which passes the result to the search bar and the
// category grid.
//
//   const { status, categories, retry } = useServiceCategories();
//   status is 'loading', 'ready' or 'error'.
import { useEffect, useState } from 'react';
import { fetchServiceCategories } from '../api/categories.js';

export function useServiceCategories() {
  const [status, setStatus] = useState('loading');
  const [categories, setCategories] = useState([]);

  function load() {
    setStatus('loading');
    fetchServiceCategories()
      .then((list) => {
        setCategories(list);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }

  useEffect(load, []); // load once when the page opens

  return { status, categories, retry: load };
}
