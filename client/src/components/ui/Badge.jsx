// Small status label. 12 px text is used only for badges, never for body text (UI-2).
import Icon from './Icon.jsx';

const TONES = {
  verified: { cls: 'bg-forest-tint text-forest', icon: 'verified' },
  available: { cls: 'bg-forest-tint text-success', dot: 'bg-success' },
  busy: { cls: 'bg-saffron-tint text-warning', icon: 'clock' },
  neutral: { cls: 'bg-sunken text-stone' },
};

export default function Badge({ tone = 'neutral', children }) {
  const t = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${t.cls}`}>
      {t.dot && <span className={`size-2 rounded-full ${t.dot}`} aria-hidden="true" />}
      {t.icon && <Icon name={t.icon} size={14} />}
      {children}
    </span>
  );
}
