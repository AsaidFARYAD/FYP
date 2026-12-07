// Common navigation bar for every role (UI-1): logo, role links, language, and either
// log in / sign up (guest) or the notification bell and account (signed in).
// On small screens the links move into a menu panel.
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { linksForRole, ROLES } from '../../routes/navigation.js';
import Logo from './Logo.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import LanguageSwitcher from '../ui/LanguageSwitcher.jsx';

export default function NavBar({ role = ROLES.GUEST, unread = 0 }) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const links = linksForRole(role);
  const guest = role === ROLES.GUEST;

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const linkClass = ({ isActive }) =>
    `whitespace-nowrap rounded-md px-1 py-2 text-[15px] font-semibold transition-colors ${isActive ? 'text-forest' : 'text-ink hover:text-forest'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-[76px] max-w-[1280px] items-center justify-between gap-6 px-5 lg:px-8">
        <Logo />

        <nav aria-label={t('nav.main')} className="hidden xl:block">
          <ul className="flex items-center gap-8">
            {links.map((l) => (
              <li key={l.key}><NavLink to={l.to} className={linkClass}>{t(`nav.${l.key}`)}</NavLink></li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:block"><LanguageSwitcher /></div>
          {guest ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" to="/login">{t('nav.login')}</Button>
              <Button to="/register">{t('nav.signup')}</Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" to="/notifications" className="relative !px-2.5" aria-label={t('nav.notifications')}>
                <Icon name="bell" size={22} />
                {unread > 0 && (
                  <span className="ltr-nums absolute end-1 top-1 grid min-w-5 place-items-center rounded-full border-2 border-cream bg-danger px-1 text-xs font-bold text-white">
                    {unread}
                  </span>
                )}
              </Button>
              <Button variant="ghost" to="/account" className="!px-0" aria-label={t('nav.account')}>
                <span className="grid size-10 place-items-center rounded-full bg-forest-tint text-forest"><Icon name="user" /></span>
              </Button>
            </>
          )}
          <button
            type="button"
            className="grid size-10 place-items-center rounded-md text-ink hover:bg-sunken xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? t('nav.close') : t('nav.menu')}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={24} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-line bg-cream px-5 pb-6 pt-3 xl:hidden">
          <nav aria-label={t('nav.main')}>
            <ul className="flex flex-col">
              {links.map((l) => (
                <li key={l.key}>
                  <NavLink to={l.to} className={({ isActive }) => `flex min-h-12 items-center border-b border-line text-base font-semibold ${isActive ? 'text-forest' : 'text-ink'}`}>
                    {t(`nav.${l.key}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            {guest && (
              <>
                <Button variant="secondary" to="/login">{t('nav.login')}</Button>
                <Button to="/register">{t('nav.signup')}</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
