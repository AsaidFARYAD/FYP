// Small shop pieces shared by the shop search, the public shop page and the owner pages.
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import Badge from '../ui/Badge.jsx';
import Icon from '../ui/Icon.jsx';
import Rating from '../ui/Rating.jsx';
import { categoryName, formatDistance } from '../../utils/format.js';
import { contactLinks } from '../../utils/shops.js';

// FR-5.4: open or closed now, from the timings. null = no timings given.
export function OpenBadge({ isOpen }) {
  const { t } = useTranslation();
  if (isOpen == null) return null;
  return isOpen ? <Badge tone="available">{t('shops.openNow')}</Badge> : <Badge tone="neutral">{t('shops.closedNow')}</Badge>;
}

export function ShopLogo({ logo, name, className }) {
  if (logo) return <img src={logo} alt="" loading="lazy" className={`object-cover ${className}`} />;
  return (
    <span aria-hidden="true" className={`grid place-items-center bg-saffron-tint font-display text-4xl font-semibold text-warning ${className}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

// FR-5.5: one-click call, WhatsApp and map directions. Links open outside the app.
export function ContactLinks({ shop }) {
  const { t } = useTranslation();
  const links = contactLinks(shop);
  const cls = 'inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold ring-[1.5px] ring-inset ring-forest text-forest hover:bg-forest-tint';
  if (!links.call && !links.whatsapp && !links.directions) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.call && <a href={links.call} className={cls}><Icon name="phone" size={18} />{t('shops.call')}</a>}
      {links.whatsapp && <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className={cls}>{t('shops.whatsapp')}</a>}
      {links.directions && <a href={links.directions} target="_blank" rel="noopener noreferrer" className={cls}><Icon name="pin" size={18} />{t('shops.directions')}</a>}
    </div>
  );
}

// A shop in the search results (shape of GET /api/search/shops).
export function ShopCard({ shop }) {
  const { t, i18n } = useTranslation();
  return (
    <article className="flex gap-4 rounded-lg border border-line bg-card p-3">
      <ShopLogo logo={shop.logo} name={shop.name} className="size-24 shrink-0 rounded-md" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 className="font-display text-xl font-semibold text-ink">
          <Link to={`/shops/${shop.id}`} className="hover:underline">{shop.name}</Link>
        </h3>
        {shop.category && <p className="text-sm text-stone">{categoryName(shop.category, i18n.language)}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <OpenBadge isOpen={shop.isOpenNow} />
          {shop.hasPromotion && <Badge tone="busy">{t('shops.hasOffer')}</Badge>}
          {shop.ratingCount > 0 ? <Rating score={shop.ratingAvg} count={shop.ratingCount} /> : <span className="text-sm text-stone">{t('providers.noReviews')}</span>}
          {shop.distanceKm != null && <span className="ltr-nums text-sm text-stone">{formatDistance(shop.distanceKm)}</span>}
        </div>
        {shop.address && <p className="flex items-center gap-1 text-sm text-stone"><Icon name="pin" size={15} />{shop.address}</p>}
      </div>
    </article>
  );
}
