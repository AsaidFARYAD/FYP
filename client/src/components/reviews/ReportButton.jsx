// FR-7.6: a member reports a review, provider profile, shop or job with a reason.
// The administrator reviews reports in Increment 6.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sendReport } from '../../api/reviews.js';
import { describeError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../ui/Button.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextAreaField from '../ui/TextAreaField.jsx';

export const REPORT_REASONS = ['fake', 'abusive', 'wrongInfo', 'fraud', 'other'];

export default function ReportButton({ targetType, targetId }) {
  const { t } = useTranslation();
  const { isSignedIn, role } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!isSignedIn || role === 'admin') return null;
  if (result === 'sent') return <p className="text-sm text-stone">{t('report.sent')}</p>;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      // The reason is stored in English so the administrator reads one language.
      await sendReport({ targetType, targetId, reason: t(`report.reasons.${reason}`, { lng: 'en' }), details: details.trim() || undefined });
      setResult('sent');
    } catch (err) {
      const { status } = describeError(err);
      setResult(status === 409 ? 'report.already' : status === 400 ? 'report.own' : 'jobs.actionFailed');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="min-h-10 self-start text-sm font-semibold text-stone underline hover:text-danger">{t('report.open')}</button>;
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-md border border-line bg-sunken p-4">
      <SelectField label={t('report.reason')} value={reason} onChange={(e) => setReason(e.target.value)}>
        {REPORT_REASONS.map((r) => <option key={r} value={r}>{t(`report.reasons.${r}`)}</option>)}
      </SelectField>
      <TextAreaField label={t('report.details')} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} />
      {result && <p className="text-sm text-danger">{t(result)}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="secondary" disabled={busy}>{t('report.send')}</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>{t('report.cancel')}</Button>
      </div>
    </form>
  );
}
