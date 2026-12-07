// Service categories from the REAL backend: GET /api/categories?type=service.
// Shows skeletons while loading, and an honest error state if the API is not running.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CloudOff } from 'lucide-react';
import { fetchCategories } from '../../../api/categories.js';
import { categoryIcon, categoryName } from '../../../utils/categoryIcons.js';
import { Button, Skeleton, EmptyState } from '../../../components/ui/index.js';
import { SectionHeading } from './SectionHeading.jsx';

export function CategoriesSection() {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState({ status: 'loading', categories: [] });

  const load = useCallback(() => {
    setState({ status: 'loading', categories: [] });
    fetchCategories({ type: 'service' })
      .then((categories) => setState({ status: 'ready', categories }))
      .catch(() => setState({ status: 'error', categories: [] }));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow={t('home.categories.eyebrow')}
        title={t('home.categories.title')}
        subtitle={t('home.categories.subtitle')}
        action={<Button variant="outline" iconEnd={ArrowRight} to="/categories">{t('common.seeAll')}</Button>}
      />

      <div className="mt-10">
        {state.status === 'loading' && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-32" />)}
          </div>
        )}

        {state.status === 'error' && (
          <EmptyState icon={CloudOff} title={t('home.categories.errorTitle')} description={t('home.categories.errorText')} actionLabel={t('common.retry')} onAction={load} />
        )}

        {state.status === 'ready' && state.categories.length === 0 && (
          <EmptyState title={t('home.categories.emptyTitle')} description={t('home.categories.emptyText')} />
        )}

        {state.status === 'ready' && state.categories.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {state.categories.map((category) => {
              const Icon = categoryIcon(category);
              return (
                <li key={category._id}>
                  <Link
                    to={`/search?category=${category._id}`}
                    className="group flex h-full flex-col items-start gap-4 rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
                  >
                    <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-700 group-hover:text-white">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <span className="font-semibold leading-snug text-ink">{categoryName(category, i18n.language)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
