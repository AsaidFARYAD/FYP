// Provider dashboard (FR-4.1, UC-07): open jobs in the provider's services and
// service area, newest first. Only verified providers can send offers (BR-1).
// The provider also sets Available, Busy or Off here (FR-4.4, D-57) and sees this
// month's summary (FR-4.5, D-64).
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchMatchingJobs } from '../../api/jobs.js';
import { fetchMyProfile, setAvailability, fetchMonthlySummary } from '../../api/providers.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatPrice } from '../../utils/format.js';
import { JobCard, PageMessage } from '../../components/jobs/JobParts.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';

const AVAILABILITY = ['available', 'busy', 'off'];

function AvailabilitySwitch() {
  const { t } = useTranslation();
  const [value, setValue] = useState(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchMyProfile().then((p) => setValue(p?.availability ?? null)).catch(() => setValue(null));
  }, []);

  async function choose(next) {
    setSaving(true);
    setFailed(false);
    try {
      setValue((await setAvailability(next)).availability);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (!value) return null; // no profile yet
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-card p-4">
      <p className="text-sm font-semibold text-ink" id="availability-label">{t('availability.title')}</p>
      <div role="radiogroup" aria-labelledby="availability-label" className="flex flex-wrap gap-2">
        {AVAILABILITY.map((a) => (
          <button key={a} type="button" role="radio" aria-checked={value === a} disabled={saving} onClick={() => choose(a)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ring-[1.5px] ring-inset ${value === a ? 'bg-forest text-white ring-forest' : 'bg-card text-forest ring-forest hover:bg-forest-tint'}`}>
            {t(`availability.${a}`)}
          </button>
        ))}
      </div>
      <p className="text-sm text-stone">{t(`availability.hint.${value}`)}</p>
      {failed && <p className="text-sm text-danger">{t('jobs.actionFailed')}</p>}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md bg-sunken px-4 py-3">
      <dt className="text-sm text-stone">{label}</dt>
      <dd className="ltr-nums text-2xl font-semibold text-ink">{value}</dd>
    </div>
  );
}

// FR-4.5: this month's confirmed jobs and reviews, and reliability since joining (BR-4).
function MonthlySummary() {
  const { t } = useTranslation();
  const { status, data } = useLoad(fetchMonthlySummary, []);
  if (status !== 'ready') return null; // no profile yet, or not loaded
  const [year, month] = data.month.split('-').map(Number);
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
      <h2 className="text-lg font-semibold text-ink">{t('summary.title', { month: `${String(month).padStart(2, '0')}/${year}` })}</h2>
      <dl className="grid gap-3 sm:grid-cols-3">
        <Stat label={t('summary.completed')} value={data.completedJobs} />
        <Stat label={t('summary.rating')} value={data.ratingCount ? `${data.ratingAvg.toFixed(1)} (${data.ratingCount})` : '–'} />
        <Stat label={t('summary.reliability')} value={data.reliability == null ? '–' : `${Math.round(data.reliability * 100)}%`} />
      </dl>
      <p className="text-sm text-stone">{t('summary.note', { completed: data.completedJobsTotal, accepted: data.acceptedJobsTotal })}</p>
    </section>
  );
}

export default function ProviderDashboardPage() {
  const { t } = useTranslation();
  const { status, data, reload } = useLoad(fetchMatchingJobs, []);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <PageMessage title={t('auth.errors.network')}><Button onClick={reload}>{t('categories.retry')}</Button></PageMessage>;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-4xl font-semibold text-ink">{t('dashboard.title')}</h1>
          <p className="text-base text-stone">{t('dashboard.intro')}</p>
        </div>
        <Button variant="secondary" to="/provider/requests">{t('nav.requests')}</Button>
      </header>

      <AvailabilitySwitch />
      <MonthlySummary />

      {!data.profileComplete && (
        <Alert tone="info">
          {t('dashboard.noProfile')} <Button variant="ghost" to="/provider/profile" className="!min-h-0 !px-1 underline">{t('nav.profile')}</Button>
        </Alert>
      )}
      {data.profileComplete && !data.verified && (
        <Alert tone="info">
          {t('dashboard.notVerified')} <Button variant="ghost" to="/provider/verification" className="!min-h-0 !px-1 underline">{t('nav.verification')}</Button>
        </Alert>
      )}

      {data.profileComplete && data.jobs.length === 0 && (
        <p className="rounded-lg border border-line bg-card p-6 text-stone">{t('dashboard.none')}</p>
      )}
      <ul className="flex flex-col gap-3">
        {data.jobs.map((job) => (
          <JobCard key={job.id} job={job} to={`/provider/jobs/${job.id}`}>
            {job.myOffer && (
              <p className="text-sm font-semibold text-forest">
                {t('dashboard.yourOffer', { price: formatPrice(job.myOffer.price) })}
              </p>
            )}
          </JobCard>
        ))}
      </ul>
    </div>
  );
}
