import { cn } from '../../utils/cn.js';

// Base surface. `interactive` adds the lift-on-hover depth effect.
export function Card({ as: Tag = 'div', interactive = false, className, children, ...props }) {
  return (
    <Tag
      className={cn(
        'rounded-[var(--radius-card)] border border-line bg-white shadow-soft',
        interactive && 'transition duration-300 hover:-translate-y-1 hover:shadow-lift hover:border-brand-200',
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ title, subtitle, action, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-line px-5 py-4', className)}>
      <div className="min-w-0">
        <h3 className="font-semibold text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
