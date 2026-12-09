// Choose 1 to 5 stars (FR-7.1). A radio group, so it works with the keyboard.
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';

export default function StarInput({ value, onChange, error }) {
  const { t } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-semibold text-ink">{t('reviews.stars')}</legend>
      <div className="flex gap-1" role="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={t('reviews.starsLabel', { count: n })}
            onClick={() => onChange(n)} className="grid size-11 place-items-center rounded-md hover:bg-saffron-tint">
            <Icon name="star" size={28} filled={n <= value} strokeWidth={1.5} className={n <= value ? 'text-saffron' : 'text-stone'} />
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
