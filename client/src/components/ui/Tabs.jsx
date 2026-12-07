// Tabs with keyboard support (arrow keys move between tabs).
import { useId } from 'react';
import { cn } from '../../utils/cn.js';

export function Tabs({ tabs, value, onChange, className }) {
  const baseId = useId();
  const onKeyDown = (e, index) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const dir = document.documentElement.dir === 'rtl' ? -step : step;
    const next = tabs[(index + dir + tabs.length) % tabs.length];
    onChange(next.value);
    document.getElementById(`${baseId}-${next.value}`)?.focus();
  };

  return (
    <div role="tablist" className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-brand-50 p-1', className)}>
      {tabs.map((tab, i) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            id={`${baseId}-${tab.value}`}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition',
              selected ? 'bg-white text-brand-800 shadow-soft' : 'text-ink-muted hover:text-brand-800'
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={cn('rounded-full px-2 text-xs ltr-nums', selected ? 'bg-brand-100' : 'bg-white/70')}>{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
