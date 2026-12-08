// Provider search (FR-2.1 to FR-2.5, UC-04). Results as cards or on a map.
// /map opens the same page in map view.
//
// Everything the visitor chooses is kept in the address (?q=...&category=...), so the
// back button and shared links work. The search point (D-30) is, in this order:
// a point chosen on this page, the member's saved home location, or none.
// Without a point, a typed area name is matched instead (D-34).
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { searchProviders } from '../../api/search.js';
import { useServiceCategories } from '../../hooks/useServiceCategories.js';
import { categoryName } from '../../utils/format.js';
import ProviderCard from '../../components/providers/ProviderCard.jsx';
import MapView from '../../components/map/MapView.jsx';
import LocationPicker from '../../components/map/LocationPicker.jsx';
import TextField from '../../components/ui/TextField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

// The filter fields kept in the address, with their empty values.
const FILTERS = { q: '', category: '', area: '', radius: '', minRating: '', verified: '', availability: '', maxPrice: '', sort: '' };

function readFilters(params) {
  return Object.fromEntries(Object.keys(FILTERS).map((key) => [key, params.get(key) ?? '']));
}

function LocationPanel({ point, source, area, radiusKm, onChoose, onClear }) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const describe = {
    chosen: t('search.page.aroundChosen', { km: radiusKm }),
    home: t('search.page.aroundHome', { km: radiusKm }),
    none: area ? t('search.page.inArea', { area }) : t('search.page.everywhere'),
  }[source];

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
      <p className="text-sm font-semibold text-ink">{t('search.page.location')}</p>
      <p className="text-sm text-stone">{describe}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" icon="pin" onClick={() => setPicking((p) => !p)}>
          {picking ? t('search.page.donePicking') : t('search.page.choosePoint')}
        </Button>
        {source === 'chosen' && <Button variant="ghost" onClick={onClear}>{t('search.page.clearPoint')}</Button>}
      </div>
      {picking && <LocationPicker value={point} onChange={onChoose} radiusKm={radiusKm} className="h-64" />}
    </div>
  );
}

function FiltersForm({ initial, categories, hasPoint, onApply }) {
  const { t, i18n } = useTranslation();
  const [f, setF] = useState(initial);
  useEffect(() => setF(initial), [initial]); // when the address changes (back button)
  const set = (field) => (e) => setF((v) => ({ ...v, [field]: e.target.type === 'checkbox' ? (e.target.checked ? 'true' : '') : e.target.value }));

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onApply(f); }}
      className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4"
      aria-label={t('search.page.filters')}
    >
      <TextField label={t('search.keyword')} value={f.q} onChange={set('q')} placeholder={t('search.keywordPlaceholder')} />
      <SelectField label={t('search.category')} value={f.category} onChange={set('category')}>
        <option value="">{t('search.anyCategory')}</option>
        {categories.map((c) => <option key={c._id} value={c._id}>{categoryName(c, i18n.language)}</option>)}
      </SelectField>
      {!hasPoint && <TextField label={t('search.area')} value={f.area} onChange={set('area')} placeholder={t('search.areaPlaceholder')} />}
      {hasPoint && (
        <SelectField label={t('search.page.radius')} value={f.radius} onChange={set('radius')}>
          <option value="">{t('search.page.radiusDefault')}</option>
          {[2, 5, 15, 25].map((km) => <option key={km} value={km}>{km} km</option>)}
        </SelectField>
      )}
      <SelectField label={t('search.page.minRating')} value={f.minRating} onChange={set('minRating')}>
        <option value="">{t('search.page.any')}</option>
        {['3', '4', '4.5'].map((r) => <option key={r} value={r}>{t('search.page.ratingAtLeast', { rating: r })}</option>)}
      </SelectField>
      <SelectField label={t('search.page.availability')} value={f.availability} onChange={set('availability')}>
        <option value="">{t('search.page.any')}</option>
        <option value="available">{t('providers.available')}</option>
        <option value="busy">{t('providers.busy')}</option>
      </SelectField>
      <TextField label={t('search.page.maxPrice')} type="number" min="0" ltr value={f.maxPrice} onChange={set('maxPrice')} />
      <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px] text-ink">
        <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={f.verified === 'true'} onChange={set('verified')} />
        {t('search.page.verifiedOnly')}
      </label>
      <SelectField label={t('search.page.sort')} value={f.sort} onChange={set('sort')}>
        <option value="">{t('search.page.sortBest')}</option>
        <option value="rating">{t('search.page.sortRating')}</option>
        {hasPoint && <option value="distance">{t('search.page.sortDistance')}</option>}
      </SelectField>
      <Button type="submit" icon="search">{t('search.submit')}</Button>
    </form>
  );
}

