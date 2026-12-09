import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';

export default function Logo() {
  const { t } = useTranslation();
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-md">
      <span className="grid size-9 place-items-center rounded-full bg-forest text-white">
        <Icon name="pin" size={19} strokeWidth={2.2} />
      </span>
      <span className="whitespace-nowrap font-display text-[19px] font-semibold leading-none text-ink sm:text-[22px]">{t('app.name')}</span>
    </Link>
  );
}
