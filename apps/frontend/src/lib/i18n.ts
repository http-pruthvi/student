import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';

// Supported languages based on requirements
export const supportedLanguages = {
  en: 'English',
  hi: 'हिंदी', // Hindi
  bn: 'বাংলা', // Bengali
  ta: 'தமிழ்', // Tamil
  te: 'తెలుగు', // Telugu
  mr: 'मराठी', // Marathi
  kn: 'ಕನ್ನಡ', // Kannada
  gu: 'ગુજરાતી', // Gujarati
  ml: 'മലയാളം', // Malayalam
  pa: 'ਪੰਜਾਬੀ', // Punjabi
};

// RTL languages
export const rtlLanguages = ['ur']; // Add Urdu if needed in future

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: process.env.NODE_ENV === 'development',
    
    interpolation: {
      escapeValue: false, // React already escapes values
    },

    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },

    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },

    supportedLngs: Object.keys(supportedLanguages),
    
    react: {
      useSuspense: false, // Disable suspense for SSR compatibility
    },

    ns: ['common', 'auth', 'profile', 'dashboard', 'learning', 'community'],
    defaultNS: 'common',
  });

export default i18n;