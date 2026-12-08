// Provider dashboard (FR-4.1, UC-07): open jobs in the provider's services and
// service area, newest first. Only verified providers can send offers (BR-1).
import { useTranslation } from 'react-i18next';
import { fetchMatchingJobs } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatPrice } from '../../utils/format.js';
import { JobCard, PageMessage } from '../../components/jobs/JobParts.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';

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
