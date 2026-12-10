// Service categories from GET /api/categories (FR-9.4), shown as a sliding row of photo
// tiles (D-81). Swipe on phones; arrow buttons on larger screens. Every seeded service
// has a photo; a category the admin adds later without one is listed as a chip below,
// so all categories stay reachable.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { categoryName } from '../../utils/format.js';
import { buildSearchQuery } from '../../utils/searchQuery.js';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import ac from '../../assets/photos/tiles/ac.jpg';
import electrician from '../../assets/photos/tiles/electrician2.jpg';
import plumber from '../../assets/photos/tiles/plumber.jpg';
import tailor from '../../assets/photos/tiles/tailor.jpg';
import mechanic from '../../assets/photos/tiles/mechanic.jpg';
import painter from '../../assets/photos/tiles/painter.jpg';
import carpenter from '../../assets/photos/tiles/carpenter.jpg';
import mason from '../../assets/photos/tiles/mason.jpg';
import tutor from '../../assets/photos/tiles/tutor.jpg';
import mobile from '../../assets/photos/tiles/mobile.jpg';
import cleaner from '../../assets/photos/tiles/cleaner.jpg';
import driver from '../../assets/photos/tiles/driver.jpg';
import beautician from '../../assets/photos/tiles/beautician.jpg';
import welder from '../../assets/photos/tiles/welder.jpg';
import catering from '../../assets/photos/tiles/catering.jpg';

// Photos are matched by the seeded English category name (server seed serviceCategories.js).
const PHOTOS = {
  'AC & Refrigeration Repair': ac,
  Electrician: electrician,
  Plumber: plumber,
  Tailor: tailor,
  'Motor Mechanic': mechanic,
  Painter: painter,
  Carpenter: carpenter,
  Mason: mason,
  'Home Tutor': tutor,
  'Mobile & Computer Repair': mobile,
  Cleaner: cleaner,
  Driver: driver,
  Beautician: beautician,
  Welder: welder,
  Catering: catering,
};

// About 2.4 tiles on a phone (the cut-off tile shows the row can be swiped),
// 3.4 on a tablet and 6 on a wide screen. 16px is the gap between tiles.
const TILE = 'w-[42%] shrink-0 snap-start sm:w-[29%] lg:w-[calc((100%-80px)/6)]';

const searchLink = (c) => `/search${buildSearchQuery({ category: c._id })}`;

// `state` comes from useServiceCategories() in the home page.
export default function CategoryGrid({ state }) {
  const { t, i18n } = useTranslation();
  const rowRef = useRef(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  // Which ends of the row are reached, to hide the arrow that has nowhere to go.
  // In the Urdu layout scrollLeft counts down from 0, so its size is used.
  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const moved = Math.abs(row.scrollLeft);
    setEnds({ start: moved <= 2, end: moved + row.clientWidth >= row.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, state.status]);

  // Move one screenful of tiles. Instead of scrolling by a distance (which Chrome handles
  // unevenly with snapping in the right-to-left Urdu layout), the target tile is scrolled
  // to the start edge; "start" means the right edge in Urdu, so both directions work.
  function slide(step) {
    const row = rowRef.current;
    const tiles = [...row.children];
    const rtl = getComputedStyle(row).direction === 'rtl';
    const box = row.getBoundingClientRect();
    const fromStart = (el) => { const r = el.getBoundingClientRect(); return rtl ? box.right - r.right : r.left - box.left; };
    const first = Math.max(0, tiles.findIndex((el) => fromStart(el) >= -2));
    const perScreen = Math.max(1, Math.floor(row.clientWidth / tiles[0].getBoundingClientRect().width));
    const target = Math.min(tiles.length - 1, Math.max(0, first + step * perScreen));
    tiles[target].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  }

  if (state.status === 'loading') {
    return (
      <div aria-busy="true" className="flex gap-4 overflow-hidden">
        <span className="sr-only">{t('categories.loading')}</span>
        {Array.from({ length: 6 }, (_, i) => <div key={i} className={`${TILE} aspect-[4/5] animate-pulse rounded-lg bg-sunken`} />)}
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-card p-5">
        <p className="text-base text-ink">{t('categories.error')}</p>
        <Button variant="secondary" onClick={state.retry}>{t('categories.retry')}</Button>
      </div>
    );
  }

  const withPhoto = state.categories.filter((c) => PHOTOS[c.name]);
  const rest = state.categories.filter((c) => !PHOTOS[c.name]);
  const arrow = 'absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-card text-ink shadow-lg ring-1 ring-line hover:text-forest sm:grid';

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <ul ref={rowRef} onScroll={measure} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto">
          {withPhoto.map((c) => (
            <li key={c._id} className={TILE}>
              <Link to={searchLink(c)} className="group relative block aspect-[4/5] overflow-hidden rounded-lg">
                <img src={PHOTOS[c.name]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-[#06170f]/85 via-[#06170f]/10 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-4 bottom-4 text-base font-semibold leading-snug text-white lg:text-[17px]">{categoryName(c, i18n.language)}</span>
              </Link>
            </li>
          ))}
        </ul>
        {!ends.start && (
          <button type="button" onClick={() => slide(-1)} aria-label={t('categories.previous')} className={`${arrow} -start-3`}>
            <Icon name="chevronRight" size={22} className="rotate-180 rtl:rotate-0" />
          </button>
        )}
        {!ends.end && (
          <button type="button" onClick={() => slide(1)} aria-label={t('categories.next')} className={`${arrow} -end-3`}>
            <Icon name="chevronRight" size={22} className="rtl:rotate-180" />
          </button>
        )}
      </div>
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
