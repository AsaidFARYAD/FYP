// Provider card (UI-3): name, photo, verified badge, rating, distance and availability.
// `provider` has the shape of a search result (GET /api/search/providers).
// "Why" is the ranker's reason, only on the home page samples until Increment 4.
// No phone number is shown (SEC-6).
import { useTranslation } from 'react-i18next';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import Rating from '../ui/Rating.jsx';
import { categoryName, formatDistance, formatPrice } from '../../utils/format.js';

// When there is no photo, show the first letter of the name.
export function ProviderPhoto({ photo, name, className }) {
  if (photo) return <img src={photo} alt="" loading="lazy" className={`object-cover ${className}`} />;
  return (
    <span aria-hidden="true" className={`grid place-items-center bg-forest-tint font-display text-5xl font-semibold text-forest ${className}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function AvailabilityBadge({ availability }) {
  const { t } = useTranslation();
  if (availability === 'available') return <Badge tone="available">{t('providers.available')}</Badge>;
  if (availability === 'busy') return <Badge tone="busy">{t('providers.busy')}</Badge>;
  return <Badge tone="neutral">{t('providers.off')}</Badge>;
}

export default function ProviderCard({ provider }) {
  const { t, i18n } = useTranslation();
  const { id, name, profilePhoto, verified, ratingAvg, ratingCount, distanceKm, availability, categories, visitCharge, area, reasonKey } = provider;
  const services = categories.map((c) => categoryName(c, i18n.language)).join(', ');
  const href = id.startsWith('sample-') ? undefined : `/providers/${id}`; // samples have no page

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-line bg-card p-2.5 sm:flex-row sm:items-center sm:gap-5">
      <ProviderPhoto photo={profilePhoto} name={name} className="aspect-[16/10] w-full rounded-md sm:aspect-auto sm:size-44" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-2 sm:px-0">
        <h3 className="flex items-center gap-1.5 font-display text-2xl font-semibold leading-tight text-ink">
          <span className="truncate">{name}</span>
          {verified && <Icon name="verified" size={19} className="text-forest" label={t('providers.verified')} />}
        </h3>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone">
          {ratingCount > 0 ? <Rating score={ratingAvg} count={ratingCount} /> : <span>{t('providers.noReviews')}</span>}
          <span aria-hidden="true">·</span>
          <span>{services}</span>
          {distanceKm != null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="ltr-nums">{formatDistance(distanceKm)}</span>
            </>
          )}
        </p>
        {area && <p className="flex items-center gap-1 text-sm text-stone"><Icon name="pin" size={15} />{area}</p>}
        <div className="flex flex-wrap gap-1.5">
          {verified ? <Badge tone="verified">{t('providers.verified')}</Badge> : <Badge tone="neutral">{t('providers.notVerified')}</Badge>}
          <AvailabilityBadge availability={availability} />
        </div>
        {reasonKey && (
          <p className="flex items-start gap-1.5 text-sm text-ink/80">
            <Icon name="sparkle" size={16} className="mt-0.5 text-saffron" />
            {t('providers.why', { reason: t(`reasons.${reasonKey}`) })}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-2 pb-2 sm:flex-col sm:items-end sm:px-3 sm:pb-0">
        {visitCharge != null ? (
          <p className="flex flex-col sm:items-end">
            <span className="ltr-nums text-lg font-bold text-ink">{formatPrice(visitCharge)}</span>
            <span className="text-sm text-stone">{t('providers.visitCharge')}</span>
          </p>
        ) : <span />}
        {href && <Button variant="secondary" to={href}>{t('providers.viewProfile')}</Button>}
      </div>
    </article>
  );
}
