// Provider's own profile (FR-1.7, UC-03). The first save creates the profile (D-29);
// the provider appears in search once a service location is chosen.
// Photos can be added after the first save.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { fetchMyProfile, saveMyProfile, uploadProfilePhoto, uploadWorkPhotos, deleteWorkPhoto } from '../../api/providers.js';
import { useServiceCategories } from '../../hooks/useServiceCategories.js';
import { categoryName } from '../../utils/format.js';
import { IMAGE_ACCEPT, MAX_WORK_PHOTOS, imageError, uploadErrorKey } from '../../utils/images.js';
import TextField from '../../components/ui/TextField.jsx';
import TextAreaField from '../../components/ui/TextAreaField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Section from '../../components/ui/Section.jsx';
import LocationPicker from '../../components/map/LocationPicker.jsx';
import ServiceRequestField from '../../components/providers/ServiceRequestField.jsx';

const MAX_SERVICES = 5;
const MAX_SKILLS = 10;

// What to send about a service that is not listed (D-82): the typed name, '' to withdraw
// a waiting request when the box is unticked, or nothing to leave it as it is.
function requestedServiceFor(form, profile) {
  if (form.requestOpen && form.requestedService.trim()) return form.requestedService.trim();
  if (!form.requestOpen && profile?.serviceRequest?.status === 'pending') return '';
  return undefined;
}

// The form keeps text in inputs; this turns it into what the server expects.
function toRequest(form, profile) {
  const number = (text) => (text === '' ? undefined : Number(text));
  return {
    categoryIds: form.categoryIds,
    requestedService: requestedServiceFor(form, profile),
    skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
    experienceYears: number(form.experienceYears),
    visitCharge: number(form.visitCharge),
    workingHours: form.workingHours.trim() || undefined,
    bio: form.bio.trim() || undefined,
    serviceLocation: form.serviceLocation ?? undefined,
    serviceRadiusKm: number(form.serviceRadiusKm),
  };
}

function toForm(profile) {
  const waiting = profile?.serviceRequest?.status === 'pending';
  return {
    requestOpen: waiting,
    requestedService: waiting ? profile.serviceRequest.name : '',
    categoryIds: profile ? profile.categories.map((c) => c.id) : [],
    skills: profile ? profile.skills.join(', ') : '',
    experienceYears: profile?.experienceYears != null ? String(profile.experienceYears) : '',
    visitCharge: profile?.visitCharge != null ? String(profile.visitCharge) : '',
    workingHours: profile?.workingHours ?? '',
    bio: profile?.bio ?? '',
    serviceLocation: profile?.serviceLocation ?? null,
    serviceRadiusKm: String(profile?.serviceRadiusKm ?? 10),
  };
}

function validate(form, profile, categories, language) {
  const errors = {};
  const skills = form.skills.split(',').map((s) => s.trim()).filter(Boolean);
  // A service that is not listed (D-82): 3 to 60 characters, not a listed name, and room for it.
  const requested = form.requestOpen ? form.requestedService.trim() : '';
  if (form.requestOpen) {
    const same = (c) => [c.name, c.nameUrdu].some((n) => n && n.toLowerCase() === requested.toLowerCase());
    const listed = categories.find(same);
    const isNew = requested !== profile?.serviceRequest?.name || profile?.serviceRequest?.status !== 'pending';
    if (requested.length < 3 || requested.length > 60) errors.requestedService = 'providerProfile.request.errors.length';
    else if (listed) errors.requestedService = ['providerProfile.request.errors.listed', { name: categoryName(listed, language) }];
    else if (isNew && form.categoryIds.length >= MAX_SERVICES) errors.requestedService = ['providerProfile.request.errors.full', { max: MAX_SERVICES }];
  }
  const hasRequest = requested && !errors.requestedService;
  if (form.categoryIds.length > MAX_SERVICES || (form.categoryIds.length < 1 && !hasRequest)) errors.categoryIds = 'providerProfile.errors.servicesOrRequest';
  if (skills.length > MAX_SKILLS || skills.some((s) => s.length > 40)) errors.skills = 'providerProfile.errors.skills';
  const years = Number(form.experienceYears);
  if (form.experienceYears !== '' && (!Number.isInteger(years) || years < 0 || years > 50)) errors.experienceYears = 'providerProfile.errors.experience';
  const charge = Number(form.visitCharge);
  if (form.visitCharge !== '' && (!Number.isInteger(charge) || charge < 0 || charge > 100000)) errors.visitCharge = 'providerProfile.errors.visitCharge';
  const radius = Number(form.serviceRadiusKm);
  if (!Number.isInteger(radius) || radius < 1 || radius > 25) errors.serviceRadiusKm = 'providerProfile.errors.radius';
  return errors;
}

