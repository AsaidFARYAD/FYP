// FR-8.3: after hiring, the customer and the hired provider exchange messages about
// the job. New messages are fetched when the box is opened and after sending; there
// is no live updating (polling or sockets are not in the SDD).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchMessages, sendMessage } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDateTime } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Section from '../ui/Section.jsx';

export default function JobMessages({ jobId, unread = 0 }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(unread > 0);

  return (
    <Section title={t('messages.title')} text={t('messages.text')}>
      {!open ? (
        <Button variant="secondary" className="self-start" onClick={() => setOpen(true)}>
          {unread > 0 ? t('messages.openUnread', { count: unread }) : t('messages.open')}
        </Button>
      ) : (
        <MessageBox jobId={jobId} />
      )}
    </Section>
  );
}

function MessageBox({ jobId }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const { status, data, reload, setData } = useLoad(() => fetchMessages(jobId), [jobId]);

  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(false);
    try {
      const message = await sendMessage(jobId, text.trim());
      setData({ ...data, messages: [...data.messages, message] });
      setText('');
    } catch {
      setError(true);
      reload();
    } finally {
      setBusy(false);
    }
  }

  if (status === 'loading') return <p className="text-sm text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <p className="text-sm text-danger">{t('auth.errors.network')}</p>;

  return (
    <div className="flex flex-col gap-3">
      {data.messages.length === 0 && <p className="text-sm text-stone">{t('messages.none')}</p>}
      <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {data.messages.map((m) => (
          <li key={m.id} className={`max-w-[85%] rounded-lg px-3 py-2 ${m.mine ? 'self-end bg-forest-tint' : 'self-start bg-sunken'}`}>
            <p className="whitespace-pre-line text-base text-ink">{m.text}</p>
            <p className="ltr-nums text-xs text-stone">{m.mine ? t('messages.you') : t('messages.them')} · {formatDateTime(m.sentAt)}</p>
          </li>
        ))}
      </ul>
      {data.canSend ? (
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label htmlFor={`message-${jobId}`} className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-semibold text-ink">{t('messages.write')}</span>
            <textarea id={`message-${jobId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2}
              className="rounded-md border border-line-strong bg-card px-3 py-2 text-base text-ink focus:border-forest focus:outline-none" />
          </label>
          <Button type="submit" disabled={busy || !text.trim()}>{t('messages.send')}</Button>
        </form>
      ) : (
        <p className="text-sm text-stone">{t('messages.closed')}</p>
      )}
      {error && <p className="text-sm text-danger">{t('messages.failed')}</p>}
      <Button variant="ghost" className="self-start" onClick={reload}>{t('messages.refresh')}</Button>
    </div>
  );
}
