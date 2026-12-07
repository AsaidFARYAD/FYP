// An offer on a job (FR-3.2, FR-3.3): compared by price, time, rating and distance.
// "Accept" hires the provider; there is no payment step (payment is out of scope).
import { useTranslation } from 'react-i18next';
import { Clock, MapPin, BadgeCheck } from 'lucide-react';
import { Card, Avatar, Rating, Button } from '../ui/index.js';
import { OfferStatusBadge } from './JobStatusBadge.jsx';
import { formatPrice, formatDistance } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export function OfferCard({ offer, onAccept, canAccept = false, className }) {
  const { t } = useTranslation();
  const { provider, price, estimatedTime, message, status } = offer;

  return (
    <Card className={cn('p-5', status === 'accepted' && 'border-success-600 ring-2 ring-success-50', className)}>
      <div className="flex items-start gap-3">
        <Avatar name={provider.name} src={provider.photo} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-bold text-ink">{provider.name}</h3>
            {provider.verified && <BadgeCheck className="size-4.5 shrink-0 text-brand-600" aria-label={t('common.verified')} />}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm">
            <Rating value={provider.rating} count={provider.reviewCount} />
            {provider.distanceKm !== undefined && (
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <MapPin className="size-3.5" aria-hidden /><span className="ltr-nums">{formatDistance(provider.distanceKm)}</span>
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl bg-brand-50 px-4 py-2.5">
        <p className="text-xl font-extrabold text-brand-900 ltr-nums">{formatPrice(price)}</p>
        <p className="inline-flex items-center gap-1 text-sm text-ink-muted"><Clock className="size-3.5" aria-hidden />{estimatedTime}</p>
      </div>
      {message && <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-sm text-ink-muted">“{message}”</p>}
      <div className="mt-4 flex items-center justify-between gap-3">
        <OfferStatusBadge status={status} />
        {canAccept && status === 'pending' && (
          <Button size="sm" onClick={() => onAccept?.(offer)}>{t('common.acceptOffer')}</Button>
        )}
      </div>
    </Card>
  );
}
