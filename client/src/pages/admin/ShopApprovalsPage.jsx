// Shop approval (FR-9.2, Figure 4.17). New and edited shops wait here as Pending; an
// approved shop can be suspended (hidden from the public) and later restored.
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchAdminShops, decideShop } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDate } from '../../utils/format.js';
import { shopActions, NOTE_NEEDED } from '../../utils/admin.js';
import { DAYS } from '../../utils/shops.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import { ShopLogo } from '../../components/shops/ShopParts.jsx';
import {
  AdminHeader, AdminPage, DecisionForm, EmptyBox, FilterButtons, Pager,
} from '../../components/admin/AdminParts.jsx';

const STATUSES = ['pending', 'approved', 'suspended', 'rejected'];

function Timings({ timings }) {
  const { t } = useTranslation();
  const byDay = new Map(timings.map((d) => [d.day, d]));
  return (
    <p className="ltr-nums text-sm text-stone">
      {DAYS.map((day) => {
        const d = byDay.get(day);
        return `${t(`shopForm.days.${day}`)} ${d ? `${d.open}–${d.close}` : t('admin.shops.closed')}`;
      }).join(' · ')}
    </p>
  );
}

export default function ShopApprovalsPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const { status, data, reload } = useLoad(() => fetchAdminShops(filter, page), [filter, page]);
  const [message, setMessage] = useState(null);

  async function decide(shop, action, note) {
    await decideShop(shop.id, action, note);
    setMessage(t(`admin.shops.done.${action}`, { name: shop.name }));
    reload();
  }

  return (
    <AdminPage>
      <AdminHeader title={t('admin.shops.title')} text={t('admin.shops.text')} />
      <FilterButtons label={t('admin.filterStatus')} value={filter}
        options={STATUSES.map((s) => ({ value: s, label: t(`shopForm.status.${s}`) }))}
        onChange={(v) => { setFilter(v); setPage(1); setMessage(null); }} />
      {message && <Alert tone="success">{message}</Alert>}
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && data.shops.length === 0 && <EmptyBox>{t('admin.shops.none')}</EmptyBox>}
      {status === 'ready' && (
        <ul className="flex flex-col gap-4">
          {data.shops.map((s) => (
            <li key={s.id} className="flex flex-col gap-4 rounded-lg border border-line bg-card p-5">
              <div className="flex flex-wrap items-start gap-4">
                <ShopLogo logo={s.logo} name={s.name} className="size-16 shrink-0 rounded-md" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold text-ink">
                      {s.status === 'approved' ? <Link to={`/shops/${s.id}`} className="hover:underline">{s.name}</Link> : s.name}
                    </h2>
                    <Badge tone={s.status === 'approved' ? 'available' : s.status === 'pending' ? 'busy' : 'neutral'}>{t(`shopForm.status.${s.status}`)}</Badge>
                  </div>
                  <p className="text-sm text-ink">{s.category?.name} · {s.address}</p>
                  {s.description && <p className="text-sm text-stone">{s.description}</p>}
                  <p className="text-sm text-stone">
                    {t('admin.shops.owner', { name: s.owner?.name ?? '–' })} · <span dir="ltr" className="ltr-nums">{s.phone}</span>
                    {s.whatsapp && <> · WhatsApp <span dir="ltr" className="ltr-nums">{s.whatsapp}</span></>}
                  </p>
                  <Timings timings={s.timings} />
                  {s.location && (
                    <a className="text-sm font-semibold text-forest hover:underline" target="_blank" rel="noreferrer"
                      href={`https://www.openstreetmap.org/?mlat=${s.location.lat}&mlon=${s.location.lng}#map=17/${s.location.lat}/${s.location.lng}`}>
                      {t('admin.shops.openMap')}
                    </a>
                  )}
                  {s.reviewNote && <p className="text-sm text-danger">{t('admin.shops.note', { note: s.reviewNote })}</p>}
                  <p className="ltr-nums text-sm text-stone">{t('admin.shops.changed', { date: formatDate(s.updatedAt) })}</p>
                </div>
              </div>
              {s.photos.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {s.photos.map((src) => <li key={src}><img src={src} alt="" className="size-24 rounded-md border border-line object-cover" /></li>)}
                </ul>
              )}
              <DecisionForm
                reasonLabel={t('admin.shops.noteLabel')}
                actions={shopActions(s.status).map((a) => ({
                  key: a, label: t(`admin.actions.${a}`), variant: NOTE_NEEDED.includes(a) ? 'danger' : 'primary', reasonOptional: !NOTE_NEEDED.includes(a),
                }))}
                onDecide={(action, note) => decide(s, action, note)}
              />
            </li>
          ))}
        </ul>
      )}
      {status === 'ready' && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />}
    </AdminPage>
  );
}
