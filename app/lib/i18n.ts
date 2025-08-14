import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLanguageFromCookies, getCookie, getLanguageFromStorage } from './cookie-utils';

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

// Dynamic language detection function for re-initialization
function detectLanguage(): string {
  
  if (typeof window === 'undefined') {
    // Server-side: always default to 'ko'
    return 'ko';
  }
  
  // Client-side: Use localStorage-first detection
  const detectedLanguage = getLanguageFromStorage();
  const finalLng = detectedLanguage || 'ko';
  
  return finalLng;
}

// Force re-initialization function to handle module caching issues
export function reinitializeI18n(): Promise<void> {
  const currentLanguage = detectLanguage();
  
  // Force language change if needed
  if (i18n.language !== currentLanguage) {
    return i18n.changeLanguage(currentLanguage);
  } else {
    return Promise.resolve();
  }
}

// Initial language detection
const initialLng = detectLanguage();

// Initialize i18n with manual language detection (no LanguageDetector)
// This prevents interference from async detection and ensures consistent behavior
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLng, // Use synchronously detected language for both server and client
    fallbackLng: 'ko',
    interpolation: {
      escapeValue: false
    },
    react: {
      useSuspense: false // Prevent suspense for SSR
    },
    debug: false, // Set to true for i18next debug logs
  });

// Force re-initialization on every module execution to handle caching
if (typeof window !== 'undefined') {
  // Check if we need to force re-initialization due to caching
  const expectedLanguage = detectLanguage();
  if (i18n.language && i18n.language !== expectedLanguage) {
    // Force immediate synchronization
    i18n.changeLanguage(expectedLanguage);
  }
}

export default i18n;