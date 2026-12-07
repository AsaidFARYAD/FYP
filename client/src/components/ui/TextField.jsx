// Text input with label. UI-4: required fields are marked with * and the validation
// message appears directly under the field, linked with aria-describedby.
import { useId } from 'react';
import Icon from './Icon.jsx';

export default function TextField({ label, required = false, error, hint, className = '', ...inputProps }) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {required && <span className="ms-1 text-danger" aria-hidden="true">*</span>}
      </label>
      <input
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={`min-h-12 rounded-md border bg-card px-3.5 text-base text-ink placeholder:text-stone focus:outline-none focus:ring-2 ${
          error ? 'border-danger focus:ring-danger/30' : 'border-line-strong focus:border-forest focus:ring-forest/20'
        }`}
        {...inputProps}
      />
      {error ? (
        <p id={messageId} className="flex items-center gap-1.5 text-sm text-danger">
          <Icon name="alert" size={16} />
          {error}
        </p>
      ) : (
        hint && <p id={messageId} className="text-sm text-stone">{hint}</p>
      )}
    </div>
  );
}
