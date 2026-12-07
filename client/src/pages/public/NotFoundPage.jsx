import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button.jsx';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 py-24 text-center">
      <p className="ltr-nums font-display text-6xl font-semibold text-forest">404</p>
      <h1 className="font-display text-3xl font-semibold text-ink">{t('notFound.title')}</h1>
      <Button variant="secondary" to="/">{t('notFound.back')}</Button>
    </section>
  );
}
