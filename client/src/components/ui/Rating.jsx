import { useTranslation } from 'react-i18next';
import Icon from './Icon.jsx';

export default function Rating({ score, count }) {
  const { t } = useTranslation();
  return (
    <span className="ltr-nums inline-flex items-center gap-1 text-sm" aria-label={t('providers.rating', { score })}>
      <Icon name="star" size={16} filled strokeWidth={1.5} className="text-saffron" />
      <span className="font-semibold text-ink" aria-hidden="true">{score.toFixed(1)}</span>
      {count != null && <span className="text-stone" aria-hidden="true">({count})</span>}
    </span>
  );
}
