// Placeholder for screens that are planned but not built yet (Phase 3), so links in
// the navigation lead somewhere honest instead of a broken page.
import { useTranslation } from 'react-i18next';
import { Hammer } from 'lucide-react';
import { EmptyState } from '../../components/ui/index.js';

export default function ComingSoonPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <EmptyState icon={Hammer} title={t('comingSoon.title')} description={t('comingSoon.description')} actionLabel={t('comingSoon.back')} actionTo="/" />
    </div>
  );
}
