import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import LogoMark from './LogoMark.jsx';

export default function Logo() {
  const { t } = useTranslation();
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-md">
      <LogoMark size={36} className="shrink-0" />
      <span className="whitespace-nowrap font-display text-[19px] font-semibold leading-none text-ink sm:text-[22px]">{t('app.name')}</span>
    </Link>
  );
}
