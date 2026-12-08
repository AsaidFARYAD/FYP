// The user's current and past job requests (FR-3.8, UC-09).
import { useTranslation } from 'react-i18next';
import { fetchMyJobs } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { JobCard, PageMessage } from '../../components/jobs/JobParts.jsx';
import Button from '../../components/ui/Button.jsx';

const CURRENT = ['Open', 'Assigned', 'InProgress'];

export default function MyJobsPage() {
  const { t } = useTranslation();
  const { status, data, reload } = useLoad(fetchMyJobs, []);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <PageMessage title={t('auth.errors.network')}><Button onClick={reload}>{t('categories.retry')}</Button></PageMessage>;

  const jobs = data.jobs;
  // A completed job stays "current" until the customer confirms it (BR-6).
  const isCurrent = (j) => CURRENT.includes(j.status) || (j.status === 'Completed' && !j.confirmedAt);
  const current = jobs.filter(isCurrent);
  const past = jobs.filter((j) => !isCurrent(j));

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 py-10 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('myJobs.title')}</h1>
        <Button to="/jobs/new" icon="sparkle">{t('nav.postJob')}</Button>
      </header>

      {jobs.length === 0 && <p className="rounded-lg border border-line bg-card p-6 text-stone">{t('myJobs.none')}</p>}

      {current.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-ink">{t('myJobs.current')}</h2>
          <ul className="flex flex-col gap-3">{current.map((j) => <JobCard key={j.id} job={j} to={`/jobs/${j.id}`} />)}</ul>
        </section>
      )}
      {past.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-ink">{t('myJobs.past')}</h2>
          <ul className="flex flex-col gap-3">{past.map((j) => <JobCard key={j.id} job={j} to={`/jobs/${j.id}`} />)}</ul>
        </section>
      )}
    </div>
  );
}
