// Signed-in member's menu: name, role, account page and log out.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../ui/Icon.jsx';

export default function AccountMenu() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!user) return null;
  const initial = user.name.trim().charAt(0).toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('nav.account')}
        className="grid size-10 place-items-center rounded-full bg-forest-tint text-base font-bold text-forest hover:ring-2 hover:ring-forest/30"
      >
        {initial}
      </button>
      {open && (
        <div role="menu" className="absolute end-0 z-50 mt-2 w-64 rounded-md border border-line bg-card p-1.5 shadow-[0_12px_32px_rgb(28_27_23/0.14)]">
          <div className="border-b border-line px-3 pb-2.5 pt-1.5">
            <p className="truncate text-base font-semibold text-ink">{user.name}</p>
            <p className="text-sm text-stone">{t(`auth.roles.${user.role}`)}</p>
          </div>
          <Link role="menuitem" to="/account" onClick={() => setOpen(false)} className="mt-1 flex min-h-10 items-center gap-2 rounded-sm px-3 text-[15px] font-semibold text-ink hover:bg-sunken">
            <Icon name="user" size={18} />{t('nav.account')}
          </Link>
          {/* After logging out, the app reloads at the home page: nothing of the member
              stays in memory, and a protected page cannot send us to /login instead. */}
          <button
            role="menuitem"
            type="button"
            onClick={() => { logout(); window.location.replace('/'); }}
            className="flex min-h-10 w-full items-center gap-2 rounded-sm px-3 text-start text-[15px] font-semibold text-danger hover:bg-danger-tint"
          >
            <Icon name="logout" size={18} />{t('nav.logout')}
          </button>
        </div>
      )}
    </div>
  );
}
