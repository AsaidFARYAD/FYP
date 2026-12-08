// Home search, following FR-2.1: keyword, category and area. The form opens /search
// with the query. The keyword can be English or Roman Urdu; mapping it to a category
// with the AI service (FR-2.2) comes in Increment 4. The typed area is matched against
// providers' area names unless a map point is chosen (D-34).
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { categoryName } from '../../utils/format.js';
import { buildSearchQuery } from '../../utils/searchQuery.js';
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
const Divider = () => <span className="mx-3 h-px bg-line lg:mx-0 lg:h-10 lg:w-px" aria-hidden="true" />;

// `categories` comes from useServiceCategories() in the home page.
export default function SearchBar({ categories = [] }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    navigate(`/search${buildSearchQuery({ keyword, category, area })}`);
  };

  return (
    <form
      role="search"
      aria-label={t('search.label')}
      onSubmit={onSubmit}
      className="flex w-full flex-col gap-1 rounded-lg bg-card p-2 shadow-[0_16px_40px_rgb(6_23_15/0.18)] lg:flex-row lg:items-center lg:gap-0 lg:p-2.5"
    >
      <Field icon="search" label={t('search.keyword')}>
        <input className={inputClass} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder={t('search.keywordPlaceholder')} />
      </Field>
      <Divider />
      <Field icon="grid" label={t('search.category')}>
        <select className={`${inputClass} cursor-pointer`} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('search.anyCategory')}</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{categoryName(c, i18n.language)}</option>)}
        </select>
      </Field>
      <Divider />
      <Field icon="pin" label={t('search.area')}>
        <input className={inputClass} value={area} onChange={(e) => setArea(e.target.value)} placeholder={t('search.areaPlaceholder')} />
      </Field>
      <Button type="submit" size="lg" icon="search" className="mt-1 !min-h-14 lg:mt-0 lg:ms-2">{t('search.submit')}</Button>
    </form>
  );
}
