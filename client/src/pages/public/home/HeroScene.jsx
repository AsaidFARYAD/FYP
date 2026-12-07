// Decorative 3D-inspired illustration for the hero: floating, tilted cards that show
// how the platform works (AI category suggestion, a matched provider, an offer).
// Pure CSS transforms and animation (PER-3). Hidden from screen readers because it
// is illustration, not content.
import { useTranslation } from 'react-i18next';
import { BadgeCheck, Sparkles, MapPin, Star, HandCoins, CircleCheck } from 'lucide-react';

export function HeroScene() {
  const { t } = useTranslation();
  return (
    <div className="scene-3d relative mx-auto h-[360px] w-full max-w-[520px] sm:h-[440px]" aria-hidden>
      {/* soft glow behind the cards */}
      <div className="absolute inset-10 rounded-full bg-brand-400/40 blur-3xl" />

      {/* Main card: a job request with the AI category suggestion */}
      <div className="card-tilt absolute inset-x-6 top-10 sm:inset-x-10">
        <div className="rounded-3xl bg-white p-5 shadow-[0_30px_80px_rgb(20_5_50/0.45)] sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">{t('home.scene.describe')}</p>
          <p className="mt-2 rounded-2xl bg-surface p-3 text-sm text-ink" dir="ltr" lang="ur-Latn">
            Ghar ka AC cooling nahi kar raha, pani bhi tapak raha hai.
          </p>
          <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
            <Sparkles className="size-4" /> {t('home.scene.aiSuggests')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-brand-700 px-3 py-1 text-xs font-semibold text-white">
              {t('home.scene.acRepair')} <span className="ltr-nums opacity-80">92%</span>
            </span>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
              {t('home.scene.electrician')} <span className="ltr-nums opacity-70">5%</span>
            </span>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-brand-50">
            <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-brand-500 to-brand-800" />
          </div>
        </div>
      </div>

      {/* Floating provider card */}
      <div className="absolute -top-2 end-0 w-56 animate-float sm:end-2">
        <div className="glass rounded-2xl p-3.5 shadow-lift">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-900 text-sm font-bold text-white">MA</span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate text-sm font-bold text-ink">
                Muhammad Asif <BadgeCheck className="size-4 shrink-0 text-brand-600" />
              </p>
              <p className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-0.5 ltr-nums"><Star className="size-3 fill-amber-400 text-amber-400" />4.8</span>
                <span className="inline-flex items-center gap-0.5"><MapPin className="size-3" /><span className="ltr-nums">1.2 km</span></span>
              </p>
            </div>
          </div>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[11px] font-semibold text-success-700">
            <span className="size-1.5 rounded-full bg-current" /> {t('availability.available')}
          </p>
        </div>
      </div>

      {/* Floating offer card */}
      <div className="absolute bottom-6 start-0 w-52 animate-float-slow [animation-delay:-3s] sm:bottom-10">
        <div className="glass rounded-2xl p-3.5 shadow-lift">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-700"><HandCoins className="size-4" /> {t('home.scene.newOffer')}</p>
          <p className="mt-1 text-xl font-extrabold text-brand-950 ltr-nums">Rs. 2,500</p>
          <p className="text-xs text-ink-muted">{t('home.scene.offerTime')}</p>
        </div>
      </div>

      {/* Floating status pill */}
      <div className="absolute bottom-0 end-4 animate-float [animation-delay:-1.5s] sm:end-10">
        <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-success-700 shadow-lift">
          <CircleCheck className="size-4.5" /> {t('home.scene.assigned')}
        </div>
      </div>
    </div>
  );
}
