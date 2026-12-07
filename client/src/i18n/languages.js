// The single list of UI languages. This is interface translation only, and is
// separate from the AI service, which understands English and Roman Urdu job text
// (SDD 1.5). Every UI string lives in ./locales/<code>.json, and all three files
// must have the same keys.

export const LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', short: 'EN', dir: 'ltr' },
  { code: 'ur', label: 'اردو', short: 'اردو', dir: 'rtl' },
  { code: 'hi', label: 'हिन्दी', short: 'हिन्दी', dir: 'ltr' },
]);

export const DEFAULT_LANGUAGE = 'en';
