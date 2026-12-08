// Text input with label. UI-4: required fields are marked with * and the validation
// message appears directly under the field, linked with aria-describedby.
// Password fields get a show/hide button. `ltr` keeps emails and phone numbers
// left-to-right inside the Urdu layout.
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from './Icon.jsx';

export default function TextField({ label, required = false, error, hint, type = 'text', ltr = false, className = '', ...inputProps }) {
  const id = useId();
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const messageId = `${id}-message`;
  const isPassword = type === 'password';
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {required && <span className="ms-1 text-danger" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && show ? 'text' : type}
          required={required}
          dir={ltr ? 'ltr' : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`min-h-12 w-full rounded-md border bg-card px-3.5 text-base text-ink placeholder:text-stone focus:outline-none focus:ring-2 ${
            isPassword ? 'pe-12' : ''
          } ${ltr ? 'rtl:text-right' : ''} ${error ? 'border-danger focus:ring-danger/30' : 'border-line-strong focus:border-forest focus:ring-forest/20'}`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')}
            aria-pressed={show}
            className="absolute inset-y-0 end-0 grid w-12 place-items-center rounded-e-md text-stone hover:text-ink"
          >
            <Icon name={show ? 'eyeOff' : 'eye'} size={20} />
          </button>
        )}
      </div>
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
