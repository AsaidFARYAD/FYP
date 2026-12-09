// Report moderation (FR-9.3, Figure 4.7, UC-14). Each open report shows what was
// reported, by whom, and how many upheld reports the owner already has in the BR-10
// window. The admin dismisses it or upholds it with one action (D-70 to D-72).
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchReports, decideReport, setContentHidden } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDate } from '../../utils/format.js';
import { reportActions } from '../../utils/admin.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import {
  AdminHeader, AdminPage, DecisionForm, EmptyBox, FilterButtons, Pager,
} from '../../components/admin/AdminParts.jsx';

const STATUSES = ['open', 'upheld', 'dismissed'];
const DANGER = ['suspend', 'block', 'hide'];

function ReportedContent({ report }) {
  const { t } = useTranslation();
  const c = report.content;
  if (!c) return <p className="text-sm text-stone">{t('admin.reports.gone')}</p>;
  return (
    <div className="flex flex-col gap-1 rounded-md border border-line bg-sunken p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{t(`admin.reports.types.${report.targetType}`)}</Badge>
        {c.rating != null && <span className="ltr-nums text-sm text-ink">{'★'.repeat(c.rating)}</span>}
        {c.hidden && <Badge tone="busy">{t('admin.reports.hidden')}</Badge>}
      </div>
      <p className="whitespace-pre-line text-ink">{c.link ? <Link to={c.link} className="font-semibold text-forest hover:underline">{c.text || '–'}</Link> : (c.text || '–')}</p>
      {c.detail && <p className="text-sm text-stone">{c.detail}</p>}
    </div>
  );
}

export default function ReportsPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('open');
  const [page, setPage] = useState(1);
  const { status, data, reload } = useLoad(() => fetchReports(filter, page), [filter, page]);
  const [message, setMessage] = useState(null);

  async function decide(report, action, reason) {
    const result = await decideReport(report.id, action, reason);
    setMessage(t(result.autoSuspended ? 'admin.reports.autoSuspended' : `admin.reports.done.${action}`, { name: report.owner?.name ?? '' }));
    reload();
  }

  // An upheld "hide" can be undone from the handled list.
  async function restore(report, reason) {
    await setContentHidden(report.targetType, report.targetId, 'restore', reason);
    setMessage(t('admin.reports.restored'));
    reload();
  }

  return (
    <AdminPage>
      <AdminHeader title={t('admin.reports.title')} text={t('admin.reports.text')} />
      <FilterButtons label={t('admin.filterStatus')} value={filter}
        options={STATUSES.map((s) => ({ value: s, label: t(`admin.reports.status.${s}`) }))}
        onChange={(v) => { setFilter(v); setPage(1); setMessage(null); }} />
      {message && <Alert tone="success">{message}</Alert>}
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && data.reports.length === 0 && <EmptyBox>{t('admin.reports.none')}</EmptyBox>}
      {status === 'ready' && (
        <ul className="flex flex-col gap-4">
          {data.reports.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-lg border border-line bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-semibold text-ink">{r.reason}</h2>
                  {r.details && <p className="text-sm text-ink">{r.details}</p>}
                  <p className="ltr-nums text-sm text-stone">{t('admin.reports.by', { name: r.reporter.name, date: formatDate(r.createdAt) })}</p>
                </div>
                {r.status !== 'open' && <Badge tone="neutral">{t(`admin.actions.${r.action}`)}</Badge>}
              </div>
              <ReportedContent report={r} />
              {r.owner && (
                <p className="text-sm text-ink">
                  {t('admin.reports.owner', { name: r.owner.name, role: t(`auth.roles.${r.owner.role}`), status: t(`admin.users.status.${r.owner.status}`) })}
                  {' · '}
                  <span className={r.owner.upheldReports + 1 >= data.reportThreshold ? 'font-semibold text-danger' : 'text-stone'}>
                    {t('admin.reports.upheldCount', { count: r.owner.upheldReports, threshold: data.reportThreshold })}
                  </span>
                </p>
              )}
              {r.status === 'open' && (
                <DecisionForm
                  actions={reportActions(r.targetType).map((a) => ({ key: a, label: t(`admin.actions.${a}`), variant: DANGER.includes(a) ? 'danger' : 'primary' }))}
                  onDecide={(action, reason) => decide(r, action, reason)}
                />
              )}
              {r.status === 'upheld' && r.action === 'hide' && r.content?.hidden && (
                <DecisionForm actions={[{ key: 'restore', label: t('admin.actions.restore') }]} onDecide={(_, reason) => restore(r, reason)} />
              )}
            </li>
          ))}
        </ul>
      )}
      {status === 'ready' && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />}
    </AdminPage>
  );
}
