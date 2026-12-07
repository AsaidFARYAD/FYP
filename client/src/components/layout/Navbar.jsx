// Top navigation shared by all public pages (UI-1). On the homepage it starts
// transparent over the purple hero and turns into a white glass bar when scrolling.
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Menu, X, Plus } from 'lucide-react';
import { Logo } from './Logo.jsx';
import { LanguageSelector } from './LanguageSelector.jsx';
import { Button } from '../ui/index.js';
import { cn } from '../../utils/cn.js';

const LINKS = [
  { to: '/categories', key: 'nav.categories' },
  { to: '/search', key: 'nav.findServices' },
  { to: '/shops', key: 'nav.shops' },
];

export function Navbar({ overHero = false }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const light = overHero && !scrolled && !menuOpen;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition duration-300',
        light ? 'bg-transparent' : 'glass shadow-soft'
      )}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:h-18 lg:px-8" aria-label={t('nav.main')}>
        <Logo light={light} />

        <ul className="ms-6 hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                className={({ isActive }) => cn(
                  'rounded-xl px-3.5 py-2 text-sm font-semibold transition',
                  light ? 'text-white/85 hover:bg-white/10 hover:text-white' : 'text-ink-muted hover:bg-brand-50 hover:text-brand-800',
                  isActive && (light ? 'text-white' : 'text-brand-800')
                )}
              >
                {t(link.key)}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
          <LanguageSelector light={light} />
          <div className="hidden items-center gap-2 md:flex">
            <Button variant={light ? 'glass' : 'ghost'} size="sm" to="/login">{t('nav.login')}</Button>
            <Button variant={light ? 'light' : 'primary'} size="sm" icon={Plus} to="/jobs/new">{t('nav.postJob')}</Button>
          </div>
          <button
            type="button"
            className={cn('grid size-10 place-items-center rounded-xl lg:hidden', light ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-brand-50')}
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={t('nav.menu')}
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-line bg-white px-4 pb-5 pt-2 shadow-lift lg:hidden">
          <ul className="flex flex-col">
            {LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className="flex min-h-12 items-center rounded-xl px-3 font-semibold text-ink hover:bg-brand-50">
                  {t(link.key)}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" to="/login">{t('nav.login')}</Button>
            <Button to="/register">{t('nav.signup')}</Button>
          </div>
          <Button variant="secondary" icon={Plus} to="/jobs/new" className="mt-2 w-full">{t('nav.postJob')}</Button>
        </div>
      )}
    </header>
  );
}
