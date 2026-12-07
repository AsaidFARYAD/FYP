// Placeholder for pages whose SDD increment is not built yet. It says so honestly.
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button.jsx';

export default function ComingSoonPage({ increment }) {
  const { t } = useTranslation();
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('comingSoon.title')}</h1>
      <p className="text-base text-stone">{t('comingSoon.text', { increment })}</p>
      <Button variant="secondary" to="/">{t('comingSoon.back')}</Button>
    </section>
  );
}
