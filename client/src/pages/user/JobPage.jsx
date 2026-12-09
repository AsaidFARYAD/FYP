// The customer's view of one job (FR-3.3 to FR-3.7, UC-08, UC-09):
// compare offers and hire, follow a direct request, confirm completion, cancel.
// While the job is open, recommended providers are shown (FR-6.3, FR-6.4).
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { acceptOffer, answerDirectRequest, changeJobStatus, fetchJob, fetchOffers } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDateTime, formatDistance, formatPrice } from '../../utils/format.js';
import { ContactCard, JobDetails, PageMessage, StatusHistory } from '../../components/jobs/JobParts.jsx';
import JobMessages from '../../components/jobs/JobMessages.jsx';
import ReviewForm from '../../components/reviews/ReviewForm.jsx';
import { fetchMyReview } from '../../api/reviews.js';
import CancelJobForm from '../../components/jobs/CancelJobForm.jsx';
import Recommendations from '../../components/jobs/Recommendations.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Rating from '../../components/ui/Rating.jsx';
import Section from '../../components/ui/Section.jsx';
import SelectField from '../../components/ui/SelectField.jsx';

// FR-3.3: compare by price, rating or distance.
const SORTS = {
  price: (a, b) => a.price - b.price,
  rating: (a, b) => b.provider.ratingAvg - a.provider.ratingAvg || a.price - b.price,
  distance: (a, b) => (a.provider.distanceKm ?? 999) - (b.provider.distanceKm ?? 999),
};

