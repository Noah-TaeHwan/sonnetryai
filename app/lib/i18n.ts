import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import koTranslation from '~/locales/ko/translation.json';
import enTranslation from '~/locales/en/translation.json';

const resources = {
  ko: {
    translation: koTranslation
  },
  en: {
    translation: enTranslation
  }
};

// Only initialize language detection on the client
const detectionOptions = typeof window !== 'undefined' 
  ? {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage']
    }
  : {
      order: [],
      caches: []
    };

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'ko',
    lng: 'ko', // Set default language explicitly
    interpolation: {
      escapeValue: false
    },
    detection: detectionOptions,
    react: {
      useSuspense: false // Prevent suspense for SSR
    }
  });

export default i18n;