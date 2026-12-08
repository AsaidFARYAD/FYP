// In-app notifications with the unread ones marked (FR-8.1, D-37). The wording comes
// from the notification's type, so it follows the member's language; opening one
// marks it read and goes to its job.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notifications.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDateTime } from '../../utils/format.js';
import { PageMessage } from '../../components/jobs/JobParts.jsx';
import Button from '../../components/ui/Button.jsx';

export default function NotificationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { status, data, reload, setData } = useLoad(fetchNotifications, []);
  const [busy, setBusy] = useState(false);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <PageMessage title={t('auth.errors.network')}><Button onClick={reload}>{t('categories.retry')}</Button></PageMessage>;

  async function open(n) {
    if (!n.isRead) await markNotificationRead(n.id).catch(() => {});
    if (n.link) navigate(n.link);
    else reload();
  }

  async function readAll() {
    setBusy(true);
    await markAllNotificationsRead().catch(() => {});
    setData({ unreadCount: 0, notifications: data.notifications.map((n) => ({ ...n, isRead: true })) });
    setBusy(false);
    navigate('/notifications', { replace: true }); // refreshes the bell count
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('notifications.title')}</h1>
        {data.unreadCount > 0 && <Button variant="secondary" disabled={busy} onClick={readAll}>{t('notifications.readAll')}</Button>}
      </header>
      {data.notifications.length === 0 && <p className="rounded-lg border border-line bg-card p-6 text-stone">{t('notifications.none')}</p>}
      <ul className="flex flex-col gap-2">
        {data.notifications.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => open(n)}
              className={`flex w-full flex-col gap-1 rounded-lg border px-5 py-4 text-start transition-colors hover:border-forest ${n.isRead ? 'border-line bg-card' : 'border-forest/40 bg-forest-tint'}`}
            >
              <span className="flex items-center gap-2 font-semibold text-ink">
                {!n.isRead && <span className="size-2.5 rounded-full bg-forest" aria-label={t('notifications.unread')} />}
                {t(`notifications.types.${n.type}`, { defaultValue: n.title || n.message })}
              </span>
              <span className="ltr-nums text-sm text-stone">{formatDateTime(n.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
