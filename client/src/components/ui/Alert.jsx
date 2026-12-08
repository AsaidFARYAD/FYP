// Message box for form results. role="alert" for errors so screen readers announce them.
import Icon from './Icon.jsx';

const TONES = {
  error: { cls: 'border-danger/30 bg-danger-tint text-danger', icon: 'alert', role: 'alert' },
  success: { cls: 'border-forest/25 bg-forest-tint text-forest', icon: 'check', role: 'status' },
  info: { cls: 'border-line bg-sunken text-ink', icon: 'mail', role: 'status' },
};

export default function Alert({ tone = 'info', children }) {
  const t = TONES[tone];
  return (
    <div role={t.role} className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm ${t.cls}`}>
      <Icon name={t.icon} size={18} className="mt-0.5" />
      <div className="flex-1">{children}</div>
    </div>
  );
}
