// Two audiences the SDD serves besides customers: skilled workers (BO-5) and shop owners (BO-6).
import { useTranslation } from 'react-i18next';
import { Wrench, Store, Check, ArrowRight } from 'lucide-react';
import { Button } from '../../../components/ui/index.js';

function JoinCard({ icon: Icon, title, text, points, cta, to, dark }) {
  return (
    <div className={dark
      ? 'hero-gradient relative overflow-hidden rounded-[2rem] p-8 text-white shadow-lift sm:p-10'
      : 'relative overflow-hidden rounded-[2rem] border border-line bg-white p-8 shadow-lift sm:p-10'}
    >
      <div className={dark ? 'grid-dots pointer-events-none absolute inset-0 opacity-50' : 'pointer-events-none absolute -end-20 -top-20 size-64 rounded-full bg-brand-100 blur-3xl'} aria-hidden />
      <div className="relative">
        <span className={dark ? 'glass-dark grid size-14 place-items-center rounded-2xl' : 'grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700'}>
          <Icon className="size-7" aria-hidden />
        </span>
        <h3 className="mt-6 text-2xl font-extrabold sm:text-3xl">{title}</h3>
        <p className={dark ? 'mt-3 text-brand-100/90' : 'mt-3 text-ink-muted'}>{text}</p>
        <ul className="mt-6 space-y-3">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3">
              <span className={dark ? 'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15' : 'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700'}>
                <Check className="size-3.5" aria-hidden />
              </span>
              <span className={dark ? 'text-white/90' : 'text-ink'}>{p}</span>
            </li>
          ))}
        </ul>
        <Button variant={dark ? 'light' : 'primary'} size="lg" iconEnd={ArrowRight} className="mt-8" to={to}>{cta}</Button>
      </div>
    </div>
  );
}

export function JoinSection() {
  const { t } = useTranslation();
  return (
    <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
      <JoinCard
        dark
        icon={Wrench}
        title={t('home.join.provider.title')}
        text={t('home.join.provider.text')}
        points={[t('home.join.provider.p1'), t('home.join.provider.p2'), t('home.join.provider.p3')]}
        cta={t('home.join.provider.cta')}
        to="/register?role=provider"
      />
      <JoinCard
        icon={Store}
        title={t('home.join.shop.title')}
        text={t('home.join.shop.text')}
        points={[t('home.join.shop.p1'), t('home.join.shop.p2'), t('home.join.shop.p3')]}
        cta={t('home.join.shop.cta')}
        to="/register?role=shop_owner"
      />
    </section>
  );
}
