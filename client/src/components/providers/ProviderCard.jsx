// Provider card (UI-3): name, photo, verified badge, rating, distance and availability.
// The phone number is never shown here; it is shared only after hiring (SEC-6).
import { useTranslation } from 'react-i18next';
import { BadgeCheck, MapPin, Sparkles } from 'lucide-react';
import { Card, Avatar, Rating, Badge, Button } from '../ui/index.js';
import { formatDistance, formatPrice } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const AVAILABILITY_TONE = { available: 'success', busy: 'warning', off: 'neutral' };

export function AvailabilityBadge({ value }) {
  const { t } = useTranslation();
  return <Badge tone={AVAILABILITY_TONE[value] ?? 'neutral'} dot>{t(`availability.${value}`)}</Badge>;
}

export function VerifiedBadge({ verified }) {
  const { t } = useTranslation();
  return verified ? (
    <Badge tone="brand" icon={BadgeCheck}>{t('common.verified')}</Badge>
  ) : (
    <Badge tone="neutral">{t('common.notVerified')}</Badge>
  );
}

export function ProviderCard({ provider, compact = false, className }) {
  const { t } = useTranslation();
  const { id, name, photo, category, verified, rating, reviewCount, distanceKm, availability, visitCharge, reason } = provider;

  return (
    <Card interactive className={cn('flex flex-col p-5', className)}>
      <div className="flex items-start gap-4">
        <Avatar name={name} src={photo} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-bold text-ink">{name}</h3>
            {verified && <BadgeCheck className="size-5 shrink-0 text-brand-600" aria-label={t('common.verified')} />}
          </div>
          <p className="truncate text-sm text-ink-muted">{category}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <Rating value={rating} count={reviewCount} />
            {distanceKm !== undefined && (
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <MapPin className="size-4" aria-hidden /><span className="ltr-nums">{formatDistance(distanceKm)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <AvailabilityBadge value={availability} />
        <VerifiedBadge verified={verified} />
        {visitCharge !== undefined && (
          <span className="ms-auto text-sm font-semibold text-ink">
            <span className="ltr-nums">{formatPrice(visitCharge)}</span>
            <span className="font-normal text-ink-muted"> / {t('common.visit')}</span>
          </span>
        )}
      </div>

      {reason && !compact && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-900">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
          <span><span className="font-semibold">{t('common.why')}:</span> {reason}</span>
        </p>
      )}

      {!compact && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" to={`/providers/${id}`}>{t('common.viewProfile')}</Button>
          <Button size="sm" to={`/jobs/new?provider=${id}`} disabled={availability === 'off'}>{t('common.requestJob')}</Button>
        </div>
      )}
    </Card>
  );
}
