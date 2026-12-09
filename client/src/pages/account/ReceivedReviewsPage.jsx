// Reviews of the logged-in provider or of the owner's shop, with one reply each (FR-7.5).
import { useTranslation } from 'react-i18next';
import ReviewList from '../../components/reviews/ReviewList.jsx';

export default function ReceivedReviewsPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 lg:px-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl font-semibold text-ink">{t('reviews.receivedTitle')}</h1>
        <p className="text-base text-stone">{t('reviews.receivedText')}</p>
      </div>
      <ReviewList received />
    </div>
  );
}
