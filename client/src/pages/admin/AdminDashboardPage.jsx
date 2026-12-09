// Admin home: the three queues and the statistics of FR-9.5 (D-74).
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchStats } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import Alert from '../../components/ui/Alert.jsx';
import Section from '../../components/ui/Section.jsx';
import Button from '../../components/ui/Button.jsx';
import { AdminHeader, AdminPage } from '../../components/admin/AdminParts.jsx';

const ROLE_ORDER = ['user', 'provider', 'shop_owner', 'admin'];

// A simple horizontal bar list: the longest bar is the largest count.
function BarList({ rows, empty }) {
  if (!rows.length) return <p className="text-sm text-stone">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-ink" title={r.label}>{r.label}</span>
          <span className="h-3 rounded-full bg-sunken" aria-hidden="true">
            <span className="block h-3 rounded-full bg-forest" style={{ width: `${(r.count / max) * 100}%` }} />
          </span>
          <span className="ltr-nums font-semibold text-ink">{r.count}</span>
        </li>
      ))}
    </ul>
  );
}

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const { status, data: stats } = useLoad(fetchStats, []);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <AdminPage><Alert tone="error">{t('auth.errors.network')}</Alert></AdminPage>;

  const queues = [
    { key: 'verifications', to: '/admin/verifications', count: stats.queues.verifications },
    { key: 'shops', to: '/admin/shops', count: stats.queues.shops },
    { key: 'reports', to: '/admin/reports', count: stats.queues.reports },
  ];

  return (
    <AdminPage>
      <AdminHeader title={t('admin.dashboard.title')} text={t('admin.dashboard.text')}>
        <Button variant="secondary" to="/admin/settings">{t('admin.settings.title')}</Button>
      </AdminHeader>

      <ul className="grid gap-4 sm:grid-cols-3">
        {queues.map((q) => (
          <li key={q.key}>
            <Link to={q.to} className="flex flex-col gap-1 rounded-lg border border-line bg-card p-5 hover:border-forest">
              <span className="ltr-nums text-4xl font-semibold text-ink">{q.count}</span>
              <span className="text-sm font-semibold text-stone">{t(`admin.dashboard.queues.${q.key}`)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Section title={t('admin.dashboard.members')}>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-line text-stone">
                <th scope="col" className="py-2 text-start font-semibold">{t('admin.users.role')}</th>
                <th scope="col" className="py-2 text-end font-semibold">{t('admin.dashboard.total')}</th>
                <th scope="col" className="py-2 text-end font-semibold">{t('admin.users.status.active')}</th>
                <th scope="col" className="py-2 text-end font-semibold">{t('admin.users.status.suspended')}</th>
                <th scope="col" className="py-2 text-end font-semibold">{t('admin.users.status.blocked')}</th>
              </tr>
            </thead>
            <tbody>
              {ROLE_ORDER.filter((r) => stats.members[r]).map((r) => (
                <tr key={r} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 text-start font-semibold text-ink">{t(`auth.roles.${r}`)}</th>
                  <td className="py-2 text-end"><span className="ltr-nums">{stats.members[r].total}</span></td>
                  <td className="py-2 text-end"><span className="ltr-nums">{stats.members[r].active ?? 0}</span></td>
                  <td className="py-2 text-end"><span className="ltr-nums">{stats.members[r].suspended ?? 0}</span></td>
                  <td className="py-2 text-end"><span className="ltr-nums">{stats.members[r].blocked ?? 0}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-stone">{t('admin.dashboard.activeShops', { count: stats.activeShops })}</p>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('admin.dashboard.jobsByCategory', { count: stats.jobs.total })}>
          <BarList rows={stats.jobs.byCategory.map((r) => ({ label: r.name, count: r.count }))} empty={t('admin.dashboard.noJobs')} />
        </Section>
        <Section title={t('admin.dashboard.jobsByArea')} text={t('admin.dashboard.areaText')}>
          <BarList rows={stats.jobs.byArea.map((r) => ({ label: r.area, count: r.count }))} empty={t('admin.dashboard.noJobs')} />
        </Section>
      </div>

      <Section title={t('admin.dashboard.jobsByStatus')}>
        <BarList rows={Object.entries(stats.jobs.byStatus).map(([s, count]) => ({ label: t(`jobs.status.${s}`), count }))} empty={t('admin.dashboard.noJobs')} />
      </Section>

      <Section title={t('admin.dashboard.topProviders')}>
        {stats.topProviders.length === 0 ? <p className="text-sm text-stone">{t('admin.dashboard.noRated')}</p> : (
          <ol className="flex flex-col gap-2">
            {stats.topProviders.map((p, i) => (
              <li key={p.profileId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span><span className="ltr-nums me-2 text-stone">{i + 1}.</span><Link to={`/providers/${p.profileId}`} className="font-semibold text-forest hover:underline">{p.name}</Link> <span className="text-stone">· {p.area}</span></span>
                <span className="ltr-nums text-ink">{t('admin.dashboard.rating', { avg: p.ratingAvg.toFixed(1), count: p.ratingCount, jobs: p.completedJobs })}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </AdminPage>
  );
}
