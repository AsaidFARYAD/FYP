// Products and services of the shop (FR-5.2): name, price, picture and availability.
// Changes to an approved shop are public at once (BR-9).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { fetchMyShop, addItem, updateItem, deleteItem } from '../../api/shops.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatPrice } from '../../utils/format.js';
import { IMAGE_ACCEPT, imageError } from '../../utils/images.js';
import { validateItem } from '../../utils/shops.js';
import TextField from '../../components/ui/TextField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Section from '../../components/ui/Section.jsx';

const emptyItem = { name: '', type: 'product', price: '', isAvailable: true };

function ItemForm({ shopId, item, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(item ? { ...item, price: item.price != null ? String(item.price) : '' } : emptyItem);
  const [picture, setPicture] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const found = validateItem(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    setError(null);
    const body = { name: form.name.trim(), type: form.type, price: form.price, isAvailable: form.isAvailable };
    try {
      onSaved(item ? await updateItem(shopId, item.id, body, picture) : await addItem(shopId, body, picture));
      if (!item) { setForm(emptyItem); setPicture(null); }
    } catch (err) {
      setError(t(describeError(err).key ?? 'catalogue.errors.save'));
    } finally {
      setBusy(false);
    }
  }

  function onPicture(e) {
    const [file] = e.target.files;
    if (!file) return;
    const problem = imageError(file);
    if (problem) { e.target.value = ''; return setError(t(problem)); }
    setPicture(file);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label={t('catalogue.name')} required value={form.name} onChange={set('name')} maxLength={80} error={errors.name && t(errors.name)} className="sm:col-span-2" />
        <SelectField label={t('catalogue.type')} value={form.type} onChange={set('type')}>
          <option value="product">{t('catalogue.product')}</option>
          <option value="service">{t('catalogue.service')}</option>
        </SelectField>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label={t('catalogue.price')} type="number" min="0" ltr value={form.price} onChange={set('price')} error={errors.price && t(errors.price)} hint={t('catalogue.priceHint')} />
        <label className="flex min-h-11 items-center gap-2 self-end text-[15px] text-ink">
          <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={form.isAvailable} onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))} />
          {t('catalogue.available')}
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          {t('catalogue.picture')}
          <input type="file" accept={IMAGE_ACCEPT} onChange={onPicture} className="text-sm font-normal" />
        </label>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{t(item ? 'catalogue.save' : 'catalogue.add')}</Button>
        {onCancel && <Button variant="ghost" onClick={onCancel}>{t('report.cancel')}</Button>}
      </div>
    </form>
  );
}

export default function CataloguePage() {
  const { t } = useTranslation();
  const { status, data: shop, setData } = useLoad(fetchMyShop, []);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <div className="mx-auto max-w-4xl px-5 py-10"><Alert tone="error">{t('auth.errors.network')}</Alert></div>;
  if (!shop) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-5 py-10">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('catalogue.title')}</h1>
        <Alert tone="info">{t('catalogue.noShop')}</Alert>
        <Button to="/shop" className="self-start">{t('nav.shopEditor')}</Button>
      </div>
    );
  }

  const items = shop.items;
  const saved = (item) => {
    const exists = items.some((i) => i.id === item.id);
    setData({ ...shop, items: exists ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item] });
    setEditing(null);
  };
  async function remove(item) {
    if (!window.confirm(t('catalogue.confirmRemove', { name: item.name }))) return;
    try {
      await deleteItem(shop.id, item.id);
      setData({ ...shop, items: items.filter((i) => i.id !== item.id) });
    } catch {
      setError(t('jobs.actionFailed'));
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('catalogue.title')}</h1>
      {shop.status !== 'approved' && <Alert tone="info">{t('catalogue.notPublicYet')}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <Section title={t('catalogue.addTitle')}>
        <ItemForm shopId={shop.id} onSaved={saved} />
      </Section>
      {items.length === 0 && <p className="rounded-lg border border-line bg-card p-6 text-stone">{t('catalogue.none')}</p>}
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
            {editing === item.id ? (
              <ItemForm shopId={shop.id} item={item} onSaved={saved} onCancel={() => setEditing(null)} />
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                {item.picture ? <img src={item.picture} alt="" className="size-16 rounded-md object-cover" /> : <span className="size-16 rounded-md bg-sunken" />}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-semibold text-ink">{item.name}</p>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-stone">
                    <span>{t(`catalogue.${item.type}`)}</span>
                    {item.price != null && <span className="ltr-nums">{formatPrice(item.price)}</span>}
                    {item.isAvailable ? <Badge tone="available">{t('catalogue.available')}</Badge> : <Badge tone="neutral">{t('catalogue.unavailable')}</Badge>}
                  </div>
                </div>
                <Button variant="secondary" onClick={() => setEditing(item.id)}>{t('catalogue.edit')}</Button>
                <Button variant="ghost" onClick={() => remove(item)}>{t('providerProfile.remove')}</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
