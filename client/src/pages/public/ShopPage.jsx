// Public shop page (FR-5.1 to FR-5.5, FR-7.2, FR-7.3, FR-7.6): details, open/closed
// status, call/WhatsApp/directions links, current offers, products and services,
// reviews, and a report link. Only approved shops are shown (BR-9).
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchShop, fetchMyShop } from '../../api/shops.js';
import { fetchMyReview } from '../../api/reviews.js';
import { useLoad } from '../../hooks/useLoad.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { categoryName, formatDate, formatPrice } from '../../utils/format.js';
import { ShopLogo, OpenBadge, ContactLinks } from '../../components/shops/ShopParts.jsx';
import ReviewForm from '../../components/reviews/ReviewForm.jsx';
import ReviewList from '../../components/reviews/ReviewList.jsx';
import ReportButton from '../../components/reviews/ReportButton.jsx';
import MapView from '../../components/map/MapView.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Rating from '../../components/ui/Rating.jsx';
import { DAYS } from '../../utils/shops.js';

// FR-7.2: any member except the owner reviews a shop once and can edit it (D-59).
function ShopReview({ shop, onSaved }) {
  const { t } = useTranslation();
  const { isSignedIn, role } = useAuth();
  const mine = useLoad(() => (isSignedIn && role !== 'admin' ? fetchMyReview({ shopId: shop.id }) : Promise.resolve(null)), [shop.id, isSignedIn]);
  // A shop owner cannot review their own shop.
  const ownShop = useLoad(() => (role === 'shop_owner' ? fetchMyShop() : Promise.resolve(null)), [role]);
  if (!isSignedIn) return <Button variant="secondary" to="/login" className="self-start">{t('reviews.loginToReview')}</Button>;
  if (role === 'admin' || mine.status !== 'ready' || ownShop.status !== 'ready' || ownShop.data?.id === shop.id) return null;
  return (
    <ReviewForm key={mine.data?.id ?? 'new'} target={{ targetType: 'shop', shopId: shop.id }} existing={mine.data}
      title={t(mine.data ? 'reviews.editTitle' : 'reviews.shopTitle')} text={t('reviews.shopText')}
      onSaved={(review) => { mine.setData(review); onSaved(); }} />
  );
}

export default function ShopPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { status, data: shop, error, reload } = useLoad(() => fetchShop(id), [id]);
  const reviewsKey = useMemo(() => ({ shopId: id }), [id]);

  if (status === 'loading') return <p className="px-5 py-24 text-center text-stone">{t('auth.working')}</p>;
  if (status === 'error') {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">{t(error.status === 404 || error.status === 400 ? 'shops.missing' : 'auth.errors.network')}</h1>
        <Button variant="secondary" to="/shops">{t('shops.back')}</Button>
      </section>
    );
  }

  const timings = DAYS.map((day) => ({ day, t: shop.timings.find((x) => x.day === day) }));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10 lg:px-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <ShopLogo logo={shop.logo} name={shop.name} className="size-32 shrink-0 rounded-lg" />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-semibold text-ink">{shop.name}</h1>
          {shop.category && <p className="text-base text-stone">{categoryName(shop.category, i18n.language)}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <OpenBadge isOpen={shop.isOpenNow} />
            {shop.ratingCount > 0 ? <Rating score={shop.ratingAvg} count={shop.ratingCount} /> : <span className="text-sm text-stone">{t('providers.noReviews')}</span>}
          </div>
          {shop.address && <p className="flex items-center gap-1 text-sm text-stone"><Icon name="pin" size={15} />{shop.address}</p>}
        </div>
      </header>

      <ContactLinks shop={shop} />

      {shop.promotions.length > 0 && (
        <section className="flex flex-col gap-2 rounded-lg border border-saffron/40 bg-saffron-tint p-5">
          <h2 className="text-xl font-semibold text-ink">{t('shops.offers')}</h2>
          <ul className="flex flex-col gap-1">
            {shop.promotions.map((p) => (
              <li key={p.id} className="text-base text-ink">{p.title} <span className="ltr-nums text-sm text-stone">({t('promotions.until', { date: formatDate(p.endDate) })})</span></li>
            ))}
          </ul>
        </section>
      )}

      {shop.description && <p className="whitespace-pre-line text-base leading-relaxed text-ink/90">{shop.description}</p>}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-ink">{t('shops.catalogue')}</h2>
        {shop.items.length === 0 && <p className="text-stone">{t('catalogue.none')}</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {shop.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-lg border border-line bg-card p-3">
              {item.picture ? <img src={item.picture} alt="" loading="lazy" className="size-16 rounded-md object-cover" /> : <span className="size-16 rounded-md bg-sunken" />}
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-ink">{item.name}</p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-stone">
                  {item.price != null && <span className="ltr-nums">{formatPrice(item.price)}</span>}
                  {!item.isAvailable && <Badge tone="neutral">{t('catalogue.unavailable')}</Badge>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold text-ink">{t('shopForm.timings')}</h2>
          {shop.timings.length === 0 ? <p className="text-stone">{t('shops.noTimings')}</p> : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              {timings.map(({ day, t: hours }) => (
                <div key={day} className="contents">
                  <dt className="text-stone">{t(`shopForm.days.${day}`)}</dt>
                  <dd className="ltr-nums text-ink">{hours ? `${hours.open} – ${hours.close}` : t('shopForm.closed')}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
        {shop.location && <MapView point={shop.location} label={shop.name} className="h-64" />}
      </div>

      {shop.photos.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-ink">{t('shops.photos')}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shop.photos.map((url) => <li key={url}><img src={url} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" /></li>)}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-ink">{t('reviews.title')}</h2>
        <ShopReview shop={shop} onSaved={reload} />
        <ReviewList key={shop.ratingCount + shop.ratingAvg} target={reviewsKey} />
      </section>
      <ReportButton targetType="shop" targetId={shop.id} />
    </div>
  );
}
