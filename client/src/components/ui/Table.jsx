// Data table. Scrolls sideways on small screens instead of breaking the layout.
// columns: [{ key, header, render?: (row) => node, className? }]
import { cn } from '../../utils/cn.js';

export function Table({ columns, rows, rowKey = (row) => row.id, empty, caption, className }) {
  return (
    <div className={cn('overflow-x-auto rounded-[var(--radius-card)] border border-line bg-white shadow-soft', className)}>
      <table className="w-full min-w-[640px] text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-brand-50/60 text-start text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn('px-4 py-3 text-start font-semibold', c.className)}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-ink-muted">{empty}</td></tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className="transition hover:bg-brand-50/40">
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-4 py-3.5 align-middle', c.className)}>
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
