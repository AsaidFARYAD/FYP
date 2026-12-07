// Home search: what (free text that the AI classifier reads, FR-4.1), where, and when.
// Search results come in Increment 2; for now the form opens /search with the query.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';

function Field({ icon, label, children }) {
  return (
    <label className="flex min-h-14 flex-1 items-center gap-3 px-3 lg:px-4">
      <Icon name={icon} size={22} className="text-forest" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone">{label}</span>
        {children}
      </span>
    </label>
  );
}

const inputClass = 'w-full bg-transparent text-base text-ink placeholder:text-stone focus:outline-none';

export default function SearchBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [what, setWhat] = useState('');
  const [where, setWhere] = useState('');
  const [when, setWhen] = useState('flexible');

  const onSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({ q: what.trim(), area: where.trim(), when });
    navigate(`/search?${params}`);
  };

  return (
    <form
      role="search"
      aria-label={t('search.label')}
      onSubmit={onSubmit}
      className="flex w-full flex-col gap-1 rounded-lg bg-card p-2 shadow-[0_16px_40px_rgb(6_23_15/0.18)] lg:flex-row lg:items-center lg:gap-0 lg:p-2.5"
    >
      <Field icon="search" label={t('search.what')}>
        <input className={inputClass} value={what} onChange={(e) => setWhat(e.target.value)} placeholder={t('search.whatPlaceholder')} />
      </Field>
      <span className="mx-3 h-px bg-line lg:mx-0 lg:h-10 lg:w-px" aria-hidden="true" />
      <Field icon="pin" label={t('search.where')}>
        <input className={inputClass} value={where} onChange={(e) => setWhere(e.target.value)} placeholder={t('search.wherePlaceholder')} />
      </Field>
      <span className="mx-3 h-px bg-line lg:mx-0 lg:h-10 lg:w-px" aria-hidden="true" />
      <Field icon="calendar" label={t('search.when')}>
        <select className={`${inputClass} cursor-pointer`} value={when} onChange={(e) => setWhen(e.target.value)}>
          {['today', 'tomorrow', 'thisWeek', 'flexible'].map((k) => <option key={k} value={k}>{t(`search.${k}`)}</option>)}
        </select>
      </Field>
      <Button type="submit" size="lg" icon="search" className="mt-1 !min-h-14 lg:mt-0 lg:ms-2">{t('search.submit')}</Button>
    </form>
  );
}
