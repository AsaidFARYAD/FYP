// Local shops (FR-5.1, D-63): search by keyword and shop category, as a list and on
// the map. Clicking the map chooses a point; then only shops within the radius are
// shown, nearest first. Only approved shops appear (BR-9).
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchShopCategories } from '../../api/categories.js';
import { searchShops } from '../../api/shops.js';
import { useLoad } from '../../hooks/useLoad.js';
import { categoryName } from '../../utils/format.js';
import { ShopCard } from '../../components/shops/ShopParts.jsx';
import MapView from '../../components/map/MapView.jsx';
import TextField from '../../components/ui/TextField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

const RADIUS_KM = 10; // BR-8 default

export default function ShopsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const categories = useLoad(fetchShopCategories, []);
  const [form, setForm] = useState({ q: '', categoryId: '' });
  const [query, setQuery] = useState({ q: '', categoryId: '', point: null });
  const results = useLoad(
    () => searchShops({ q: query.q, categoryId: query.categoryId, ...(query.point && { ...query.point, radiusKm: RADIUS_KM }) }),
    [query.q, query.categoryId, query.point?.lat, query.point?.lng],
  );

  const submit = (e) => {
    e.preventDefault();
    setQuery((q) => ({ ...q, q: form.q.trim(), categoryId: form.categoryId }));
  };
  const shops = results.data?.shops ?? [];
  const markers = shops.filter((s) => s.location).map((s) => ({ id: s.id, ...s.location, label: s.name }));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 lg:px-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('shops.title')}</h1>
        <p className="text-base text-stone">{t('shops.subtitle')}</p>
      </div>
      <form onSubmit={submit} className="grid gap-4 rounded-lg border border-line bg-card p-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
        <TextField label={t('shops.keyword')} value={form.q} maxLength={100} placeholder={t('shops.keywordPlaceholder')} onChange={(e) => setForm((f) => ({ ...f, q: e.target.value }))} />
        <SelectField label={t('shopForm.category')} value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}>
          <option value="">{t('shops.allCategories')}</option>
          {(categories.data ?? []).map((c) => <option key={c._id} value={c._id}>{categoryName(c, i18n.language)}</option>)}
        </SelectField>
        <Button type="submit" icon="search">{t('shops.search')}</Button>
      </form>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="flex flex-col gap-3" aria-live="polite">
          {results.status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
          {results.status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
          {results.status === 'ready' && (
            <p className="text-sm text-stone">
              {query.point ? t('shops.foundNear', { count: results.data.total, km: RADIUS_KM }) : t('shops.found', { count: results.data.total })}
            </p>
          )}
          {results.status === 'ready' && shops.length === 0 && <p className="rounded-lg border border-line bg-card p-6 text-stone">{t('shops.none')}</p>}
          <ul className="flex flex-col gap-3">{shops.map((s) => <li key={s.id}><ShopCard shop={s} /></li>)}</ul>
        </section>
        <aside className="flex flex-col gap-2">
          <p className="text-sm text-stone">{t('shops.mapHint')}</p>
          <MapView markers={markers} point={query.point} circleKm={query.point ? RADIUS_KM : undefined}
            onPick={(point) => setQuery((q) => ({ ...q, point }))} onMarkerClick={(id) => navigate(`/shops/${id}`)}
            label={t('shops.mapLabel')} className="h-96" />
          {query.point && <Button variant="ghost" className="self-start" onClick={() => setQuery((q) => ({ ...q, point: null }))}>{t('shops.clearPoint')}</Button>}
        </aside>
      </div>
    </div>
  );
}
