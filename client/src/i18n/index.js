// i18next set-up. All UI text lives in ./locales/<code>.json (one central place).
// Switching language also sets <html lang> and <html dir>, so Urdu flips the whole
// layout to right-to-left. The choice is remembered in localStorage.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ur from './locales/ur.json';
import hi from './locales/hi.json';
import { LANGUAGES, DEFAULT_LANGUAGE } from './languages.js';

const STORAGE_KEY = 'ch.language';
const supported = LANGUAGES.map((l) => l.code);

function initialLanguage() {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  return supported.includes(saved) ? saved : DEFAULT_LANGUAGE;
}

export function applyDocumentLanguage(code) {
  const lang = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
  document.documentElement.lang = lang.code;
  document.documentElement.dir = lang.dir;
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ur: { translation: ur }, hi: { translation: hi } },
  lng: initialLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: supported,
  interpolation: { escapeValue: false }, // React already escapes output
  returnNull: false,
});

applyDocumentLanguage(i18n.language);

i18n.on('languageChanged', (code) => {
  applyDocumentLanguage(code);
  try { localStorage.setItem(STORAGE_KEY, code); } catch { /* private mode */ }
});

export default i18n;
