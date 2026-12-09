// Members and account control (FR-9.3, D-71, D-72). Search by name, email or phone,
// filter by role and status, then warn, suspend, block or reinstate with a reason.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchUsers, userAction } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDate } from '../../utils/format.js';
import { accountActions } from '../../utils/admin.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import TextField from '../../components/ui/TextField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import {
  AdminHeader, AdminPage, DecisionForm, EmptyBox, Pager,
} from '../../components/admin/AdminParts.jsx';

const ROLES = ['user', 'provider', 'shop_owner', 'admin'];
const STATUSES = ['active', 'suspended', 'blocked'];
const DANGER = ['suspend', 'block'];

export default function MembersPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ q: '', role: '', status: '' });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const { status, data, reload } = useLoad(() => fetchUsers({ ...applied, q: applied.q.trim(), page }), [applied, page]);
  const [message, setMessage] = useState(null);

  function search(e) {
    e.preventDefault();
    setApplied(filters);
    setPage(1);
    setMessage(null);
  }

  async function act(user, action, reason) {
    await userAction(user.id, action, reason);
    setMessage(t(`admin.users.done.${action}`, { name: user.name }));
    reload();
  }

  return (
    <AdminPage>
      <AdminHeader title={t('admin.users.title')} text={t('admin.users.text')} />
      <form onSubmit={search} className="grid gap-3 rounded-lg border border-line bg-card p-4 sm:grid-cols-[1fr_12rem_12rem_auto] sm:items-end">
        <TextField label={t('admin.users.search')} value={filters.q} maxLength={60} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} />
        <SelectField label={t('admin.users.role')} value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}>
          <option value="">{t('search.page.any')}</option>
          {ROLES.map((r) => <option key={r} value={r}>{t(`auth.roles.${r}`)}</option>)}
        </SelectField>
        <SelectField label={t('admin.filterStatus')} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">{t('search.page.any')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`admin.users.status.${s}`)}</option>)}
        </SelectField>
        <Button type="submit" size="lg" icon="search">{t('admin.users.find')}</Button>
      </form>
      {message && <Alert tone="success">{message}</Alert>}
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && (
        <>
          <p className="ltr-nums text-sm text-stone">{t('admin.users.found', { count: data.total })}</p>
          {data.users.length === 0 && <EmptyBox>{t('admin.users.none')}</EmptyBox>}
          <ul className="flex flex-col gap-3">
            {data.users.map((u) => (
              <li key={u.id} className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <p className="font-semibold text-ink">{u.name} <span className="font-normal text-stone">· {t(`auth.roles.${u.role}`)}</span></p>
                    <p className="text-sm text-stone"><span dir="ltr">{u.email}</span> · <span dir="ltr" className="ltr-nums">{u.phone}</span> · {u.area}</p>
                    <p className="ltr-nums text-sm text-stone">{t('admin.users.joined', { date: formatDate(u.createdAt) })}{!u.emailVerified && ` · ${t('admin.users.emailNotVerified')}`}</p>
                  </div>
                  <Badge tone={u.status === 'active' ? 'available' : u.status === 'suspended' ? 'busy' : 'neutral'}>{t(`admin.users.status.${u.status}`)}</Badge>
                </div>
                <DecisionForm
                  actions={accountActions(u.status, u.role).map((a) => ({ key: a, label: t(`admin.actions.${a}`), variant: DANGER.includes(a) ? 'danger' : 'primary' }))}
                  onDecide={(action, reason) => act(u, action, reason)}
                />
              </li>
            ))}
          </ul>
          <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
        </>
      )}
    </AdminPage>
  );
}
