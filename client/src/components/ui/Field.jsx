// Form fields with a label, a required marker and the error message right beside the
// field (UI-4, FR-1.2). Input, Select and Textarea share the same wrapper.
import { useId } from 'react';
import { CircleAlert, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const controlClasses = (error) =>
  cn(
    'w-full min-h-11 rounded-xl border bg-white px-3.5 text-ink placeholder:text-ink-subtle',
    'transition focus:outline-none focus:ring-4',
    error
      ? 'border-danger-600 focus:ring-danger-50'
      : 'border-line hover:border-brand-300 focus:border-brand-500 focus:ring-brand-100'
  );

function FieldWrapper({ id, label, required, hint, error, children, className }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
          {required && <span className="ms-0.5 text-danger-600" aria-hidden>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm text-danger-700" role="alert">
          <CircleAlert className="size-4 shrink-0" aria-hidden /> {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Input({ label, required, hint, error, className, inputClassName, icon: Icon, id, ...props }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute start-3.5 top-1/2 size-4.5 -translate-y-1/2 text-ink-subtle" aria-hidden />}
        <input
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy(fieldId, error, hint)}
          className={cn(controlClasses(error), Icon && 'ps-10', inputClassName)}
          {...props}
        />
      </div>
    </FieldWrapper>
  );
}

export function Select({ label, required, hint, error, className, options = [], placeholder, id, ...props }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy(fieldId, error, hint)}
          className={cn(controlClasses(error), 'appearance-none pe-10')}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
      </div>
    </FieldWrapper>
  );
}

export function Textarea({ label, required, hint, error, className, id, rows = 4, ...props }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy(fieldId, error, hint)}
        className={cn(controlClasses(error), 'py-2.5 leading-relaxed')}
        {...props}
      />
    </FieldWrapper>
  );
}
