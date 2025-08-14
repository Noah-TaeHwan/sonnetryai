import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLanguageFromCookies, getCookie, getLanguageFromStorage } from './cookie-utils';

import koTranslation from '~/locales/ko/translation.json';
import enTranslation from '~/locales/en/translation.json';

// 🔍 번역 리소스 로딩 디버깅
console.log('🔍 [i18n.ts] ===== 번역 리소스 로딩 디버깅 =====');
console.log('🔍 [i18n.ts] koTranslation 타입:', typeof koTranslation);
console.log('🔍 [i18n.ts] enTranslation 타입:', typeof enTranslation);
console.log('🔍 [i18n.ts] koTranslation.landing.heroTitle1:', koTranslation?.landing?.heroTitle1);
console.log('🔍 [i18n.ts] enTranslation.landing.heroTitle1:', enTranslation?.landing?.heroTitle1);
console.log('🔍 [i18n.ts] koTranslation.landing.demo.exampleSentenceContent:', koTranslation?.landing?.demo?.exampleSentenceContent);
console.log('🔍 [i18n.ts] enTranslation.landing.demo.exampleSentenceContent:', enTranslation?.landing?.demo?.exampleSentenceContent);
console.log('🔍 [i18n.ts] ===============================================');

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
  const timestamp = new Date().toISOString();
  
  if (typeof window === 'undefined') {
    // Server-side: always default to 'ko'
    console.log(`🌐 [${timestamp}] [SERVER] Language detection - Using default:`, 'ko');
    return 'ko';
  }
  
  // Client-side: Use localStorage-first detection with comprehensive debugging
  const detectedLanguage = getLanguageFromStorage();
  const finalLng = detectedLanguage || 'ko';
  
  console.log(`🌐 [${timestamp}] [CLIENT] Language detection - localStorage:`, detectedLanguage, '→ using:', finalLng);
  
  return finalLng;
}

// Force re-initialization function to handle module caching issues
export function reinitializeI18n(): Promise<void> {
  const timestamp = new Date().toISOString();
  console.log(`🌐 [${timestamp}] [CLIENT] ===== FORCE RE-INITIALIZATION =====`);
  
  const currentLanguage = detectLanguage();
  console.log(`🌐 [${timestamp}] [CLIENT] Detected language for re-init:`, currentLanguage);
  console.log(`🌐 [${timestamp}] [CLIENT] Current i18n language before re-init:`, i18n.language);
  
  // Force language change if needed
  if (i18n.language !== currentLanguage) {
    console.log(`🌐 [${timestamp}] [CLIENT] CHANGING language from ${i18n.language} to ${currentLanguage}`);
    return i18n.changeLanguage(currentLanguage).then(() => {
      console.log(`🌐 [${timestamp}] [CLIENT] Language change completed:`, i18n.language);
    });
  } else {
    console.log(`🌐 [${timestamp}] [CLIENT] Language already correct:`, i18n.language);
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
    debug: process.env.NODE_ENV === 'development', // Enable debug logs in development
  })
  .then(() => {
    // 🔍 i18n 초기화 완료 후 리소스 확인
    console.log('🔍 [i18n.ts] ===== i18n 초기화 완료 =====');
    console.log('🔍 [i18n.ts] 초기화된 언어:', i18n.language);
    console.log('🔍 [i18n.ts] hasResourceBundle(ko):', i18n.hasResourceBundle('ko'));
    console.log('🔍 [i18n.ts] hasResourceBundle(en):', i18n.hasResourceBundle('en'));
    console.log('🔍 [i18n.ts] t(landing.heroTitle1):', i18n.t('landing.heroTitle1'));
    console.log('🔍 [i18n.ts] t(landing.demo.exampleSentenceContent):', i18n.t('landing.demo.exampleSentenceContent'));
    console.log('🔍 [i18n.ts] =================================');
  });

// Force re-initialization on every module execution to handle caching
if (typeof window !== 'undefined') {
  const timestamp = new Date().toISOString();
  console.log(`🌐 [${timestamp}] [CLIENT] i18n module executing - checking for cached state`);
  
  // Check if we need to force re-initialization due to caching
  const expectedLanguage = detectLanguage();
  if (i18n.language && i18n.language !== expectedLanguage) {
    console.warn(`🌐 [${timestamp}] [CLIENT] CACHED STATE DETECTED! i18n: ${i18n.language}, expected: ${expectedLanguage}`);
    // Force immediate synchronization
    i18n.changeLanguage(expectedLanguage);
  }
}

export default i18n;