// Post a job (FR-3.1, UC-06). A public job is announced to matching providers.
// The user describes the work first; the AI suggests the service (FR-6.1). At 60% or
// more the best one is chosen for them, below that they pick one of the top three
// (FR-6.2). If suggestions are not available they choose the service themselves (D-55).
// Opened from a provider's page (/jobs/new?provider=<profileId>) it becomes a direct
// request to that provider only (FR-3.4, D-46): the job is posted, then the request sent.
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { postJob, predictCategory, sendDirectRequest } from '../../api/jobs.js';
import { fetchPublicProfile } from '../../api/providers.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useServiceCategories } from '../../hooks/useServiceCategories.js';
import { categoryName } from '../../utils/format.js';
import { IMAGE_ACCEPT, imageError } from '../../utils/images.js';
import { validateJob } from '../../utils/jobValidation.js';
import TextField from '../../components/ui/TextField.jsx';
import TextAreaField from '../../components/ui/TextAreaField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Section from '../../components/ui/Section.jsx';
import LocationPicker from '../../components/map/LocationPicker.jsx';

const MAX_PHOTOS = 3; // FR-3.1
const MIN_TEXT_FOR_SUGGESTION = 10; // the shortest description the server accepts

function toRequest(form, direct) {
  return {
    categoryId: form.categoryId,
    description: form.description.trim(),
    lat: form.location.lat,
    lng: form.location.lng,
    address: form.address.trim() || undefined,
    preferredAt: form.preferredAt ? new Date(form.preferredAt).toISOString() : undefined,
    budgetMin: form.budgetMin === '' ? undefined : Number(form.budgetMin),
    budgetMax: form.budgetMax === '' ? undefined : Number(form.budgetMax),
    visibility: direct ? 'direct' : 'public',
  };
}

