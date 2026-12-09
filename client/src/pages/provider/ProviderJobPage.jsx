// The provider's view of one job (FR-3.2, FR-3.4, FR-4.3, UC-07, UC-09):
// send or edit an offer, answer a direct request, then start, complete or cancel.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { answerDirectRequest, changeJobStatus, fetchJob, fetchOffers, sendOffer } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDateTime, formatPrice } from '../../utils/format.js';
import { MAX_RUPEES, validateOffer } from '../../utils/jobValidation.js';
import { ContactCard, JobDetails, PageMessage, StatusHistory } from '../../components/jobs/JobParts.jsx';
import JobMessages from '../../components/jobs/JobMessages.jsx';
import CancelJobForm from '../../components/jobs/CancelJobForm.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Section from '../../components/ui/Section.jsx';
import TextField from '../../components/ui/TextField.jsx';
import TextAreaField from '../../components/ui/TextAreaField.jsx';


// The provider's own offer on this job, or null. The server answers 404 when there is none.
const fetchMyOffer = (jobId) => fetchOffers(jobId).then((offers) => offers[0] ?? null).catch((err) => {
  if (err.response?.status === 404) return null;
  throw err;
});


// BR-7: one offer per job, editable until any offer is accepted.
function OfferForm({ jobId, offer, onSaved }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    price: offer ? String(offer.price) : '', estimatedTime: offer?.estimatedTime ?? '', message: offer?.message ?? '',
  });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const found = validateOffer(form);
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const saved = await sendOffer(jobId, { price: Number(form.price), estimatedTime: form.estimatedTime.trim(), message: form.message.trim() || undefined });
      onSaved(saved);
      setResult({ tone: 'success', text: t(offer ? 'offerForm.updated' : 'offerForm.sent') });
    } catch (err) {
      const { key, status } = describeError(err);
      const byStatus = { 403: 'offerForm.errors.notAllowed', 409: 'offerForm.errors.closed' };
      setResult({ tone: 'error', text: t(key ?? byStatus[status] ?? 'jobs.actionFailed') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title={t(offer ? 'offerForm.editTitle' : 'offerForm.title')} text={t('offerForm.text')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {result && <Alert tone={result.tone}>{result.text}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t('offerForm.price')} type="number" min="0" ltr required value={form.price} onChange={set('price')} error={errors.price && t(errors.price)} />
          <TextField label={t('offerForm.time')} required value={form.estimatedTime} onChange={set('estimatedTime')} maxLength={50} placeholder={t('offerForm.timePlaceholder')} error={errors.estimatedTime && t(errors.estimatedTime)} />
        </div>
        <TextAreaField label={t('offerForm.message')} value={form.message} onChange={set('message')} maxLength={300} rows={3} error={errors.message && t(errors.message)} />
        <Button type="submit" disabled={busy} className="self-start">{busy ? t('auth.working') : t(offer ? 'offerForm.update' : 'offerForm.send')}</Button>
      </form>
    </Section>
  );
}

// FR-4.3: the provider marks the job done and enters the final agreed price.
function CompleteForm({ jobId, onDone }) {
  const { t } = useTranslation();
  const [price, setPrice] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const n = Number(price);
    if (price === '' || !Number.isInteger(n) || n < 0 || n > MAX_RUPEES) return setError(t('offerForm.errors.price'));
    setBusy(true);
    setError(null);
    try {
      onDone(await changeJobStatus(jobId, { action: 'complete', finalPrice: n }));
    } catch (err) {
      setError(t(describeError(err).key ?? 'jobs.actionFailed'));
      setBusy(false);
    }
  }

  return (
    <Section title={t('providerJob.completeTitle')} text={t('providerJob.completeText')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-wrap items-start gap-3">
        <TextField label={t('jobs.finalPrice')} type="number" min="0" ltr required value={price} onChange={(e) => setPrice(e.target.value)} error={error} className="w-56" />
        <Button type="submit" disabled={busy} className="mt-7">{busy ? t('auth.working') : t('providerJob.complete')}</Button>
      </form>
    </Section>
  );
}

export default function ProviderJobPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const job = useLoad(() => fetchJob(id), [id]);
  const myOffer = useLoad(() => fetchMyOffer(id), [id]);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (job.status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (job.status === 'error') {
    return (
      <PageMessage title={t(job.error.status === 404 || job.error.status === 400 ? 'jobs.missing' : 'auth.errors.network')}>
        <Button variant="secondary" to="/provider">{t('nav.dashboard')}</Button>
      </PageMessage>
    );
  }

  const j = job.data;
  const isParty = Array.isArray(j.statusHistory); // hired for this job (the server sends history only to parties)
  const offer = myOffer.data;

  const update = (next, message) => {
    job.setData(next);
    setNotice(message ?? null);
    setError(null);
  };

  async function run(action, message) {
    setBusy(true);
    setError(null);
    try {
      if (action === 'start') update(await changeJobStatus(j.id, { action: 'start' }), message);
      else {
        const result = await answerDirectRequest(j.id, action);
        // After declining, the job is no longer visible to this provider.
        if (action === 'decline') navigate('/provider/requests', { state: { notice: message } });
        else update(result.job, message);
      }
    } catch (err) {
      setError(t(describeError(err).status === 409 ? 'providerJob.tooLate' : 'jobs.actionFailed'));
      job.reload();
    } finally {
      setBusy(false);
    }
  }

  const canOffer = !isParty && j.status === 'Open' && j.visibility === 'public' && (!offer || offer.status === 'pending');

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 py-10 lg:px-8">
      <Link to="/provider" className="self-start text-sm font-semibold text-forest underline">{t('providerJob.back')}</Link>
      {notice && <Alert tone="success">{t(notice)}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <JobDetails job={j} />
      {isParty && <ContactCard name={j.customer?.name} phone={j.customer?.phone} />}

      {j.directRequest && j.status === 'Open' && (
        <Section title={t('providerJob.directTitle')} text={t('providerJob.directText', { time: formatDateTime(j.directRequest.requestedAt) })}>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => run('accept', 'providerJob.accepted')}>{t('providerJob.accept')}</Button>
            <Button variant="secondary" disabled={busy} onClick={() => run('decline', 'providerJob.declined')}>{t('providerJob.decline')}</Button>
          </div>
        </Section>
      )}

      {canOffer && myOffer.status !== 'loading' && (
        <OfferForm jobId={j.id} offer={offer} onSaved={(saved) => myOffer.setData(saved)} />
      )}
      {!isParty && offer && offer.status !== 'pending' && (
        <Alert tone="info">{t(`offers.status.${offer.status}`)} · {formatPrice(offer.price)}</Alert>
      )}

      {isParty && j.status === 'Assigned' && (
        <Section title={t('providerJob.startTitle')} text={t('providerJob.startText')}>
          <Button className="self-start" disabled={busy} onClick={() => run('start', 'providerJob.started')}>{t('providerJob.start')}</Button>
        </Section>
      )}
      {isParty && j.status === 'InProgress' && <CompleteForm jobId={j.id} onDone={(next) => update(next, 'providerJob.completed')} />}
      {isParty && j.status === 'Completed' && <Alert tone="info">{t(j.confirmedAt ? 'providerJob.confirmed' : 'providerJob.waitingConfirm')}</Alert>}
      {isParty && j.status === 'Cancelled' && j.cancellation && (
        <Alert tone="info">{t(`jobs.cancelledBy.${j.cancellation.by}`)}: {j.cancellation.reason}</Alert>
      )}
      {isParty && j.status === 'Assigned' && (
        <CancelJobForm jobId={j.id} warning={t('providerJob.cancelWarning')} onDone={(next) => update(next, 'jobs.cancel.done')} />
      )}

      {isParty && <JobMessages jobId={j.id} unread={j.unreadMessages} />}
      {isParty && <StatusHistory history={j.statusHistory} />}
    </div>
  );
}
