// i18next set-up for the three UI languages (D-6). The chosen language is remembered in
// localStorage, and <html lang> and <html dir> follow it, so Urdu switches the whole page
// to right-to-left.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ur from './locales/ur.json';
import hi from './locales/hi.json';
import { LANGUAGES, DEFAULT_LANGUAGE } from './languages.js';

const STORAGE_KEY = 'ch.language';

function savedLanguage() {
  try {
    const code = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some((l) => l.code === code) ? code : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function applyToDocument(code) {
  const lang = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
  document.documentElement.lang = lang.code;
  document.documentElement.dir = lang.dir;
  try {
    localStorage.setItem(STORAGE_KEY, lang.code);
  } catch {
    // Private browsing can block storage; the language still changes for this visit.
  }
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ur: { translation: ur }, hi: { translation: hi } },
  lng: savedLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false }, // React already escapes text.
});

applyToDocument(i18n.language);
i18n.on('languageChanged', applyToDocument);

export default i18n;
