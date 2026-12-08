// The provider's own work (FR-4.2, UC-09): direct requests waiting for an answer,
// jobs they were hired for, and the offers they sent.
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchMyJobs } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatPrice } from '../../utils/format.js';
import { JobCard, PageMessage } from '../../components/jobs/JobParts.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

function Group({ title, empty, children, count }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      {count === 0 ? <p className="rounded-lg border border-line bg-card p-5 text-stone">{empty}</p> : <ul className="flex flex-col gap-3">{children}</ul>}
    </section>
  );
}

export default function ProviderWorkPage() {
  const { t } = useTranslation();
  const { status, data, reload } = useLoad(fetchMyJobs, []);
  const notice = useLocation().state?.notice;

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <PageMessage title={t('auth.errors.network')}><Button onClick={reload}>{t('categories.retry')}</Button></PageMessage>;

  const active = data.jobs.filter((j) => ['Assigned', 'InProgress'].includes(j.status) || (j.status === 'Completed' && !j.confirmedAt));
  const finished = data.jobs.filter((j) => !active.includes(j));
  const openOffers = data.offers.filter((o) => o.status === 'pending');
  const link = (job) => `/provider/jobs/${job.id}`;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 py-10 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('work.title')}</h1>
      {notice && <Alert tone="success">{t(notice)}</Alert>}

      <Group title={t('work.direct')} empty={t('work.noDirect')} count={data.directRequests.length}>
        {data.directRequests.map((job) => <JobCard key={job.id} job={job} to={link(job)} />)}
      </Group>
      <Group title={t('work.active')} empty={t('work.noActive')} count={active.length}>
        {active.map((job) => <JobCard key={job.id} job={job} to={link(job)} />)}
      </Group>
      <Group title={t('work.offers')} empty={t('work.noOffers')} count={openOffers.length}>
        {openOffers.map((o) => (
          <JobCard key={o.id} job={o.job} to={link(o.job)}>
            <p className="text-sm font-semibold text-forest">{t('dashboard.yourOffer', { price: formatPrice(o.price) })}</p>
          </JobCard>
        ))}
      </Group>
      {finished.length > 0 && (
        <Group title={t('work.finished')} count={finished.length}>
          {finished.map((job) => <JobCard key={job.id} job={job} to={link(job)} />)}
        </Group>
      )}
    </div>
  );
}
