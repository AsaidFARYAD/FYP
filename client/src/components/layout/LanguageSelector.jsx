// Language selector in the top navigation: English, اردو (RTL), हिन्दी.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages, Check, ChevronDown } from 'lucide-react';
import { LANGUAGES } from '../../i18n/languages.js';
import { cn } from '../../utils/cn.js';

export function LanguageSelector({ light = false, className }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const current = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (code) => {
    i18n.changeLanguage(code);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('language.select')}: ${current.label}`}
        className={cn(
          'inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition',
          light ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-brand-50'
        )}
      >
        <Languages className="size-4.5" aria-hidden />
        <span>{current.label}</span>
        <ChevronDown className={cn('size-4 transition', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <ul role="listbox" aria-label={t('language.select')} className="absolute end-0 top-full z-50 mt-2 w-44 rounded-2xl border border-line bg-white p-1.5 shadow-lift animate-fade-up">
          {LANGUAGES.map((lang) => {
            const selected = lang.code === current.code;
            return (
              <li key={lang.code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  lang={lang.code}
                  dir={lang.dir}
                  onClick={() => choose(lang.code)}
                  className={cn(
                    'flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-3 text-start text-sm transition',
                    selected ? 'bg-brand-50 font-semibold text-brand-800' : 'text-ink hover:bg-surface'
                  )}
                >
                  {lang.label}
                  {selected && <Check className="size-4" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
