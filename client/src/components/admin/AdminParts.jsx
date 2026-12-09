// Small pieces shared by the admin pages (Module 9): page header, filter buttons,
// page switcher and the decision form. Every decision carries a reason, which the
// server writes to the action log (FR-9.6).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { reasonError } from '../../utils/admin.js';
import Button from '../ui/Button.jsx';
import TextAreaField from '../ui/TextAreaField.jsx';
import Alert from '../ui/Alert.jsx';

// One message for a failed admin action. 409 means someone (or an earlier click)
// already changed the item, so the admin should reload.
export function adminErrorText(err, t) {
  const { key, status, fields } = describeError(err);
  const field = fields.reason || fields.note || fields.targetId || fields.weights;
  if (field) return field;
  if (key) return t(key);
  return t(status === 409 ? 'admin.errors.conflict' : 'jobs.actionFailed');
}

export function AdminHeader({ title, text, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl font-semibold text-ink">{title}</h1>
        {text && <p className="max-w-2xl text-base text-stone">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function AdminPage({ children }) {
  return <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 py-10 lg:px-8">{children}</div>;
}

// A row of buttons that choose one value, for example the report status.
export function FilterButtons({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${value === o.value ? 'bg-forest text-white' : 'bg-card text-ink ring-1 ring-inset ring-line-strong hover:bg-sunken'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, pageSize, total, onChange }) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label={t('search.page.pages')} className="flex items-center justify-center gap-3">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t('search.page.previous')}</Button>
      <span className="ltr-nums text-sm text-stone">{t('admin.pageOf', { page, pages })}</span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>{t('search.page.next')}</Button>
    </nav>
  );
}

export function EmptyBox({ children }) {
  return <p className="rounded-lg border border-line bg-card p-6 text-stone">{children}</p>;
}

// Buttons for the possible actions; choosing one opens a reason box, then "Confirm".
//   actions:   [{ key, label, variant?, reasonOptional? }]
//   onDecide:  async (action, reason) => message to show, or throws
export function DecisionForm({ actions, onDecide, reasonLabel }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!actions.length) return null;
  const action = actions.find((a) => a.key === chosen);

  async function confirm(e) {
    e.preventDefault();
    const problem = reasonError(reason, { required: !action.reasonOptional });
    if (problem) {
      setError(t(problem));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onDecide(action.key, reason.trim());
      setChosen(null);
      setReason('');
    } catch (err) {
      setError(adminErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button key={a.key} variant={chosen === a.key ? (a.variant ?? 'primary') : 'secondary'} aria-pressed={chosen === a.key}
            onClick={() => { setChosen(chosen === a.key ? null : a.key); setError(null); }}>
            {a.label}
          </Button>
        ))}
      </div>
      {action && (
        <form noValidate onSubmit={confirm} className="flex flex-col gap-3 rounded-md border border-line bg-sunken p-4">
          <TextAreaField label={`${reasonLabel ?? t('admin.reason')}${action.reasonOptional ? ` ${t('admin.optional')}` : ''}`}
            rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} hint={t('admin.reasonHint')} />
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex gap-2">
            <Button type="submit" variant={action.variant ?? 'primary'} disabled={busy}>{t('admin.confirm', { action: action.label })}</Button>
            <Button variant="ghost" onClick={() => setChosen(null)}>{t('report.cancel')}</Button>
          </div>
        </form>
      )}
    </div>
  );
}
