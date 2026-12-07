// Loading, empty and "preview data" states.
import { useTranslation } from 'react-i18next';
import { Inbox, FlaskConical } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { Button } from './Button.jsx';

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-xl bg-brand-100/70', className)} aria-hidden />;
}

export function Spinner({ className, label }) {
  const { t } = useTranslation();
  return (
    <div role="status" className={cn('flex items-center justify-center gap-2 text-ink-muted', className)}>
      <span className="size-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700" aria-hidden />
      <span className="text-sm">{label ?? t('common.loading')}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction, actionTo, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-brand-200 bg-brand-50/40 px-6 py-12 text-center', className)}>
      <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand-700 shadow-soft">
        <Icon className="size-7" aria-hidden />
      </span>
      <h3 className="mt-4 font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-muted">{description}</p>}
      {actionLabel && (
        <Button className="mt-5" size="sm" onClick={onAction} to={actionTo}>{actionLabel}</Button>
      )}
    </div>
  );
}

// Shown wherever a screen uses sample content because its backend increment is not
// built yet. It is removed when the screen is connected to the real API.
export function PreviewBadge({ className }) {
  const { t } = useTranslation();
  return (
    <span
      title={t('common.previewHint')}
      className={cn('inline-flex items-center gap-1 rounded-full border border-warning-600/30 bg-warning-50 px-2.5 py-0.5 text-xs font-semibold text-warning-700', className)}
    >
      <FlaskConical className="size-3.5" aria-hidden />
      {t('common.preview')}
    </span>
  );
}
