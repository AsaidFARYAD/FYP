// One row of the notification list (FR-8.1). Unread items are highlighted.
import { Link } from 'react-router';
import { Bell, Briefcase, HandCoins, BadgeCheck, Star, MessageCircle } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const ICONS = { job: Briefcase, offer: HandCoins, verification: BadgeCheck, review: Star, message: MessageCircle };

export function NotificationItem({ notification }) {
  const { type, title, message, link, isRead, timeLabel } = notification;
  const Icon = ICONS[type] ?? Bell;
  const content = (
    <>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', isRead ? 'bg-surface text-ink-muted' : 'bg-brand-100 text-brand-700')}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-ink-muted">{message}</span>
        {timeLabel && <span className="mt-1 block text-xs text-ink-subtle">{timeLabel}</span>}
      </span>
      {!isRead && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-brand-600" aria-hidden />}
    </>
  );
  const classes = cn('flex items-start gap-3 rounded-2xl p-3 transition hover:bg-brand-50', !isRead && 'bg-brand-50/50');
  return link ? <Link to={link} className={classes}>{content}</Link> : <div className={classes}>{content}</div>;
}
