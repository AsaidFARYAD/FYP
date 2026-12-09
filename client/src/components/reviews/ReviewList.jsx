// A list of reviews with the average (FR-7.3) and the owner's reply (FR-7.5).
//   <ReviewList target={{ providerId }} />   public list on a profile or shop page
//   <ReviewList received />                  the provider's or shop owner's own reviews, with reply forms
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchReviews, fetchReceivedReviews, replyToReview } from '../../api/reviews.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDate } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import TextAreaField from '../ui/TextAreaField.jsx';
import ReportButton from './ReportButton.jsx';
import { reviewErrorKey } from './ReviewForm.jsx';

function Stars({ rating }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex" aria-label={t('reviews.starsLabel', { count: rating })}>
      {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={16} filled={n <= rating} strokeWidth={1.5} className={n <= rating ? 'text-saffron' : 'text-line-strong'} />)}
    </span>
  );
}

function ReplyForm({ review, onReplied }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      onReplied(await replyToReview(review.id, text.trim()));
    } catch (err) {
      setError(reviewErrorKey(err));
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <TextAreaField label={t('reviews.reply')} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={2} hint={t('reviews.replyOnce')} />
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <Button type="submit" variant="secondary" disabled={busy || !text.trim()} className="self-start">{t('reviews.sendReply')}</Button>
    </form>
  );
}

export default function ReviewList({ target, received = false }) {
  const { t } = useTranslation();
  const { status, data, setData } = useLoad(() => (received ? fetchReceivedReviews() : fetchReviews(target)), [received, target?.providerId, target?.shopId]);

  if (status === 'loading') return <p className="text-sm text-stone">{t('auth.working')}</p>;
  if (status === 'error') return <p className="text-sm text-danger">{t('auth.errors.network')}</p>;
  if (data.reviews.length === 0) return <p className="rounded-lg border border-line bg-card p-5 text-stone">{t('reviews.none')}</p>;

  const replaced = (next) => setData({ ...data, reviews: data.reviews.map((r) => (r.id === next.id ? next : r)) });

  return (
    <ul className="flex flex-col gap-3">
      {data.reviews.map((r) => (
        <li key={r.id} className="flex flex-col gap-2 rounded-lg border border-line bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2"><Stars rating={r.rating} /><span className="text-sm font-semibold text-ink">{r.reviewerName}</span></span>
            <span className="ltr-nums text-sm text-stone">{formatDate(r.createdAt)}</span>
          </div>
          {r.comment && <p className="whitespace-pre-line text-base text-ink/90">{r.comment}</p>}
          {r.reply && (
            <div className="rounded-md bg-sunken px-3 py-2">
              <p className="text-sm font-semibold text-ink">{t('reviews.ownerReply')}</p>
              <p className="whitespace-pre-line text-sm text-ink/90">{r.reply.text}</p>
            </div>
          )}
          {received && !r.reply && <ReplyForm review={r} onReplied={replaced} />}
          {!received && <ReportButton targetType="review" targetId={r.id} />}
        </li>
      ))}
    </ul>
  );
}
