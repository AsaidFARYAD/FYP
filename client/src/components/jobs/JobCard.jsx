// Job request card for the user's "My jobs" and the provider's matching requests (FR-3.8, FR-4.1).
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Wallet } from 'lucide-react';
import { Card, Button } from '../ui/index.js';
import { JobStatusBadge } from './JobStatusBadge.jsx';
import { formatDate, formatPriceRange, formatDistance } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export function JobCard({ job, action, className }) {
  const { t } = useTranslation();
  const { id, title, category, status, address, distanceKm, preferredAt, budgetMin, budgetMax, offerCount } = job;

  return (
    <Card interactive className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{category}</p>
          <h3 className="mt-1 line-clamp-2 font-bold text-ink">{title}</h3>
        </div>
        <JobStatusBadge status={status} />
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
        <li className="flex w-full min-w-0 items-center gap-2">
          <MapPin className="size-4 shrink-0" aria-hidden />
          <span className="truncate">
            {address}
            {distanceKm !== undefined && <span className="ltr-nums"> · {formatDistance(distanceKm)}</span>}
          </span>
        </li>
        {preferredAt && (
          <li className="flex items-center gap-2">
            <Calendar className="size-4 shrink-0" aria-hidden />
            <span className="ltr-nums">{formatDate(preferredAt)}</span>
          </li>
        )}
        <li className="flex items-center gap-2">
          <Wallet className="size-4 shrink-0" aria-hidden />
          <span className="ltr-nums whitespace-nowrap">
            {budgetMin != null || budgetMax != null ? formatPriceRange(budgetMin, budgetMax) : t('common.noBudget')}
          </span>
        </li>
      </ul>

      <div className="mt-4 flex items-center justify-between gap-3">
        {offerCount !== undefined ? (
          <span className="text-sm font-semibold text-brand-800">{t('common.offers', { count: offerCount })}</span>
        ) : <span />}
        {action ?? <Button variant="outline" size="sm" to={`/jobs/${id}`}>{t('common.details')}</Button>}
      </div>
    </Card>
  );
}
