import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { getLanguageFromCookies, getCookie, getLanguageFromStorage } from './cookie-utils';

// Static imports for translation resources
import koTranslation from '../locales/ko/translation.json';
import enTranslation from '../locales/en/translation.json';

// Static resources - available immediately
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
  const defaultLang = 'en';
  
  if (typeof window === 'undefined') {
    // Server-side: Cookie detection will be handled in loader, use default
    return defaultLang;
  }
  
  // Client-side: Use localStorage-first detection with same default
  const detectedLanguage = getLanguageFromStorage();
  const finalLng = detectedLanguage || defaultLang;
  
  console.log('🔍 [I18N] detectLanguage - detected:', detectedLanguage, 'final:', finalLng);
  return finalLng;
}

// Count all nested keys in translation object
function countNestedKeys(obj: any, prefix: string = ''): { count: number; keys: string[] } {
  let count = 0;
  const keys: string[] = [];
  
  for (const key in obj) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      // Recursive count for nested objects
      const nested = countNestedKeys(obj[key], fullKey);
      count += nested.count;
      keys.push(...nested.keys);
    } else {
      // Leaf node - actual translation key
      count++;
      keys.push(fullKey);
    }
  }
  
  return { count, keys };
}

// Validate that resources are properly loaded with nested structure awareness
function validateResources(language: string): boolean {
  try {
    const resources = i18n.services.resourceStore.data[language]?.translation;
    const hasBasicResources = resources && Object.keys(resources).length > 0;
    
    if (!hasBasicResources) {
      console.log(`🔍 [I18N] Resource validation for ${language}: No resources found`);
      return false;
    }
    
    // Count nested keys
    const { count: nestedKeyCount, keys: allKeys } = countNestedKeys(resources);
    const topLevelKeyCount = Object.keys(resources).length;
    
    // Test critical translation keys
    const criticalKeys = [
      'editor.writing',
      'editor.story', 
      'editor.aiAssistant',
      'editor.modes.focus',
      'editor.modes.normal',
      'common.close'
    ];
    
    const missingKeys: string[] = [];
    const workingKeys: string[] = [];
    
    criticalKeys.forEach(key => {
      const translation = i18n.t(key, { lng: language });
      if (translation === key) {
        missingKeys.push(key);
      } else {
        workingKeys.push(key);
      }
    });
    
    const validationResult = {
      hasResources: hasBasicResources,
      topLevelKeys: topLevelKeyCount,
      totalNestedKeys: nestedKeyCount,
      sampleTopLevelKeys: Object.keys(resources).slice(0, 5),
      sampleNestedKeys: allKeys.slice(0, 10),
      criticalKeysWorking: workingKeys.length,
      criticalKeysMissing: missingKeys.length,
      missingKeys: missingKeys.length > 0 ? missingKeys : undefined,
      workingKeys: workingKeys.length > 0 ? workingKeys : undefined
    };
    
    console.log(`🔍 [I18N] Resource validation for ${language}:`, validationResult);
    
    // Consider resources valid if we have nested keys and most critical keys work
    const isValid = nestedKeyCount > 50 && missingKeys.length < criticalKeys.length;
    
    if (!isValid) {
      console.warn(`⚠️ [I18N] Resource validation failed for ${language}:`, {
        reason: nestedKeyCount <= 50 ? 'Too few nested keys' : 'Too many critical keys missing',
        nestedKeyCount,
        missingCriticalKeys: missingKeys.length
      });
    }
    
    return isValid;
  } catch (error) {
    console.error(`❌ [I18N] Failed to validate resources for ${language}:`, error);
    return false;
  }
}

// Simple synchronous initialization
function initializeI18n(): void {
  const initialLng = detectLanguage();
  
  console.log('🚀 [I18N] Starting synchronous initialization...', {
    initialLng,
    resourcesAvailable: Object.keys(resources)
  });
  
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources,
      lng: initialLng,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false
      },
      react: {
        useSuspense: false
      },
      debug: true,
      detection: {
        order: ['localStorage', 'cookie', 'navigator'],
        lookupLocalStorage: 'i18nextLng',
        lookupCookie: 'i18nextLng',
        caches: ['localStorage', 'cookie'],
        excludeCacheFor: ['cimode'],
        checkWhitelist: true,
      },
      supportedLngs: ['ko', 'en'],
      nonExplicitSupportedLngs: false,
    });
  
  console.log('✅ [I18N] Synchronous initialization complete:', {
    language: i18n.language,
    resourcesAvailable: Object.keys(i18n.services.resourceStore.data || {})
  });
  
  // Validate resources after initialization
  const validationResult = validateResources(i18n.language);
  if (!validationResult) {
    console.warn('⚠️ [I18N] Resource validation failed after initialization');
  } else {
    console.log('✅ [I18N] Resource validation passed');
  }
}

// Simple re-initialization function
export function reinitializeI18n(): void {
  const currentLanguage = detectLanguage();
  
  console.log('🔄 [I18N] Reinitializing i18n:', {
    current: i18n.language,
    target: currentLanguage
  });
  
  i18n.changeLanguage(currentLanguage);
}

// Client-side initialization - Initialize immediately and synchronously
if (typeof window !== 'undefined') {
  console.log('🌐 [I18N] Client-side module loaded, starting synchronous initialization...');
  
  // Initialize immediately
  initializeI18n();
  
  // Expose debug functions in development
  if (process.env.NODE_ENV === 'development') {
    import('./i18n-debug').then(({ exposeDebugFunctions }) => {
      exposeDebugFunctions();
    }).catch(error => {
      console.log('Debug functions not available:', error.message);
    });
  }
} else {
  console.log('🔍 [I18N] Server-side module loaded, skipping client initialization');
}

export default i18n;