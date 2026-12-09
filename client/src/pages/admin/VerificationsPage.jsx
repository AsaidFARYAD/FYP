// Provider verification queue (FR-9.1, Figure 4.14, UC-13). The administrator opens the
// CNIC pictures, then approves or rejects with a note the provider will read.
// The pictures are loaded with the admin token and never get a public address (SEC-5).
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchVerifications, fetchCnicUrl, decideVerification } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDate } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import {
  AdminHeader, AdminPage, DecisionForm, EmptyBox, Pager,
} from '../../components/admin/AdminParts.jsx';

function CnicPictures({ profileId }) {
  const { t } = useTranslation();
  const [urls, setUrls] = useState(null);
  const [failed, setFailed] = useState(false);

  // Free the temporary picture addresses when the card closes.
  useEffect(() => () => urls && Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), [urls]);

  async function show() {
    setFailed(false);
    try {
      const [front, back] = await Promise.all([fetchCnicUrl(profileId, 'front'), fetchCnicUrl(profileId, 'back')]);
      setUrls({ front, back });
    } catch {
      setFailed(true);
    }
  }

  if (!urls) {
    return (
      <div className="flex flex-col gap-2">
        <Button variant="secondary" icon="verified" className="self-start" onClick={show}>{t('admin.verifications.showCnic')}</Button>
        {failed && <Alert tone="error">{t('admin.verifications.cnicFailed')}</Alert>}
      </div>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {['front', 'back'].map((side) => (
        <figure key={side} className="flex flex-col gap-1">
          <a href={urls[side]} target="_blank" rel="noreferrer">
            <img src={urls[side]} alt={t(`admin.verifications.${side}`)} className="max-h-64 w-full rounded-md border border-line bg-sunken object-contain" />
          </a>
          <figcaption className="text-sm text-stone">{t(`admin.verifications.${side}`)}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function VerificationsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const { status, data, reload } = useLoad(() => fetchVerifications(page), [page]);
  const [message, setMessage] = useState(null);

  async function decide(provider, action, note) {
    const result = await decideVerification(provider.profileId, action, note);
    setMessage(t(result.status === 'verified' ? 'admin.verifications.approved' : 'admin.verifications.rejected', { name: provider.name }));
    reload();
  }

  return (
    <AdminPage>
      <AdminHeader title={t('admin.verifications.title')} text={t('admin.verifications.text')} />
      {message && <Alert tone="success">{message}</Alert>}
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && data.providers.length === 0 && <EmptyBox>{t('admin.verifications.none')}</EmptyBox>}
      {status === 'ready' && (
        <ul className="flex flex-col gap-4">
          {data.providers.map((p) => (
            <li key={p.profileId} className="flex flex-col gap-4 rounded-lg border border-line bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-semibold text-ink">{p.name}</h2>
                  <p className="text-sm text-stone">{p.area} · <span dir="ltr" className="ltr-nums">{p.phone}</span> · <span dir="ltr">{p.email}</span></p>
                  <p className="text-sm text-ink">{p.services.join(', ') || '–'}{p.experienceYears != null && ` · ${t('admin.verifications.experience', { years: p.experienceYears })}`}</p>
                  {p.skills.length > 0 && <p className="text-sm text-stone">{p.skills.join(', ')}</p>}
                </div>
                <p className="ltr-nums text-sm text-stone">{t('admin.verifications.sent', { date: formatDate(p.submittedAt) })}</p>
              </div>
              {!p.emailVerified && <Alert tone="info">{t('admin.verifications.emailNotVerified')}</Alert>}
              <CnicPictures profileId={p.profileId} />
              <DecisionForm
                reasonLabel={t('admin.verifications.note')}
                actions={[
                  { key: 'approve', label: t('admin.actions.approve'), reasonOptional: true },
                  { key: 'reject', label: t('admin.actions.reject'), variant: 'danger' },
                ]}
                onDecide={(action, note) => decide(p, action, note)}
              />
            </li>
          ))}
        </ul>
      )}
      {status === 'ready' && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />}
    </AdminPage>
  );
}
