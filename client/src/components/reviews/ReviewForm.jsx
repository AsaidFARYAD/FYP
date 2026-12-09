// Write or edit a review (FR-7.1, FR-7.2). `target` is { targetType: 'provider', jobId }
// or { targetType: 'shop', shopId }. The server checks the 14-day window (BR-2, D-58),
// one review per job or shop, and abusive words (FR-7.4).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createReview, updateReview } from '../../api/reviews.js';
import { describeError } from '../../api/client.js';
import Button from '../ui/Button.jsx';
import TextAreaField from '../ui/TextAreaField.jsx';
import Section from '../ui/Section.jsx';
import StarInput from './StarInput.jsx';

export function reviewErrorKey(err) {
  const { status, fields, key } = describeError(err);
  if (status === 400 && (fields.comment || fields.text)) return 'reviews.errors.abusive';
  if (status === 409) return 'reviews.errors.notAllowed';
  if (status === 403) return 'reviews.errors.own';
  return key ?? 'jobs.actionFailed';
}

export default function ReviewForm({ target, existing, title, text, onSaved }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!rating) return setError('reviews.errors.stars');
    setBusy(true);
    setError(null);
    try {
      const body = { rating, comment: comment.trim() };
      onSaved(existing ? await updateReview(existing.id, body) : await createReview({ ...target, ...body }));
    } catch (err) {
      setError(reviewErrorKey(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title={title} text={text}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <StarInput value={rating} onChange={setRating} />
        <TextAreaField label={t('reviews.comment')} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} rows={3} hint={t('reviews.commentHint')} />
        {error && <p className="text-sm text-danger" role="alert">{t(error)}</p>}
        <Button type="submit" disabled={busy} className="self-start">{t(existing ? 'reviews.saveEdit' : 'reviews.submit')}</Button>
      </form>
    </Section>
  );
}