function OfferRow({ offer, canAccept, busy, onAccept }) {
  const { t } = useTranslation();
  const p = offer.provider;
  return (
    <li className={`flex flex-col gap-3 rounded-lg border bg-card p-5 ${offer.status === 'accepted' ? 'border-forest' : 'border-line'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Link to={`/providers/${p.profileId}`} className="text-lg font-semibold text-ink hover:text-forest">{p.name}</Link>
          <div className="flex flex-wrap items-center gap-2 text-sm text-stone">
            {p.verified ? <Badge tone="verified">{t('providers.verified')}</Badge> : <Badge>{t('providers.notVerified')}</Badge>}
            {p.ratingCount > 0 ? <Rating score={p.ratingAvg} count={p.ratingCount} /> : <span>{t('providers.noReviews')}</span>}
          </div>
        </div>
        <p className="ltr-nums text-2xl font-semibold text-forest">{formatPrice(offer.price)}</p>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone">
        <li>{t('offers.time')}: <span className="text-ink">{offer.estimatedTime}</span></li>
        {p.distanceKm != null && <li className="ltr-nums">{t('jobs.away', { distance: formatDistance(p.distanceKm) })}</li>}
        <li className="ltr-nums">{t('offers.completedJobs', { count: p.completedJobs })}</li>
        {p.reliability != null && <li className="ltr-nums">{t('offers.reliability', { percent: Math.round(p.reliability * 100) })}</li>}
      </ul>
      {offer.message && <p dir="auto" className="text-[15px] text-ink/90">{offer.message}</p>}
      {offer.status !== 'pending' && <p className="text-sm font-semibold text-stone">{t(`offers.status.${offer.status}`)}</p>}
      {canAccept && offer.status === 'pending' && (
        <Button className="self-start" disabled={busy} onClick={() => onAccept(offer)}>{t('offers.accept')}</Button>
      )}
    </li>
  );
}

function OffersSection({ job, onHired }) {
  const { t } = useTranslation();
  const { status, data: offers, reload } = useLoad(() => fetchOffers(job.id), [job.id, job.status, job.confirmedAt]); // reload after hiring and confirming, so counts are current
  const [sort, setSort] = useState('price');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const sorted = useMemo(() => (offers ? [...offers].sort(SORTS[sort]) : []), [offers, sort]);
  const canAccept = job.status === 'Open';

  async function accept(offer) {
    if (!window.confirm(t('offers.acceptConfirm', { name: offer.provider.name, price: formatPrice(offer.price) }))) return;
    setBusy(true);
    setError(null);
    try {
      onHired(await acceptOffer(offer.id));
    } catch (err) {
      setError(t(describeError(err).status === 409 ? 'offers.acceptConflict' : 'jobs.actionFailed'));
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">{t('offers.title', { count: offers?.length ?? 0 })}</h2>
        {offers?.length > 1 && (
          <SelectField label={t('offers.sortBy')} value={sort} onChange={(e) => setSort(e.target.value)} className="w-48">
            {Object.keys(SORTS).map((s) => <option key={s} value={s}>{t(`offers.sort.${s}`)}</option>)}
          </SelectField>
        )}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && offers.length === 0 && <p className="rounded-lg border border-line bg-card p-5 text-stone">{t('offers.none')}</p>}
      <ul className="flex flex-col gap-3">
        {sorted.map((o) => <OfferRow key={o.id} offer={o} canAccept={canAccept} busy={busy} onAccept={accept} />)}
      </ul>
    </section>
  );
}

// FR-3.4, D-39: a direct job waits for one provider; after a decline or time-out the
// customer asks someone else or makes the job public.
function DirectRequestBox({ job, onChanged }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function makePublic() {
    setBusy(true);
    try {
      onChanged((await answerDirectRequest(job.id, 'makePublic')).job);
    } catch (err) {
      setError(t(describeError(err).key ?? 'jobs.actionFailed'));
      setBusy(false);
    }
  }

  if (job.directRequest) {
    return (
      <Alert tone="info">
        {t('direct.waiting', { name: job.directRequest.providerName, time: formatDateTime(job.directRequest.requestedAt) })}
      </Alert>
    );
  }
  return (
    <Section title={t('direct.noneTitle')} text={t('direct.noneText')}>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" to="/search">{t('direct.chooseAnother')}</Button>
        <Button disabled={busy} onClick={makePublic}>{t('direct.makePublic')}</Button>
      </div>
      <p className="text-sm text-stone">{t('direct.chooseAnotherHint')}</p>
    </Section>
  );
}

const REVIEW_DAYS = 14; // BR-2, counted from confirmation (D-58)

// FR-7.1: the customer rates the hired provider once, within 14 days of confirmation,
// and may edit the review in that time.
function ProviderReview({ job }) {
  const { t } = useTranslation();
  const mine = useLoad(() => fetchMyReview({ jobId: job.id }), [job.id]);
  const [saved, setSaved] = useState(false);
  const open = Date.now() - new Date(job.confirmedAt).getTime() <= REVIEW_DAYS * 24 * 60 * 60 * 1000;
  if (mine.status !== 'ready') return null;
  if (!open) return mine.data ? <Alert tone="info">{t('reviews.yourRating', { count: mine.data.rating })}</Alert> : null;
  return (
    <>
      {saved && <Alert tone="success">{t('reviews.saved')}</Alert>}
      <ReviewForm key={mine.data?.id ?? 'new'} target={{ targetType: 'provider', jobId: job.id }} existing={mine.data}
        title={t(mine.data ? 'reviews.editTitle' : 'reviews.providerTitle', { name: job.provider?.name })}
        text={t('reviews.providerText', { days: REVIEW_DAYS })}
        onSaved={(review) => { mine.setData(review); setSaved(true); }} />
    </>
  );
}

export default function JobPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const location = useLocation();
  const { status, data: job, error, setData, reload } = useLoad(() => fetchJob(id), [id]);
  const [notice, setNotice] = useState(location.state?.notice ?? null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') {
    return (
      <PageMessage title={t(error.status === 404 || error.status === 400 ? 'jobs.missing' : 'auth.errors.network')}>
        <Button variant="secondary" to="/jobs">{t('myJobs.back')}</Button>
      </PageMessage>
    );
  }

  const update = (next, message) => {
    setData(next);
    setNotice(message ?? null);
    setActionError(null);
  };

  async function confirmDone() {
    setBusy(true);
    try {
      update(await changeJobStatus(job.id, { action: 'confirm' }), 'jobs.confirmed');
    } catch (err) {
      setActionError(t(describeError(err).key ?? 'jobs.actionFailed'));
      reload();
    } finally {
      setBusy(false);
    }
  }

  const waitingForConfirm = job.status === 'Completed' && !job.confirmedAt;
  const showOffers = job.visibility === 'public' || job.offerCount > 0;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 py-10 lg:px-8">
      <Link to="/jobs" className="self-start text-sm font-semibold text-forest underline">{t('myJobs.back')}</Link>
      {notice && <Alert tone="success">{t(notice)}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}
      {job.hidden && <Alert tone="error">{t('jobs.hiddenByAdmin')}</Alert>}

      <JobDetails job={job} />
      <ContactCard name={job.provider?.name} phone={job.provider?.phone} profileId={job.provider?.profileId} />

      {waitingForConfirm && (
        <Section title={t('jobs.confirmTitle')} text={t('jobs.confirmText', { price: formatPrice(job.finalPrice) })}>
          <Button className="self-start" disabled={busy} onClick={confirmDone}>{t('jobs.confirm')}</Button>
        </Section>
      )}
      {job.status === 'Cancelled' && job.cancellation && (
        <Alert tone="info">{t(`jobs.cancelledBy.${job.cancellation.by}`)}: {job.cancellation.reason}</Alert>
      )}
      {job.status === 'Completed' && job.confirmedAt && <ProviderReview job={job} />}
      {job.provider && <JobMessages jobId={job.id} unread={job.unreadMessages} />}

      {job.status === 'Open' && job.visibility === 'direct' && <DirectRequestBox job={job} onChanged={(next) => update(next, 'direct.madePublic')} />}
      {showOffers && <OffersSection job={job} onHired={(next) => update(next, 'offers.hired')} />}
      {job.status === 'Open' && !job.directRequest && (
        <Recommendations job={job} onRequested={(next) => update(next, 'postJob.directSent')} />
      )}

      {['Open', 'Assigned'].includes(job.status) && (
        <CancelJobForm jobId={job.id} onDone={(next) => update(next, 'jobs.cancel.done')} />
      )}
      <StatusHistory history={job.statusHistory} />
    </div>
  );
}
