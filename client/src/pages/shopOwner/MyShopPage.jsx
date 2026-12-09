// The shop owner's shop page editor (FR-5.1, UC-11, BR-9, Figure 4.6).
// A new shop waits for the administrator's approval; a rejected shop shows the note
// and goes back to the queue when it is saved again; edits to an approved shop are
// public at once. The logo and photos can be added after the first save.
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { fetchShopCategories } from '../../api/categories.js';
import { fetchMyShop, createShop, updateShop, uploadLogo, uploadShopPhotos, deleteShopPhoto } from '../../api/shops.js';
import { useLoad } from '../../hooks/useLoad.js';
import { categoryName } from '../../utils/format.js';
import { IMAGE_ACCEPT, imageError, uploadErrorKey } from '../../utils/images.js';
import { MAX_SHOP_PHOTOS, shopToForm, formToShop, validateShop } from '../../utils/shops.js';
import { ShopLogo } from '../../components/shops/ShopParts.jsx';
import TextField from '../../components/ui/TextField.jsx';
import TextAreaField from '../../components/ui/TextAreaField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Section from '../../components/ui/Section.jsx';
import LocationPicker from '../../components/map/LocationPicker.jsx';

const STATUS_TONE = { approved: 'verified', pending: 'busy', rejected: 'neutral', suspended: 'neutral' };

function TimingsField({ rows, onChange, error }) {
  const { t } = useTranslation();
  const setRow = (i, change) => onChange(rows.map((r, j) => (j === i ? { ...r, ...change } : r)));
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold text-ink">{t('shopForm.timings')}</legend>
      <p className="text-sm text-stone">{t('shopForm.timingsHint')}</p>
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <li key={r.day} className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 w-36 items-center gap-2 text-[15px] text-ink">
              <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={r.isOpen} onChange={(e) => setRow(i, { isOpen: e.target.checked })} />
              {t(`shopForm.days.${r.day}`)}
            </label>
            {r.isOpen ? (
              <>
                <input type="time" aria-label={t('shopForm.opens', { day: t(`shopForm.days.${r.day}`) })} value={r.open} onChange={(e) => setRow(i, { open: e.target.value })} className="ltr-nums min-h-11 rounded-md border border-line-strong px-2" />
                <span className="text-stone">–</span>
                <input type="time" aria-label={t('shopForm.closes', { day: t(`shopForm.days.${r.day}`) })} value={r.close} onChange={(e) => setRow(i, { close: e.target.value })} className="ltr-nums min-h-11 rounded-md border border-line-strong px-2" />
              </>
            ) : <span className="text-sm text-stone">{t('shopForm.closed')}</span>}
          </li>
        ))}
      </ul>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </fieldset>
  );
}

