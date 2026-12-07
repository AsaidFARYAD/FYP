// Recommended providers. PREVIEW DATA until search and ranking exist (Increments 2 and 4).
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { previewProviders } from '../../../preview-data/index.js';
import { ProviderCard } from '../../../components/providers/ProviderCard.jsx';
import { Button, PreviewBadge } from '../../../components/ui/index.js';
import { categoryName } from '../../../utils/categoryIcons.js';
import { SectionHeading } from './SectionHeading.jsx';

export function FeaturedProviders() {
  const { t, i18n } = useTranslation();
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow={t('home.providers.eyebrow')}
        title={t('home.providers.title')}
        badge={<PreviewBadge />}
        subtitle={t('home.providers.subtitle')}
        action={<Button variant="outline" iconEnd={ArrowRight} to="/search">{t('common.seeAll')}</Button>}
      />
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {previewProviders.map((p) => (
          <ProviderCard
            key={p.id}
            provider={{ ...p, category: categoryName(p.category, i18n.language), reason: t(p.reasonKey) }}
          />
        ))}
      </div>
    </section>
  );
}
