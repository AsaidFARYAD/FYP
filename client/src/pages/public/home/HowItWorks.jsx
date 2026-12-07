// The SDD service flow (Figure 2.2) in four steps: describe, AI match, hire, review.
import { useTranslation } from 'react-i18next';
import { PenLine, Sparkles, Handshake, Star } from 'lucide-react';
import { SectionHeading } from './SectionHeading.jsx';

export function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    { icon: PenLine, key: 'describe' },
    { icon: Sparkles, key: 'match' },
    { icon: Handshake, key: 'hire' },
    { icon: Star, key: 'review' },
  ];

  return (
    <section className="relative overflow-hidden bg-white py-20">
      <div className="pointer-events-none absolute -top-40 start-1/2 size-[520px] -translate-x-1/2 rounded-full bg-brand-100/60 blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading center eyebrow={t('home.how.eyebrow')} title={t('home.how.title')} subtitle={t('home.how.subtitle')} />
        <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, key }, i) => (
            <li key={key} className="relative rounded-[var(--radius-card)] border border-line bg-surface/60 p-6 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lift">
              <span className="absolute end-5 top-5 text-5xl font-extrabold text-brand-100 ltr-nums" aria-hidden>{i + 1}</span>
              <span className="relative grid size-13 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-900 text-white shadow-glow">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="relative mt-5 text-lg font-bold text-ink">{t(`home.how.steps.${key}.title`)}</h3>
              <p className="relative mt-2 text-sm text-ink-muted">{t(`home.how.steps.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
