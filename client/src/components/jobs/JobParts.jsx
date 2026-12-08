// Small building blocks shared by the customer's and the provider's job pages
// (FR-3.5 status and history, FR-3.6 contact after hiring).
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { categoryName, formatBudget, formatDateTime, formatDistance, formatPrice } from '../../utils/format.js';
import Badge from '../ui/Badge.jsx';
import Icon from '../ui/Icon.jsx';
import Button from '../ui/Button.jsx';

const STATUS_TONE = {
  Open: 'available', Assigned: 'verified', InProgress: 'busy', Completed: 'verified', Cancelled: 'neutral', Expired: 'neutral',
};

export function JobStatusBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{t(`jobs.status.${status}`)}</Badge>;
}

// One row of facts: label on top, value below.
export function Fact({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md bg-sunken px-4 py-3">
      <dt className="text-sm text-stone">{label}</dt>
      <dd className="text-base font-semibold text-ink">{children}</dd>
    </div>
  );
}

// A job in a list: service, status, the start of the description and key facts.
export function JobCard({ job, to, children }) {
  const { t, i18n } = useTranslation();
  const budget = formatBudget(job.budgetMin, job.budgetMax);
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={to} className="text-lg font-semibold text-ink hover:text-forest">{categoryName(job.category, i18n.language)}</Link>
        <JobStatusBadge status={job.status} />
      </div>
      <p className="line-clamp-2 text-[15px] text-ink/90">{job.description}</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone">
        <li className="ltr-nums">{t('jobs.postedOn', { date: formatDateTime(job.createdAt) })}</li>
        {budget && <li className="ltr-nums">{t('jobs.budget')}: {budget}</li>}
        {job.distanceKm != null && <li className="ltr-nums">{t('jobs.away', { distance: formatDistance(job.distanceKm) })}</li>}
        {job.offerCount != null && <li>{t('jobs.offerCount', { count: job.offerCount })}</li>}
        {job.visibility === 'direct' && <li>{t('jobs.directJob')}</li>}
      </ul>
      {children}
      <Button variant="secondary" to={to} className="self-start">{t('jobs.open')}</Button>
    </li>
  );
}

// The work itself: description, photos and facts. Address only reaches the parties.
export function JobDetails({ job }) {
  const { t, i18n } = useTranslation();
  const budget = formatBudget(job.budgetMin, job.budgetMax);
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-semibold text-ink">{categoryName(job.category, i18n.language)}</h1>
        <JobStatusBadge status={job.status} />
        {job.visibility === 'direct' && <Badge>{t('jobs.directJob')}</Badge>}
      </div>
      <p dir="auto" className="whitespace-pre-line text-base leading-relaxed text-ink/90">{job.description}</p>
      {job.photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:max-w-xl">
          {job.photos.map((url) => <li key={url}><a href={url} target="_blank" rel="noreferrer"><img src={url} alt={t('jobs.photo')} className="aspect-square w-full rounded-md object-cover" /></a></li>)}
        </ul>
      )}
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {budget && <Fact label={t('jobs.budget')}><span className="ltr-nums">{budget}</span></Fact>}
        {job.preferredAt && <Fact label={t('jobs.preferredAt')}><span className="ltr-nums">{formatDateTime(job.preferredAt)}</span></Fact>}
        {job.distanceKm != null && <Fact label={t('jobs.distance')}><span className="ltr-nums">{formatDistance(job.distanceKm)}</span></Fact>}
        {job.address && <Fact label={t('jobs.address')}>{job.address}</Fact>}
        {job.customer?.area && !job.isOwner && !job.address && <Fact label={t('jobs.area')}>{job.customer.area}</Fact>}
        {job.finalPrice != null && <Fact label={t('jobs.agreedPrice')}><span className="ltr-nums">{formatPrice(job.finalPrice)}</span></Fact>}
        {job.status === 'Open' && job.expiresAt && <Fact label={t('jobs.expiresAt')}><span className="ltr-nums">{formatDateTime(job.expiresAt)}</span></Fact>}
      </dl>
    </section>
  );
}

// FR-3.6: the other party's phone number, shown by the server only after hiring.
export function ContactCard({ name, phone, profileId }) {
  const { t } = useTranslation();
  if (!phone) return null;
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-forest/25 bg-forest-tint p-5">
      <h2 className="text-lg font-semibold text-ink">{t('jobs.contactTitle')}</h2>
      <p className="text-base text-ink">
        {profileId ? <Link to={`/providers/${profileId}`} className="font-semibold text-forest underline">{name}</Link> : <span className="font-semibold">{name}</span>}
      </p>
      <a href={`tel:${phone}`} dir="ltr" className="flex items-center gap-2 self-start text-lg font-semibold text-forest">
        <Icon name="phone" size={18} />{phone}
      </a>
    </section>
  );
}

// Reasons written by the server for automatic steps, shown in the member's language.
// A reason the member typed (a cancellation) is shown as written.
const SYSTEM_REASONS = {
  'Offer accepted': 'offerAccepted',
  'Direct request accepted': 'directAccepted',
  'Direct request declined': 'directDeclined',
  'Direct request not answered in time': 'directTimedOut',
  'No one was hired within 7 days': 'expired',
  'Confirmed by customer': 'confirmed',
  'Confirmed automatically after 48 hours': 'autoConfirmed',
};

// FR-3.5: the job's history, visible to both parties.
export function StatusHistory({ history }) {
  const { t } = useTranslation();
  if (!history?.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold text-ink">{t('jobs.historyTitle')}</h2>
      <ol className="flex flex-col gap-2 border-s-2 border-line ps-4">
        {history.map((h, i) => (
          <li key={i} className="flex flex-col">
            <span className="font-semibold text-ink">{t(`jobs.status.${h.status}`)} · <span className="font-normal text-stone">{t(`jobs.by.${h.by}`)}</span></span>
            <span className="ltr-nums self-start text-sm text-stone">{formatDateTime(h.at)}</span>
            {h.reason && <span className="text-sm text-ink/80">{SYSTEM_REASONS[h.reason] ? t(`jobs.reasons.${SYSTEM_REASONS[h.reason]}`) : h.reason}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

// Loading, missing and failed states of a job page.
export function PageMessage({ title, children }) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 py-24 text-center">
      <h1 className="font-display text-3xl font-semibold text-ink">{title}</h1>
      {children}
    </section>
  );
}