function ShopForm({ shop, onSaved }) {
  const { t, i18n } = useTranslation();
  const categories = useLoad(fetchShopCategories, []);
  const [form, setForm] = useState(() => shopToForm(shop));
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const found = validateShop(form);
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const saved = shop ? await updateShop(formToShop(form)) : await createShop(formToShop(form));
      onSaved(saved);
      setResult({ tone: 'success', text: t(saved.status === 'approved' ? 'shopForm.savedPublic' : 'shopForm.savedPending') });
    } catch (err) {
      const { key, fields } = describeError(err);
      setErrors(Object.fromEntries(Object.keys(fields).map((f) => [f.split('[')[0], 'shopForm.errors.server'])));
      setResult({ tone: 'error', text: t(key ?? 'shopForm.errors.save') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title={t('shopForm.detailsTitle')} text={t('shopForm.detailsText')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {result && <Alert tone={result.tone}>{result.text}</Alert>}
        <TextField label={t('shopForm.name')} required value={form.name} onChange={set('name')} maxLength={80} error={errors.name && t(errors.name)} />
        <SelectField label={t('shopForm.category')} value={form.categoryId} onChange={set('categoryId')} error={errors.categoryId && t(errors.categoryId)}>
          <option value="">{t('shopForm.chooseCategory')}</option>
          {(categories.data ?? []).map((c) => <option key={c._id} value={c._id}>{categoryName(c, i18n.language)}</option>)}
        </SelectField>
        <TextAreaField label={t('shopForm.description')} value={form.description} onChange={set('description')} maxLength={500} error={errors.description && t(errors.description)} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t('shopForm.phone')} type="tel" ltr value={form.phone} onChange={set('phone')} placeholder="03XXXXXXXXX" error={errors.phone && t(errors.phone)} />
          <TextField label={t('shopForm.whatsapp')} type="tel" ltr value={form.whatsapp} onChange={set('whatsapp')} placeholder="03XXXXXXXXX" error={errors.whatsapp && t(errors.whatsapp)} />
        </div>
        <TimingsField rows={form.timings} onChange={(timings) => setForm((f) => ({ ...f, timings }))} error={errors.timings} />
        <TextField label={t('shopForm.address')} value={form.address} onChange={set('address')} maxLength={200} error={errors.address && t(errors.address)} />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink">{t('shopForm.location')}</p>
          <p className="text-sm text-stone">{t('shopForm.locationHint')}</p>
          <LocationPicker value={form.location} onChange={(point) => setForm((f) => ({ ...f, location: point }))} />
        </div>
        <Button type="submit" size="lg" disabled={busy} className="self-start">
          {busy ? t('auth.working') : t(shop ? 'shopForm.save' : 'shopForm.create')}
        </Button>
      </form>
    </Section>
  );
}

function ShopImages({ shop, onSaved }) {
  const { t } = useTranslation();
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setMessage(null);
    try {
      onSaved(await action());
    } catch (err) {
      setMessage(t(uploadErrorKey(err)));
    } finally {
      setBusy(false);
    }
  }
  function pick(e, many) {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const problem = files.map(imageError).find(Boolean);
    if (problem) return setMessage(t(problem));
    if (!many) return run(() => uploadLogo(files[0]));
    if (shop.photos.length + files.length > MAX_SHOP_PHOTOS) return setMessage(t('images.tooMany', { max: MAX_SHOP_PHOTOS }));
    return run(() => uploadShopPhotos(files));
  }
  const fileButton = `inline-flex min-h-10 cursor-pointer items-center self-start rounded-md px-4 text-sm font-semibold text-forest ring-[1.5px] ring-inset ring-forest hover:bg-forest-tint ${busy ? 'pointer-events-none opacity-50' : ''}`;

  return (
    <Section title={t('shopForm.imagesTitle')} text={t('images.rules')}>
      {message && <Alert tone="error">{message}</Alert>}
      <div className="flex flex-wrap items-center gap-5">
        <ShopLogo logo={shop.logo} name={shop.name} className="size-28 rounded-lg" />
        <label className={fileButton}>
          {t(shop.logo ? 'shopForm.changeLogo' : 'shopForm.addLogo')}
          <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => pick(e, false)} disabled={busy} />
        </label>
      </div>
      <p className="text-sm font-semibold text-ink">{t('shopForm.photos', { count: shop.photos.length, max: MAX_SHOP_PHOTOS })}</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shop.photos.map((url) => (
          <li key={url} className="relative">
            <img src={url} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
            <button type="button" disabled={busy} onClick={() => run(() => deleteShopPhoto(url))} className="absolute end-2 top-2 min-h-10 rounded-md bg-white/90 px-3 text-sm font-semibold text-danger shadow hover:bg-white">
              {t('providerProfile.remove')}
            </button>
          </li>
        ))}
      </ul>
      {shop.photos.length < MAX_SHOP_PHOTOS && (
        <label className={fileButton}>
          {t('shopForm.addPhotos')}
          <input type="file" accept={IMAGE_ACCEPT} multiple className="sr-only" onChange={(e) => pick(e, true)} disabled={busy} />
        </label>
      )}
      {busy && <p className="text-sm text-stone">{t('images.uploading')}</p>}
    </Section>
  );
}

export default function MyShopPage() {
  const { t } = useTranslation();
  const { status, data: shop, setData } = useLoad(fetchMyShop, []);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('shopForm.title')}</h1>
        {shop && (
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={STATUS_TONE[shop.status]}>{t(`shopForm.status.${shop.status}`)}</Badge>
            {shop.status === 'approved' && <Link to={`/shops/${shop.id}`} className="text-sm font-semibold text-forest hover:underline">{t('shopForm.viewPublic')}</Link>}
          </div>
        )}
      </div>
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && !shop && <Alert tone="info">{t('shopForm.firstTime')}</Alert>}
      {shop?.status === 'pending' && <Alert tone="info">{t('shopForm.pendingText')}</Alert>}
      {shop?.status === 'rejected' && <Alert tone="error">{t('shopForm.rejectedText')} {shop.reviewNote}</Alert>}
      {shop?.status === 'suspended' && <Alert tone="error">{t('shopForm.suspendedText')}</Alert>}
      {status === 'ready' && <ShopForm shop={shop} onSaved={setData} />}
      {shop && <ShopImages shop={shop} onSaved={setData} />}
    </div>
  );
}
