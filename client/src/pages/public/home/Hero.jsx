// Homepage hero: headline, search (keyword + area) and the 3D-inspired scene.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Search, MapPin, ShieldCheck, Sparkles, HandCoins, Star } from 'lucide-react';
import { HeroScene } from './HeroScene.jsx';

export function Hero() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [area, setArea] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (area.trim()) params.set('area', area.trim());
    navigate(`/search${params.size ? `?${params}` : ''}`);
  };

  const features = [
    { icon: ShieldCheck, label: t('home.features.verified') },
    { icon: Sparkles, label: t('home.features.ai') },
    { icon: HandCoins, label: t('home.features.free') },
    { icon: Star, label: t('home.features.reviews') },
  ];

  return (
    <section className="hero-gradient relative overflow-hidden pb-16 pt-28 text-white sm:pt-32 lg:pb-24 lg:pt-36">
      <div className="grid-dots pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8">
        <div className="animate-fade-up">
          <span className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-brand-100">
            <MapPin className="size-3.5" aria-hidden /> {t('home.hero.eyebrow')}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {t('home.hero.titleStart')} <span className="text-gradient">{t('home.hero.titleHighlight')}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-brand-100/90">{t('home.hero.subtitle')}</p>

          <form onSubmit={onSubmit} role="search" className="mt-8 flex flex-col gap-2 rounded-3xl bg-white p-2 shadow-[0_20px_60px_rgb(20_5_50/0.4)] sm:flex-row sm:items-center">
            <label className="flex min-h-12 flex-1 items-center gap-2.5 rounded-2xl px-3 text-ink focus-within:bg-surface">
              <Search className="size-5 shrink-0 text-brand-600" aria-hidden />
              <span className="sr-only">{t('home.hero.searchLabel')}</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.hero.searchPlaceholder')} className="w-full bg-transparent placeholder:text-ink-subtle focus:outline-none" />
            </label>
            <span className="hidden h-8 w-px bg-line sm:block" aria-hidden />
            <label className="flex min-h-12 items-center gap-2.5 rounded-2xl px-3 text-ink focus-within:bg-surface sm:w-44">
              <MapPin className="size-5 shrink-0 text-brand-600" aria-hidden />
              <span className="sr-only">{t('home.hero.areaLabel')}</span>
              <input value={area} onChange={(e) => setArea(e.target.value)} placeholder={t('home.hero.areaPlaceholder')} className="w-full bg-transparent placeholder:text-ink-subtle focus:outline-none" />
            </label>
            <button type="submit" className="min-h-12 rounded-2xl bg-brand-700 px-6 font-semibold text-white transition hover:bg-brand-800">
              {t('home.hero.searchButton')}
            </button>
          </form>
          <p className="mt-3 text-sm text-brand-100/80">{t('home.hero.searchHint')}</p>

          <ul className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-x-6">
            {features.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-medium text-white/90">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10"><Icon className="size-4" aria-hidden /></span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <HeroScene />
      </div>
    </section>
  );
}
