// Provider card (UI-3): name, photo, verified badge, rating, distance and availability.
// "Why" is the ranker's reason (FR-4.4). No phone number is shown (SEC-6).
import { useTranslation } from 'react-i18next';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import Rating from '../ui/Rating.jsx';
import { categoryName, formatDistance, formatPrice } from '../../utils/format.js';

export default function ProviderCard({ provider }) {
  const { t, i18n } = useTranslation();
  const { id, name, photo, verified, rating, reviewCount, distanceKm, available, category, visitCharge, reasonKey } = provider;
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-line bg-card p-2.5 sm:flex-row sm:items-center sm:gap-5">
      <img src={photo} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-md object-cover sm:size-44 sm:aspect-auto" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-2 sm:px-0">
        <h3 className="flex items-center gap-1.5 font-display text-2xl font-semibold leading-tight text-ink">
          <span className="truncate">{name}</span>
          {verified && <Icon name="verified" size={19} className="text-forest" label={t('providers.verified')} />}
        </h3>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone">
          <Rating score={rating} count={reviewCount} />
          <span aria-hidden="true">·</span>
          <span>{categoryName(category, i18n.language)}</span>
          <span aria-hidden="true">·</span>
          <span className="ltr-nums">{formatDistance(distanceKm)}</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {verified && <Badge tone="verified">{t('providers.verified')}</Badge>}
          {available ? <Badge tone="available">{t('providers.available')}</Badge> : <Badge tone="busy">{t('providers.busy')}</Badge>}
        </div>
        {reasonKey && (
          <p className="flex items-start gap-1.5 text-sm text-ink/80">
            <Icon name="sparkle" size={16} className="mt-0.5 text-saffron" />
            {t('providers.why', { reason: t(`reasons.${reasonKey}`) })}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-2 pb-2 sm:flex-col sm:items-end sm:px-3 sm:pb-0">
        <p className="flex flex-col sm:items-end">
          <span className="ltr-nums text-lg font-bold text-ink">{formatPrice(visitCharge)}</span>
          <span className="text-sm text-stone">{t('providers.visitCharge')}</span>
        </p>
        <Button variant="secondary" to={`/providers/${id}`}>{t('providers.viewProfile')}</Button>
      </div>
    </article>
  );
}
