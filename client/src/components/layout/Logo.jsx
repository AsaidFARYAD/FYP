import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn.js';

// The brand mark is a stacked "hub" shape drawn in SVG (no image asset needed).
export function Logo({ light = false, className }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={cn('inline-flex items-center gap-2.5 font-extrabold tracking-tight', className)} aria-label={t('app.name')}>
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-900 shadow-glow">
        <svg viewBox="0 0 24 24" className="size-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
        </svg>
      </span>
      <span className={cn('text-lg', light ? 'text-white' : 'text-ink')}>{t('app.name')}</span>
    </Link>
  );
}
