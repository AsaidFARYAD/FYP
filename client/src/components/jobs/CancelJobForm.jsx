// Cancel a job before work starts, with a reason (FR-3.7). Used by both parties.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { changeJobStatus } from '../../api/jobs.js';
import TextAreaField from '../ui/TextAreaField.jsx';
import Button from '../ui/Button.jsx';
import Section from '../ui/Section.jsx';

export default function CancelJobForm({ jobId, warning, onDone }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!reason.trim()) return setError(t('jobs.cancel.reasonRequired'));
    setBusy(true);
    setError(null);
    try {
      onDone(await changeJobStatus(jobId, { action: 'cancel', reason: reason.trim() }));
    } catch (err) {
      setError(t(describeError(err).key ?? 'jobs.actionFailed'));
      setBusy(false);
    }
  }

  if (!open) return <Button variant="ghost" className="self-start text-danger" onClick={() => setOpen(true)}>{t('jobs.cancel.open')}</Button>;
  return (
    <Section title={t('jobs.cancel.title')} text={warning} tone="danger">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <TextAreaField label={t('jobs.cancel.reason')} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} error={error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="danger" disabled={busy}>{busy ? t('auth.working') : t('jobs.cancel.confirm')}</Button>
          <Button variant="ghost" onClick={() => setOpen(false)}>{t('jobs.cancel.keep')}</Button>
        </div>
      </form>
    </Section>
  );
}