// The AI's suggestion under the description (FR-6.1, FR-6.2).
function ServiceSuggestion({ suggestion, selected, onChoose }) {
  const { t, i18n } = useTranslation();
  if (!suggestion) return null;
  if (suggestion.status === 'loading') return <p className="text-sm text-stone">{t('suggest.loading')}</p>;
  if (suggestion.status === 'unavailable' || suggestion.predictions.length === 0) {
    return <p className="text-sm text-stone">{t('suggest.unavailable')}</p>;
  }
  const percent = (p) => Math.round(p.confidence * 100);
  if (suggestion.confident) {
    const best = suggestion.predictions[0];
    return (
      <p className="text-sm text-forest">
        {t('suggest.chosen', { service: categoryName(best, i18n.language), percent: percent(best) })}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-md bg-sunken p-4">
      <p className="text-sm font-semibold text-ink">{t('suggest.pickTitle')}</p>
      <div className="flex flex-wrap gap-2">
        {suggestion.predictions.map((p) => (
          <button key={p.categoryId} type="button" onClick={() => onChoose(p.categoryId)} aria-pressed={selected === p.categoryId}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ring-[1.5px] ring-inset ${selected === p.categoryId ? 'bg-forest text-white ring-forest' : 'bg-card text-forest ring-forest hover:bg-forest-tint'}`}>
            {categoryName(p, i18n.language)} <span className="ltr-nums font-normal">({percent(p)}%)</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function PostJobPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const providerProfileId = params.get('provider');
  const { status: categoriesStatus, categories } = useServiceCategories();
  const [provider, setProvider] = useState(null); // the chosen provider for a direct request
  const [form, setForm] = useState({
    categoryId: '', description: '', location: user?.location ?? null, address: '', preferredAt: '', budgetMin: '', budgetMax: '',
  });
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  // { status: 'loading' | 'ready' | 'unavailable', predictions, confident, forText }
  const [suggestion, setSuggestion] = useState(null);
  const [pickedByHand, setPickedByHand] = useState(false); // never overwrite the user's own choice

  useEffect(() => {
    if (!providerProfileId) return;
    fetchPublicProfile(providerProfileId).then(setProvider).catch(() => setProvider(null));
  }, [providerProfileId]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function chooseService(categoryId, byHand) {
    setForm((f) => ({ ...f, categoryId }));
    if (byHand) setPickedByHand(true);
    setErrors(({ categoryId: _drop, ...rest }) => rest);
  }

  // Asked when the user leaves the description box (Fig. 4.12, messages 2 to 7).
  async function suggestService() {
    const text = form.description.trim();
    if (text.length < MIN_TEXT_FOR_SUGGESTION || text === suggestion?.forText || pickedByHand) return;
    setSuggestion({ status: 'loading', forText: text });
    try {
      const answer = await predictCategory(text);
      setSuggestion({ status: 'ready', forText: text, ...answer });
      if (answer.confident) chooseService(answer.predictions[0].categoryId, false);
    } catch {
      setSuggestion({ status: 'unavailable', forText: text });
    }
  }

  function addPhotos(e) {
    const chosen = [...e.target.files];
    e.target.value = '';
    const bad = chosen.map(imageError).find(Boolean);
    if (bad) return setErrors((er) => ({ ...er, photos: bad }));
    if (photos.length + chosen.length > MAX_PHOTOS) return setErrors((er) => ({ ...er, photos: 'postJob.errors.tooManyPhotos' }));
    setErrors(({ photos: _drop, ...rest }) => rest);
    setPhotos((p) => [...p, ...chosen]);
  }

  async function onSubmit(e) {
    e.preventDefault();
    const found = validateJob(form);
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const { job } = await postJob(toRequest(form, Boolean(provider)), photos);
      if (provider) {
        try {
          await sendDirectRequest(job.id, provider.id);
        } catch {
          navigate(`/jobs/${job.id}`, { state: { notice: 'postJob.directFailed' } });
          return;
        }
      }
      navigate(`/jobs/${job.id}`, { state: { notice: provider ? 'postJob.directSent' : 'postJob.posted' } });
    } catch (err) {
      const { key, status, fields } = describeError(err);
      if (status === 400 && Object.keys(fields).length) setErrors(Object.fromEntries(Object.keys(fields).map((f) => [f === 'lat' || f === 'lng' ? 'location' : f, 'postJob.errors.server'])));
      setResult(t(key ?? (status === 403 ? 'postJob.errors.notAllowed' : 'postJob.errors.save')));
    } finally {
      setBusy(false);
    }
  }

  const err = (field) => errors[field] && t(errors[field], { max: MAX_PHOTOS });

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10 lg:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('postJob.title')}</h1>
        <p className="text-base text-stone">{t(provider ? 'postJob.directIntro' : 'postJob.intro', { name: provider?.name })}</p>
      </header>

      {providerProfileId && provider && <Alert tone="info">{t('postJob.directTo', { name: provider.name })}</Alert>}
      {result && <Alert tone="error">{result}</Alert>}

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        <Section title={t('postJob.workTitle')}>
          <TextAreaField label={t('postJob.description')} value={form.description} onChange={set('description')} onBlur={suggestService} maxLength={1000} error={err('description')} hint={t('postJob.descriptionHint')} />
          <ServiceSuggestion suggestion={suggestion} selected={form.categoryId} onChoose={(id) => chooseService(id, true)} />
          <SelectField label={t('postJob.service')} value={form.categoryId} onChange={(e) => chooseService(e.target.value, true)} error={err('categoryId')} required>
            <option value="">{t(categoriesStatus === 'loading' ? 'categories.loading' : 'postJob.chooseService')}</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{categoryName(c, i18n.language)}</option>)}
          </SelectField>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-ink">{t('postJob.photos')}</p>
            <p className="text-sm text-stone">{t('postJob.photosHint', { max: MAX_PHOTOS })}</p>
            {photos.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {photos.map((file, i) => (
                  <li key={`${file.name}-${i}`} className="flex items-center gap-2 rounded-full bg-sunken px-3 py-1.5 text-sm">
                    {file.name}
                    <button type="button" className="font-semibold text-danger" onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} aria-label={t('postJob.removePhoto', { name: file.name })}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {photos.length < MAX_PHOTOS && (
              <label className="inline-flex min-h-10 cursor-pointer items-center self-start rounded-md px-4 text-sm font-semibold text-forest ring-[1.5px] ring-inset ring-forest hover:bg-forest-tint">
                {t('postJob.addPhotos')}
                <input type="file" accept={IMAGE_ACCEPT} multiple className="sr-only" onChange={addPhotos} />
              </label>
            )}
            {errors.photos && <p className="text-sm text-danger">{err('photos')}</p>}
          </div>
        </Section>

        <Section title={t('postJob.whereTitle')} text={t('postJob.whereText')}>
          <LocationPicker value={form.location} onChange={(location) => setForm((f) => ({ ...f, location }))} error={err('location')} />
          <TextField label={t('postJob.address')} value={form.address} onChange={set('address')} maxLength={200} hint={t('postJob.addressHint')} />
        </Section>

        <Section title={t('postJob.whenTitle')}>
          <TextField label={t('postJob.preferredAt')} type="datetime-local" ltr value={form.preferredAt} onChange={set('preferredAt')} error={err('preferredAt')} className="max-w-xs" />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label={t('postJob.budgetMin')} type="number" min="0" ltr value={form.budgetMin} onChange={set('budgetMin')} error={err('budgetMin')} />
            <TextField label={t('postJob.budgetMax')} type="number" min="0" ltr value={form.budgetMax} onChange={set('budgetMax')} error={err('budgetMax')} />
          </div>
        </Section>

        <Button type="submit" size="lg" disabled={busy} className="self-start">
          {busy ? t('auth.working') : t(provider ? 'postJob.submitDirect' : 'postJob.submit')}
        </Button>
      </form>
    </div>
  );
}