export default function SearchPage({ initialView = 'list' }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { categories } = useServiceCategories();
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState({ status: 'loading', data: null });
  const [showFilters, setShowFilters] = useState(false);

  const filters = useMemo(() => readFilters(params), [params]);
  const view = params.get('view') ?? initialView;
  const page = Number(params.get('page')) || 1;

  // The search point: chosen here, else the saved home location, else none.
  const chosen = params.get('lat') && params.get('lng') ? { lat: Number(params.get('lat')), lng: Number(params.get('lng')) } : null;
  const point = chosen ?? user?.location ?? null;
  const source = chosen ? 'chosen' : point ? 'home' : 'none';
  const pointKey = point ? `${point.lat},${point.lng}` : '';

  useEffect(() => {
    setResult((r) => ({ status: 'loading', data: r.data }));
    searchProviders({
      q: filters.q,
      categoryId: filters.category,
      area: point ? '' : filters.area,
      lat: point?.lat,
      lng: point?.lng,
      radiusKm: point ? filters.radius : '',
      minRating: filters.minRating,
      verified: filters.verified === 'true',
      availability: filters.availability,
      maxPrice: filters.maxPrice,
      sort: !point && filters.sort === 'distance' ? '' : filters.sort,
      page,
    })
      .then((data) => setResult({ status: 'ready', data }))
      .catch(() => setResult({ status: 'error', data: null }));
    // pointKey stands for `point`, which is a new object on every render.
  }, [filters, pointKey, page]);

  // Writes new values into the address; a new search starts at page 1.
  function update(changes) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || value == null) next.delete(key);
      else next.set(key, value);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  }

  const data = result.data;
  const radiusKm = Number(filters.radius) || data?.radiusKm || 10;
  const markers = useMemo(
    () => (data?.providers ?? []).filter((p) => p.serviceLocation).map((p) => ({ id: p.id, label: p.name, ...p.serviceLocation })),
    [data]
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-8 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('search.page.title')}</h1>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="flex flex-col gap-4">
          <LocationPanel
            point={point}
            source={source}
            area={filters.area}
            radiusKm={radiusKm}
            onChoose={(p) => update({ lat: p.lat.toFixed(5), lng: p.lng.toFixed(5), area: '' })}
            onClear={() => update({ lat: '', lng: '' })}
          />
          {/* On phones the filters are folded away, so the results are not pushed far down. */}
          <Button variant="secondary" icon="grid" className="lg:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
            {showFilters ? t('search.page.hideFilters') : t('search.page.showFilters')}
          </Button>
          <div className={showFilters ? 'block' : 'hidden lg:block'}>
            <FiltersForm initial={filters} categories={categories} hasPoint={Boolean(point)} onApply={(f) => { setShowFilters(false); update(f); }} />
          </div>
        </aside>

        <section className="flex min-w-0 flex-col gap-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-base text-stone">
              {result.status === 'loading' ? t('search.page.searching') : data ? t('search.page.found', { count: data.total }) : ''}
            </p>
            <div className="inline-flex rounded-md bg-sunken p-1" role="group" aria-label={t('search.page.view')}>
              {['list', 'map'].map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => update({ view: v, page })}
                  className={`min-h-10 rounded-sm px-4 text-sm font-semibold ${view === v ? 'bg-card text-forest shadow' : 'text-stone'}`}>
                  {t(`search.page.${v}View`)}
                </button>
              ))}
            </div>
          </div>

          {result.status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
          {data && data.total === 0 && (
            <div className="rounded-lg border border-line bg-card p-6 text-center">
              <p className="text-lg font-semibold text-ink">{t('search.page.noneTitle')}</p>
              <p className="mt-1 text-sm text-stone">{t(point ? 'search.page.noneTextPoint' : 'search.page.noneText')}</p>
            </div>
          )}

          {data && view === 'map' && (
            <MapView
              markers={markers}
              point={point}
              circleKm={point ? radiusKm : undefined}
              onMarkerClick={(id) => navigate(`/providers/${id}`)}
              label={t('search.page.mapLabel')}
              className="h-[560px]"
            />
          )}
          {data && view === 'list' && (
            <div className="flex flex-col gap-4">
              {data.providers.map((p) => <ProviderCard key={p.id} provider={p} />)}
            </div>
          )}

          {data && pages > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label={t('search.page.pages')}>
              <Button variant="secondary" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>{t('search.page.previous')}</Button>
              <span className="ltr-nums text-sm text-stone">{page} / {pages}</span>
              <Button variant="secondary" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>{t('search.page.next')}</Button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