function ProfileForm({ profile, onSaved }) {
  const { t, i18n } = useTranslation();
  const { status, categories } = useServiceCategories();
  const [form, setForm] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const toggleService = (id) => setForm((f) => ({
    ...f,
    categoryIds: f.categoryIds.includes(id) ? f.categoryIds.filter((c) => c !== id) : [...f.categoryIds, id],
  }));

  async function onSubmit(e) {
    e.preventDefault();
    const found = validate(form, profile, categories, i18n.language);
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const saved = await saveMyProfile(toRequest(form, profile));
      onSaved(saved);
      const waiting = saved.serviceRequest?.status === 'pending';
      setForm((f) => ({ ...f, requestOpen: waiting, requestedService: waiting ? saved.serviceRequest.name : '' }));
      setResult({ tone: 'success', text: t(saved.serviceLocation ? 'providerProfile.saved' : 'providerProfile.savedNoLocation') });
    } catch (err) {
      const { key, fields } = describeError(err);
      if (fields.requestedService) setErrors({ requestedService: 'providerProfile.request.errors.server' });
      setResult({ tone: 'error', text: t(key ?? 'providerProfile.errors.save') });
    } finally {
      setBusy(false);
    }
  }

  const radiusKm = Number(form.serviceRadiusKm) || undefined;

  return (
    <Section title={t('providerProfile.detailsTitle')} text={t('providerProfile.detailsText')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        {result && <Alert tone={result.tone}>{result.text}</Alert>}

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold text-ink">
            {t('providerProfile.services')}<span className="ms-1 text-danger" aria-hidden="true">*</span>
          </legend>
          <p className="text-sm text-stone">{t('providerProfile.servicesHint', { max: MAX_SERVICES })}</p>
          {status === 'loading' && <p className="text-sm text-stone">{t('categories.loading')}</p>}
          {status === 'error' && <p className="text-sm text-danger">{t('categories.error')}</p>}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => {
              const checked = form.categoryIds.includes(c._id);
              const full = !checked && form.categoryIds.length >= MAX_SERVICES;
              return (
                <label key={c._id} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 text-[15px] ${checked ? 'border-forest bg-forest-tint text-forest' : 'border-line-strong text-ink'} ${full ? 'opacity-50' : ''}`}>
                  <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={checked} disabled={full} onChange={() => toggleService(c._id)} />
                  {categoryName(c, i18n.language)}
                </label>
              );
            })}
          </div>
          {errors.categoryIds && <p className="text-sm text-danger">{t(errors.categoryIds, { max: MAX_SERVICES })}</p>}
          <ServiceRequestField
            request={profile?.serviceRequest}
            open={form.requestOpen}
            name={form.requestedService}
            error={errors.requestedService}
            onChange={(change) => setForm((f) => ({
              ...f,
              ...(change.open !== undefined && { requestOpen: change.open }),
              ...(change.name !== undefined && { requestedService: change.name }),
            }))}
          />
        </fieldset>

        <TextField label={t('providerProfile.skills')} value={form.skills} onChange={set('skills')} error={errors.skills && t(errors.skills)} hint={t('providerProfile.skillsHint')} />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label={t('providerProfile.experience')} type="number" min="0" max="50" ltr value={form.experienceYears} onChange={set('experienceYears')} error={errors.experienceYears && t(errors.experienceYears)} />
          <TextField label={t('providerProfile.visitCharge')} type="number" min="0" ltr value={form.visitCharge} onChange={set('visitCharge')} error={errors.visitCharge && t(errors.visitCharge)} hint={t('providerProfile.visitChargeHint')} />
          <TextField label={t('providerProfile.workingHours')} value={form.workingHours} onChange={set('workingHours')} placeholder={t('providerProfile.workingHoursPlaceholder')} />
        </div>
        <TextAreaField label={t('providerProfile.bio')} value={form.bio} onChange={set('bio')} maxLength={1000} />

        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink">{t('providerProfile.serviceArea')}</p>
          <p className="text-sm text-stone">{t('providerProfile.serviceAreaText')}</p>
          <TextField label={t('providerProfile.radius')} type="number" min="1" max="25" ltr className="max-w-48" value={form.serviceRadiusKm} onChange={set('serviceRadiusKm')} error={errors.serviceRadiusKm && t(errors.serviceRadiusKm)} />
          <LocationPicker value={form.serviceLocation} onChange={(point) => setForm((f) => ({ ...f, serviceLocation: point }))} radiusKm={radiusKm} />
        </div>

        <Button type="submit" size="lg" disabled={busy} className="self-start">{busy ? t('auth.working') : t('providerProfile.save')}</Button>
      </form>
    </Section>
  );
}

function PhotosSection({ profile, onSaved }) {
  const { t } = useTranslation();
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  // Runs one upload or delete and shows the result.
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

  function onProfilePhoto(e) {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    const problem = imageError(file);
    if (problem) return setMessage(t(problem));
    run(() => uploadProfilePhoto(file));
  }

  function onWorkPhotos(e) {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const problem = files.map(imageError).find(Boolean);
    if (problem) return setMessage(t(problem));
    if (profile.workPhotos.length + files.length > MAX_WORK_PHOTOS) return setMessage(t('images.tooMany', { max: MAX_WORK_PHOTOS }));
    run(() => uploadWorkPhotos(files));
  }

  const left = MAX_WORK_PHOTOS - profile.workPhotos.length;

  return (
    <Section title={t('providerProfile.photosTitle')} text={t('images.rules')}>
      {message && <Alert tone="error">{message}</Alert>}
      <div className="flex flex-wrap items-center gap-5">
        {profile.profilePhoto ? (
          <img src={profile.profilePhoto} alt={t('providerProfile.profilePhoto')} className="size-28 rounded-full object-cover" />
        ) : (
          <span className="grid size-28 place-items-center rounded-full bg-sunken text-sm text-stone">{t('providerProfile.noPhoto')}</span>
        )}
        <label className={`inline-flex min-h-10 cursor-pointer items-center rounded-md px-4 text-sm font-semibold text-forest ring-[1.5px] ring-inset ring-forest hover:bg-forest-tint ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          {t(profile.profilePhoto ? 'providerProfile.changePhoto' : 'providerProfile.addPhoto')}
          <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={onProfilePhoto} disabled={busy} />
        </label>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink">{t('providerProfile.workPhotos', { count: profile.workPhotos.length, max: MAX_WORK_PHOTOS })}</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {profile.workPhotos.map((url) => (
            <li key={url} className="relative">
              <img src={url} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
              <button type="button" disabled={busy} onClick={() => run(() => deleteWorkPhoto(url))} className="absolute end-2 top-2 min-h-10 rounded-md bg-white/90 px-3 text-sm font-semibold text-danger shadow hover:bg-white">
                {t('providerProfile.remove')}
              </button>
            </li>
          ))}
        </ul>
        {left > 0 && (
          <label className={`inline-flex min-h-10 cursor-pointer items-center self-start rounded-md px-4 text-sm font-semibold text-forest ring-[1.5px] ring-inset ring-forest hover:bg-forest-tint ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            {t('providerProfile.addWorkPhotos')}
            <input type="file" accept={IMAGE_ACCEPT} multiple className="sr-only" onChange={onWorkPhotos} disabled={busy} />
          </label>
        )}
        {busy && <p className="text-sm text-stone">{t('images.uploading')}</p>}
      </div>
    </Section>
  );
}

const STATUS_TONE = { verified: 'verified', pending: 'busy', rejected: 'neutral', unverified: 'neutral' };

export default function ProviderProfilePage() {
  const { t } = useTranslation();
  const [state, setState] = useState({ status: 'loading', profile: null });

  useEffect(() => {
    fetchMyProfile()
      .then((profile) => setState({ status: 'ready', profile }))
      .catch(() => setState({ status: 'error', profile: null }));
  }, []);

  const onSaved = (profile) => setState({ status: 'ready', profile });
  const { status, profile } = state;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('providerProfile.title')}</h1>
        {profile && (
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={STATUS_TONE[profile.verification.status]}>{t(`verification.status.${profile.verification.status}`)}</Badge>
            <Link to={`/providers/${profile.id}`} className="text-sm font-semibold text-forest hover:underline">{t('providerProfile.viewPublic')}</Link>
          </div>
        )}
      </div>
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && !profile && <Alert tone="info">{t('providerProfile.firstTime')}</Alert>}
      {status === 'ready' && profile && !profile.serviceLocation && <Alert tone="info">{t('providerProfile.notInSearch')}</Alert>}
      {status === 'ready' && <ProfileForm profile={profile} onSaved={onSaved} />}
      {profile && <PhotosSection profile={profile} onSaved={onSaved} />}
    </div>
  );
}
