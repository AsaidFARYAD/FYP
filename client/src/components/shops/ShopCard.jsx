// Shop card: name, category, rating, open/closed status (FR-5.4) and active offer.
import { useTranslation } from 'react-i18next';
import { MapPin, Tag } from 'lucide-react';
import { Card, Rating, Badge, Button } from '../ui/index.js';
import { initials } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export function ShopCard({ shop, className }) {
  const { t } = useTranslation();
  const { id, name, category, area, rating, reviewCount, isOpen, promotion, logo } = shop;

  return (
    <Card interactive className={cn('overflow-hidden', className)}>
      <div className="relative h-24 bg-gradient-to-br from-brand-100 via-brand-50 to-white">
        <div className="absolute -bottom-7 start-5">
          {logo ? (
            <img src={logo} alt="" className="size-14 rounded-2xl border-4 border-white object-cover shadow-soft" />
          ) : (
            <span className="grid size-14 place-items-center rounded-2xl border-4 border-white bg-brand-800 font-bold text-white shadow-soft" aria-hidden>
              {initials(name)}
            </span>
          )}
        </div>
        <Badge tone={isOpen ? 'success' : 'neutral'} dot className="absolute end-4 top-4">
          {isOpen ? t('common.openNow') : t('common.closedNow')}
        </Badge>
      </div>
      <div className="px-5 pb-5 pt-9">
        <h3 className="truncate font-bold text-ink">{name}</h3>
        <p className="truncate text-sm text-ink-muted">{category}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <Rating value={rating} count={reviewCount} />
          {area && (
            <span className="inline-flex items-center gap-1 text-ink-muted"><MapPin className="size-4" aria-hidden />{area}</span>
          )}
        </div>
        {promotion && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning-700">
            <Tag className="size-4 shrink-0" aria-hidden />{promotion}
          </p>
        )}
        <Button variant="secondary" size="sm" className="mt-4 w-full" to={`/shops/${id}`}>{t('common.viewShop')}</Button>
      </div>
    </Card>
  );
}
