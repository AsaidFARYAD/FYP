import { useTranslation } from 'react-i18next';
import { Plus, Search } from 'lucide-react';
import { Button } from '../../../components/ui/index.js';

export function CtaSection() {
  const { t } = useTranslation();
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="hero-gradient relative overflow-hidden rounded-[2.5rem] px-6 py-14 text-center text-white shadow-lift sm:px-12 sm:py-20">
        <div className="grid-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 start-1/2 size-80 -translate-x-1/2 rounded-full bg-brand-400/40 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-2xl">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{t('home.cta.title')}</h2>
          <p className="mt-4 text-lg text-brand-100/90">{t('home.cta.text')}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button variant="light" size="lg" icon={Plus} to="/jobs/new">{t('nav.postJob')}</Button>
            <Button variant="glass" size="lg" icon={Search} to="/search">{t('home.cta.browse')}</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
