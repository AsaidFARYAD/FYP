// EN / اردو / हिन्दी selector. Changing it re-renders the UI and flips the page direction.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n/languages.js';
import Icon from './Icon.jsx';

export default function LanguageSwitcher({ tone = 'default' }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('language.select')}: ${current.label}`}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors ${
          tone === 'default' ? 'border border-line bg-card text-ink hover:bg-sunken' : 'text-ink hover:bg-sunken'
        }`}
      >
        <Icon name="globe" size={18} />
        <span lang={current.code}>{current.label}</span>
        <Icon name="chevronDown" size={16} className="text-stone" />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t('language.select')}
          className="absolute end-0 z-50 mt-2 w-48 rounded-md border border-line bg-card p-1.5 shadow-[0_12px_32px_rgb(28_27_23/0.14)]"
        >
          {LANGUAGES.map((lang) => {
            const selected = lang.code === current.code;
            return (
              <li key={lang.code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  lang={lang.code}
                  dir={lang.dir}
                  onClick={() => { i18n.changeLanguage(lang.code); setOpen(false); }}
                  className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-sm px-3 text-start text-[15px] font-semibold ${
                    selected ? 'bg-forest-tint text-forest' : 'text-ink hover:bg-sunken'
                  }`}
                >
                  {lang.label}
                  {selected && <Icon name="check" size={16} strokeWidth={2.5} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
