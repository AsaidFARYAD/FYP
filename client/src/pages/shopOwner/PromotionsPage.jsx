// Shop offers with an end date (FR-5.3). They are shown on the shop page until the
// end of the chosen day, then hidden automatically; the owner still sees them here.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { fetchMyShop, addPromotion, deletePromotion } from '../../api/shops.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDate } from '../../utils/format.js';
import { validatePromotion, promotionEnd } from '../../utils/shops.js';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Section from '../../components/ui/Section.jsx';

export default function PromotionsPage() {
  const { t } = useTranslation();
  const { status, data: shop, setData } = useLoad(fetchMyShop, []);
  const [form, setForm] = useState({ title: '', endDate: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <div className="mx-auto max-w-4xl px-5 py-10"><Alert tone="error">{t('auth.errors.network')}</Alert></div>;
  if (!shop) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-5 py-10">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('promotions.title')}</h1>
        <Alert tone="info">{t('catalogue.noShop')}</Alert>
        <Button to="/shop" className="self-start">{t('nav.shopEditor')}</Button>
      </div>
    );
  }

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      setData(await action());
      return true;
    } catch (err) {
      setError(t(describeError(err).key ?? 'jobs.actionFailed'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    const found = validatePromotion(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (await run(() => addPromotion({ title: form.title.trim(), endDate: promotionEnd(form.endDate) }))) setForm({ title: '', endDate: '' });
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('promotions.title')}</h1>
      {error && <Alert tone="error">{error}</Alert>}
      <Section title={t('promotions.addTitle')} text={t('promotions.addText')}>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <TextField label={t('promotions.offerText')} required value={form.title} maxLength={120} placeholder={t('promotions.placeholder')}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title && t(errors.title)} />
          <TextField label={t('promotions.endDate')} type="date" required ltr className="max-w-60" value={form.endDate}
            onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} error={errors.endDate && t(errors.endDate)} />
          <Button type="submit" disabled={busy} className="self-start">{t('promotions.add')}</Button>
        </form>
      </Section>
      {shop.allPromotions.length === 0 && <p className="rounded-lg border border-line bg-card p-6 text-stone">{t('promotions.none')}</p>}
      <ul className="flex flex-col gap-3">
        {shop.allPromotions.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-card p-4">
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-ink">{p.title}</p>
              <p className="ltr-nums text-sm text-stone">{t('promotions.until', { date: formatDate(p.endDate) })}</p>
            </div>
            <div className="flex items-center gap-3">
              {p.expired ? <Badge tone="neutral">{t('promotions.expired')}</Badge> : <Badge tone="available">{t('promotions.active')}</Badge>}
              <Button variant="ghost" disabled={busy} onClick={() => run(() => deletePromotion(p.id))}>{t('providerProfile.remove')}</Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
