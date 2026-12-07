import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Logo } from './Logo.jsx';

export function Footer() {
  const { t } = useTranslation();
  const groups = [
    {
      title: t('footer.explore'),
      links: [
        { to: '/categories', label: t('nav.categories') },
        { to: '/search', label: t('nav.findServices') },
        { to: '/shops', label: t('nav.shops') },
      ],
    },
    {
      title: t('footer.join'),
      links: [
        { to: '/register?role=user', label: t('footer.joinUser') },
        { to: '/register?role=provider', label: t('footer.joinProvider') },
        { to: '/register?role=shop_owner', label: t('footer.joinShop') },
      ],
    },
  ];

  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr] lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-ink-muted">{t('footer.tagline')}</p>
        </div>
        {groups.map((g) => (
          <div key={g.title}>
            <h2 className="text-sm font-bold text-ink">{g.title}</h2>
            <ul className="mt-3 space-y-2">
              {g.links.map((l) => (
                <li key={l.to}><Link to={l.to} className="text-sm text-ink-muted hover:text-brand-800">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-ink-subtle sm:px-6 lg:px-8">
          {t('footer.project')}
        </p>
      </div>
    </footer>
  );
}
