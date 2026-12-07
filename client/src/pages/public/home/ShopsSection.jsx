// Local shops strip. PREVIEW DATA until shops are built (Increment 5).
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { previewShops } from '../../../preview-data/index.js';
import { ShopCard } from '../../../components/shops/ShopCard.jsx';
import { Button, PreviewBadge } from '../../../components/ui/index.js';
import { SectionHeading } from './SectionHeading.jsx';

export function ShopsSection() {
  const { t } = useTranslation();
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t('home.shops.eyebrow')}
          title={t('home.shops.title')}
          badge={<PreviewBadge />}
          subtitle={t('home.shops.subtitle')}
          action={<Button variant="outline" iconEnd={ArrowRight} to="/shops">{t('common.seeAll')}</Button>}
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {previewShops.map((s) => (
            <ShopCard
              key={s.id}
              shop={{ ...s, category: t(s.categoryKey), promotion: s.promotionKey ? t(s.promotionKey) : undefined }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
