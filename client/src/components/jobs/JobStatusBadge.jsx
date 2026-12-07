// Job status (FR-3.5, Figure 4.15) and offer status (Table 4.6) badges.
import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/index.js';

const JOB_TONE = {
  Open: 'info', Assigned: 'brand', InProgress: 'warning',
  Completed: 'success', Cancelled: 'danger', Expired: 'neutral',
};
const OFFER_TONE = { pending: 'info', accepted: 'success', rejected: 'neutral', withdrawn: 'neutral' };

export function JobStatusBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={JOB_TONE[status] ?? 'neutral'} dot>{t(`jobStatus.${status}`)}</Badge>;
}

export function OfferStatusBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={OFFER_TONE[status] ?? 'neutral'}>{t(`offerStatus.${status}`)}</Badge>;
}
