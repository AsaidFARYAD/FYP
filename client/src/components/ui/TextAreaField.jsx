// Multi-line text with label, styled like TextField (UI-4).
import { useId } from 'react';

export default function TextAreaField({ label, error, hint, className = '', ...props }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      <textarea
        id={id}
        rows={4}
        aria-invalid={error ? true : undefined}
        className={`w-full rounded-md border bg-card px-3.5 py-3 text-base text-ink focus:outline-none focus:ring-2 ${error ? 'border-danger' : 'border-line-strong focus:border-forest focus:ring-forest/20'}`}
        {...props}
      />
      {error ? <p className="text-sm text-danger">{error}</p> : hint && <p className="text-sm text-stone">{hint}</p>}
    </div>
  );
}
