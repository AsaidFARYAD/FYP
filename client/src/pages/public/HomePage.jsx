// Public home page (SDD Fig. 4.2 public pages), visual direction B "Trusted Local".
import { useTranslation } from 'react-i18next';
import SearchBar from '../../components/providers/SearchBar.jsx';
import CategoryGrid from '../../components/providers/CategoryGrid.jsx';
import ProviderCard from '../../components/providers/ProviderCard.jsx';
import ProvidersMap from '../../components/providers/ProvidersMap.jsx';
import Button from '../../components/ui/Button.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { searchProviders } from '../../api/search.js';
import { useLoad } from '../../hooks/useLoad.js';
import { useServiceCategories } from '../../hooks/useServiceCategories.js';
import heroPhoto from '../../assets/photos/electrician.jpg';
import joinPhoto from '../../assets/photos/carpenter.jpg';

const TRUST = [
  { icon: 'shield', title: 'trust.verifiedTitle', text: 'trust.verifiedText' },
  { icon: 'handshake', title: 'trust.compareTitle', text: 'trust.compareText' },
  { icon: 'languages', title: 'trust.languageTitle', text: 'trust.languageText' },
];

function SectionHeading({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[38px] sm:leading-tight">{title}</h2>
        {subtitle && <p className="text-base text-stone">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export default function HomePage() {
  const { t } = useTranslation();
  const categoryState = useServiceCategories(); // shared by the search bar and the grid
  // The four best-rated verified providers (Bayesian rating, BR-3), from the normal search.
  const top = useLoad(() => searchProviders({ verified: true, sort: 'best' }), []);
  const topProviders = top.status === 'ready' ? top.data.providers.slice(0, 4) : [];
  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-[1280px] px-5 pt-2 lg:px-8">
        <div className="relative overflow-hidden rounded-xl">
          <img src={heroPhoto} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06170f]/95 via-[#06170f]/60 to-[#06170f]/20 lg:bg-gradient-to-r rtl:lg:bg-gradient-to-l" aria-hidden="true" />
          <div className="relative flex flex-col gap-8 px-5 pb-6 pt-16 sm:px-10 lg:min-h-[600px] lg:justify-between lg:px-16 lg:pb-14 lg:pt-20">
            <div className="flex max-w-[660px] flex-col gap-5">
              <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-saffron">
                <span className="h-0.5 w-7 bg-saffron" aria-hidden="true" />
                {t('home.eyebrow')}
              </p>
              <h1 className="hero-title font-display text-[40px] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-[66px]">
                {t('home.title')}
              </h1>
              <p className="max-w-[560px] text-base leading-relaxed text-white/85 sm:text-lg">{t('home.subtitle')}</p>
            </div>
            <div className="max-w-[920px]"><SearchBar categories={categoryState.categories} /></div>
          </div>
        </div>
      </section>

      {/* Trust row */}
      <section className="mx-auto grid max-w-[1280px] gap-6 px-5 py-11 sm:grid-cols-3 lg:gap-12 lg:px-8">
        {TRUST.map((item) => (
          <div key={item.title} className="flex items-start gap-4">
            <span className="grid size-13 shrink-0 place-items-center rounded-full bg-forest-tint text-forest"><Icon name={item.icon} size={24} /></span>
            <div className="flex flex-col gap-1">
              <h2 className="text-[17px] font-semibold text-ink">{t(item.title)}</h2>
              <p className="text-[15px] leading-relaxed text-stone">{t(item.text)}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Categories */}
      <section className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 pb-14 pt-4 lg:px-8">
        <SectionHeading title={t('categories.title')} />
        <CategoryGrid state={categoryState} />
      </section>

      {/* Providers on the map (D-80): see who works nearby without leaving the home page */}
      <section className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 pb-14 lg:px-8">
        <SectionHeading title={t('providers.mapTitle')} subtitle={t('providers.mapSubtitle')} />
        <ProvidersMap />
      </section>

      {/* Top-rated providers: real search results; hidden while there are none */}
      {topProviders.length > 0 && (
        <section className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 pb-16 lg:px-8">
          <SectionHeading title={t('providers.topTitle')} subtitle={t('providers.topSubtitle')}>
            <Button to="/search" variant="secondary" icon="arrow">{t('providers.seeAll')}</Button>
          </SectionHeading>
          <div className="grid gap-4 xl:grid-cols-2">
            {topProviders.map((p) => <ProviderCard key={p.id} provider={p} />)}
          </div>
        </section>
      )}

      {/* Join band */}
      <section className="mx-auto max-w-[1280px] px-5 pb-16 lg:px-8">
        <div className="grid overflow-hidden rounded-xl bg-forest-dark text-white lg:grid-cols-2">
          <div className="flex flex-col gap-5 p-8 sm:p-12">
            <h2 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{t('join.title')}</h2>
            <p className="max-w-md text-base leading-relaxed text-white/80">{t('join.text')}</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="light" size="lg" icon="wrench" to="/register?role=provider">{t('join.provider')}</Button>
              <Button variant="ghost" size="lg" icon="store" to="/register?role=shop_owner" className="!text-white ring-1 ring-inset ring-white/40 hover:!bg-white/10">{t('join.shop')}</Button>
            </div>
          </div>
          <img src={joinPhoto} alt="" loading="lazy" className="h-64 w-full object-cover lg:h-full" />
        </div>
      </section>
    </>
  );
}
