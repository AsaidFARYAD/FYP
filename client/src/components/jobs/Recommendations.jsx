// Recommended providers for an open job (FR-6.3, FR-6.4, FR-6.7, D-54).
// Each card says why it was recommended, using the factors the server sends, so the
// reason reads correctly in English, Urdu and Hindi (AI-4).
// For a direct job with nobody asked, each card can receive the request (FR-3.4, D-46).
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { fetchRecommendations, sendDirectRequest } from '../../api/jobs.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDistance, formatPrice } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Rating from '../ui/Rating.jsx';

// One factor of the matching score as words, e.g. "4.6 rating" or "1.2 km away".
export function reasonText(t, { factor, value }) {
  switch (factor) {
    case 'skill': return t(value === 'exact' ? 'recommend.reason.skillExact' : 'recommend.reason.skillRelated');
    case 'distance': return t('jobs.away', { distance: formatDistance(value) });
    case 'rating': return t('recommend.reason.rating', { rating: value });
    case 'reliability': return t('recommend.reason.reliability', { percent: value });
    case 'availability': return t(value === 'available' ? 'recommend.reason.available' : 'recommend.reason.busy');
    default: return '';
  }
}

function ProviderRow({ provider: p, canRequest, busy, onRequest }) {
  const { t } = useTranslation();
  const why = p.reasons.map((r) => reasonText(t, r)).filter(Boolean).join(t('recommend.separator'));
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Link to={`/providers/${p.profileId}`} className="text-lg font-semibold text-ink hover:text-forest">{p.name}</Link>
          <div className="flex flex-wrap items-center gap-2 text-sm text-stone">
            <Badge tone="verified">{t('providers.verified')}</Badge>
            {p.ratingCount > 0 ? <Rating score={p.ratingAvg} count={p.ratingCount} /> : <span>{t('providers.noReviews')}</span>}
            {p.availability === 'busy' && <Badge>{t('providers.busy')}</Badge>}
          </div>
        </div>
        {p.visitCharge != null && (
          <p className="ltr-nums text-sm text-stone"><span className="text-lg font-semibold text-ink">{formatPrice(p.visitCharge)}</span> {t('providers.visitCharge')}</p>
        )}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone">
        <li className="ltr-nums">{t('jobs.away', { distance: formatDistance(p.distanceKm) })}</li>
        <li className="ltr-nums">{t('offers.completedJobs', { count: p.completedJobs })}</li>
        {p.relatedService && <li>{t('recommend.relatedService')}</li>}
      </ul>
      {why && <p className="text-sm text-forest">{t('providers.why', { reason: why })}</p>}
      {canRequest && (
        <Button className="self-start" disabled={busy} onClick={() => onRequest(p)}>{t('recommend.request')}</Button>
      )}
    </li>
  );
}

export default function Recommendations({ job, onRequested }) {
  const { t } = useTranslation();
  const { status, data } = useLoad(() => fetchRecommendations(job.id), [job.id]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const canRequest = job.visibility === 'direct' && !job.directRequest;

  async function request(provider) {
    if (!window.confirm(t('recommend.requestConfirm', { name: provider.name }))) return;
    setBusy(true);
    setError(null);
    try {
      onRequested(await sendDirectRequest(job.id, provider.profileId));
    } catch (err) {
      setError(t(describeError(err).key ?? 'jobs.actionFailed'));
      setBusy(false);
    }
  }

  if (status === 'loading') return <p className="text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <Alert tone="error">{t('auth.errors.network')}</Alert>;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-ink">{t('recommend.title')}</h2>
        <p className="text-sm text-stone">{t(canRequest ? 'recommend.introDirect' : 'recommend.introPublic')}</p>
        {data.rankedBy === 'fallback' && <p className="text-sm text-stone">{t('recommend.fallback')}</p>}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {data.providers.length === 0 ? (
        <p className="rounded-lg border border-line bg-card p-5 text-stone">{t('recommend.none')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.providers.map((p) => (
            <ProviderRow key={p.profileId} provider={p} canRequest={canRequest} busy={busy} onRequest={request} />
          ))}
        </ul>
      )}
    </section>
  );
}
