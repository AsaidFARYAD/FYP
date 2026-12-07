import { cn } from '../../../utils/cn.js';

export function SectionHeading({ eyebrow, title, subtitle, action, badge, center = false, className }) {
  return (
    <div className={cn('flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between', center && 'items-center text-center sm:flex-col sm:items-center', className)}>
      <div className={cn('max-w-2xl', center && 'mx-auto')}>
        {eyebrow && <p className="text-sm font-bold uppercase tracking-wider text-brand-700">{eyebrow}</p>}
        <h2 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          {title} {badge}
        </h2>
        {subtitle && <p className="mt-3 text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
