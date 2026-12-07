// Service categories from GET /api/categories (FR-9.4). The first categories with a
// photo get large photo tiles; the rest are listed as chips, so all 15 are reachable.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchServiceCategories } from '../../api/categories.js';
import { categoryName } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import ac from '../../assets/photos/ac.jpg';
import electrician from '../../assets/photos/electrician2.jpg';
import plumber from '../../assets/photos/plumber.jpg';
import tailor from '../../assets/photos/tailor.jpg';
import mechanic from '../../assets/photos/mechanic.jpg';
import painter from '../../assets/photos/painter.jpg';
import carpenter from '../../assets/photos/carpenter.jpg';

// Photos are matched by the seeded English category name (server seed serviceCategories.js).
const PHOTOS = {
  'AC & Refrigeration Repair': ac,
  Electrician: electrician,
  Plumber: plumber,
  Tailor: tailor,
  'Motor Mechanic': mechanic,
  Painter: painter,
  Carpenter: carpenter,
};
const TILE_COUNT = 6;

const searchLink = (c) => `/search?${new URLSearchParams({ category: c._id })}`;

export default function CategoryGrid() {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState({ status: 'loading', categories: [] });

  const load = useCallback(() => {
    setState({ status: 'loading', categories: [] });
    fetchServiceCategories()
      .then((categories) => setState({ status: 'ready', categories }))
      .catch(() => setState({ status: 'error', categories: [] }));
  }, []);

  useEffect(load, [load]);

  if (state.status === 'loading') {
    return (
      <div aria-busy="true" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <span className="sr-only">{t('categories.loading')}</span>
        {Array.from({ length: TILE_COUNT }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-sunken" />)}
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-card p-5">
        <p className="text-base text-ink">{t('categories.error')}</p>
        <Button variant="secondary" onClick={load}>{t('categories.retry')}</Button>
      </div>
    );
  }

  const withPhoto = state.categories.filter((c) => PHOTOS[c.name]).slice(0, TILE_COUNT);
  const rest = state.categories.filter((c) => !withPhoto.includes(c));

  return (
    <div className="flex flex-col gap-5">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {withPhoto.map((c) => (
          <li key={c._id}>
            <Link to={searchLink(c)} className="group relative block aspect-[4/5] overflow-hidden rounded-lg">
              <img src={PHOTOS[c.name]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-[#06170f]/85 via-[#06170f]/10 to-transparent" aria-hidden="true" />
              <span className="absolute inset-x-4 bottom-4 text-base font-semibold leading-snug text-white lg:text-[17px]">{categoryName(c, i18n.language)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {rest.map((c) => (
            <li key={c._id}>
              <Link to={searchLink(c)} className="inline-flex min-h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:border-forest hover:text-forest">
                {categoryName(c, i18n.language)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
