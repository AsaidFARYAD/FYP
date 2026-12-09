// Public provider profile, opened from search results (FR-2.5).
// Shows no phone number or email: contact details are shared only after hiring (SEC-6).
// "Request this provider" sends a direct request (FR-3.4, D-46). Reviews (FR-7.3) and a
// report link (FR-7.6) are at the bottom.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchPublicProfile } from '../../api/providers.js';
import { describeError } from '../../api/client.js';
import { fetchMyJobs, sendDirectRequest } from '../../api/jobs.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { categoryName, formatPrice } from '../../utils/format.js';
import { ProviderPhoto, AvailabilityBadge } from '../../components/providers/ProviderCard.jsx';
import MapView from '../../components/map/MapView.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Rating from '../../components/ui/Rating.jsx';
import ReviewList from '../../components/reviews/ReviewList.jsx';
import ReportButton from '../../components/reviews/ReportButton.jsx';

function Fact({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md bg-sunken px-4 py-3">
      <dt className="text-sm text-stone">{label}</dt>
      <dd className="text-base font-semibold text-ink">{children}</dd>
    </div>
  );
}

// FR-3.4: a user asks this provider to do a job, either a new job or one of their
// open direct jobs that is not waiting for anyone (after a decline or time-out, D-39).
function HireBox({ profile }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (role !== 'user') return;
    fetchMyJobs()
      .then((d) => setJobs(d.jobs.filter((j) => j.status === 'Open' && j.visibility === 'direct' && !j.directRequest)))
      .catch(() => setJobs([]));
  }, [role]);

  if (role !== 'user' && role !== 'guest') return null; // providers, shops and admins do not hire
  if (role === 'guest') return <Button to="/login" className="self-start">{t('hire.loginToHire')}</Button>;

  async function sendTo(job) {
    setBusy(true);
    setError(null);
    try {
      await sendDirectRequest(job.id, profile.id);
      navigate(`/jobs/${job.id}`, { state: { notice: 'postJob.directSent' } });
    } catch (err) {
      setError(t(describeError(err).key ?? 'jobs.actionFailed'));
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-card p-5">
      <h2 className="text-lg font-semibold text-ink">{t('hire.title', { name: profile.name })}</h2>
      <p className="text-sm text-stone">{t('hire.text')}</p>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button to={`/jobs/new?provider=${profile.id}`} className="self-start">{t('hire.newJob')}</Button>
      {jobs.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink">{t('hire.existing')}</p>
          <ul className="flex flex-col gap-2">
            {jobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-sunken px-3 py-2">
                <span className="text-sm text-ink">{categoryName(j.category, i18n.language)}: {j.description.slice(0, 60)}</span>
                <Button variant="secondary" disabled={busy} onClick={() => sendTo(j)}>{t('hire.send')}</Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function ProviderPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const [state, setState] = useState({ status: 'loading', profile: null });

  useEffect(() => {
    setState({ status: 'loading', profile: null });
    fetchPublicProfile(id)
      .then((profile) => setState({ status: 'ready', profile }))
      .catch((err) => {
        const { status } = describeError(err);
        setState({ status: status === 404 || status === 400 ? 'missing' : 'error', profile: null });
      });
  }, [id]);

  const p = state.profile;
  const point = useMemo(() => p?.serviceLocation ?? null, [p]);
  const reviewsKey = useMemo(() => ({ providerId: id }), [id]);

  if (state.status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (state.status !== 'ready') {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">{t(state.status === 'missing' ? 'providerPage.missing' : 'auth.errors.network')}</h1>
        <Button variant="secondary" to="/search">{t('providerPage.backToSearch')}</Button>
      </section>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10 lg:px-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <ProviderPhoto photo={p.profilePhoto} name={p.name} className="size-36 shrink-0 rounded-full" />
        <div className="flex flex-col gap-2">
          <h1 className="flex items-center gap-2 font-display text-4xl font-semibold text-ink">
            {p.name}
            {p.verified && <Icon name="verified" size={26} className="text-forest" label={t('providers.verified')} />}
          </h1>
          <p className="text-base text-stone">{p.categories.map((c) => categoryName(c, i18n.language)).join(', ')}</p>
          <div className="flex flex-wrap items-center gap-2">
            {p.verified ? <Badge tone="verified">{t('providers.verified')}</Badge> : <Badge tone="neutral">{t('providers.notVerified')}</Badge>}
            <AvailabilityBadge availability={p.availability} />
            {p.ratingCount > 0 ? <Rating score={p.ratingAvg} count={p.ratingCount} /> : <span className="text-sm text-stone">{t('providers.noReviews')}</span>}
          </div>
          {p.area && <p className="flex items-center gap-1 text-sm text-stone"><Icon name="pin" size={15} />{p.area}</p>}
        </div>
      </header>

      <HireBox profile={p} />

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {p.visitCharge != null && <Fact label={t('providerPage.visitCharge')}><span className="ltr-nums">{formatPrice(p.visitCharge)}</span></Fact>}
        {p.experienceYears != null && <Fact label={t('providerPage.experience')}>{t('providerPage.years', { count: p.experienceYears })}</Fact>}
        {p.workingHours && <Fact label={t('providerProfile.workingHours')}>{p.workingHours}</Fact>}
        <Fact label={t('providerPage.completedJobs')}><span className="ltr-nums">{p.completedJobs}</span></Fact>
      </dl>

      {p.bio && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold text-ink">{t('providerPage.about')}</h2>
          <p className="whitespace-pre-line text-base leading-relaxed text-ink/90">{p.bio}</p>
        </section>
      )}

      {p.skills.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold text-ink">{t('providerPage.skills')}</h2>
          <ul className="flex flex-wrap gap-2">
            {p.skills.map((s) => <li key={s} className="rounded-full bg-forest-tint px-3 py-1.5 text-sm font-semibold text-forest">{s}</li>)}
          </ul>
        </section>
      )}

      {p.workPhotos.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-ink">{t('providerPage.work')}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {p.workPhotos.map((url) => <li key={url}><img src={url} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" /></li>)}
          </ul>
        </section>
      )}

      {point && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-ink">{t('providerPage.serviceArea', { km: p.serviceRadiusKm })}</h2>
          <MapView point={point} circleKm={p.serviceRadiusKm} label={t('providerPage.serviceArea', { km: p.serviceRadiusKm })} className="h-72" />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-ink">{t('reviews.title')}</h2>
        <p className="text-sm text-stone">{t('reviews.providerNote')}</p>
        <ReviewList target={reviewsKey} />
      </section>
      <ReportButton targetType="profile" targetId={p.id} />
    </div>
  );
}
