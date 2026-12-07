import { useTranslation } from 'react-i18next';
import Logo from './Logo.jsx';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-line bg-cream">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="text-sm text-stone">{t('app.tagline')}</p>
        </div>
        <div className="flex flex-col gap-1 text-sm text-stone sm:text-end">
          <p>{t('footer.about')}</p>
          <p>{t('footer.photos')}</p>
        </div>
      </div>
    </footer>
  );
}
