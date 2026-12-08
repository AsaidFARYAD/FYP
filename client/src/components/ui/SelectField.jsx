// Drop-down with label, styled like TextField (UI-4).
import { useId } from 'react';

export default function SelectField({ label, error, className = '', children, ...selectProps }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        className={`min-h-12 w-full cursor-pointer rounded-md border bg-card px-3 text-base text-ink focus:outline-none focus:ring-2 ${error ? 'border-danger' : 'border-line-strong focus:border-forest focus:ring-forest/20'}`}
        {...selectProps}
      >
        {children}
      </select>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
