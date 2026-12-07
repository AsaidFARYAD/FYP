// Photo, or coloured initials when there is no photo.
import { Star } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { initials, formatRating } from '../../utils/format.js';

const SIZES = { sm: 'size-9 text-xs', md: 'size-12 text-sm', lg: 'size-16 text-lg', xl: 'size-24 text-2xl' };

export function Avatar({ name, src, size = 'md', className }) {
  return src ? (
    <img src={src} alt={name} className={cn('shrink-0 rounded-2xl object-cover', SIZES[size], className)} />
  ) : (
    <span
      className={cn('grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-900 font-bold text-white', SIZES[size], className)}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

// "★ 4.8 (126)": the rating with its number of reviews (FR-7.3).
export function Rating({ value, count, className }) {
  return (
    <span className={cn('inline-flex items-center gap-1 font-semibold text-ink ltr-nums', className)}>
      <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
      {formatRating(value)}
      {count !== undefined && <span className="font-normal text-ink-muted">({count})</span>}
    </span>
  );
}
