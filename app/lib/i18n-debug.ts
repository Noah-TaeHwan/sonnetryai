/**
 * i18n Debug and Cache Management Utilities
 * 
 * These utilities help debug and resolve i18n issues by:
 * 1. Clearing browser cache (localStorage, cookies)
 * 2. Force reinitializing i18n
 * 3. Validating translation resources
 */

import i18n from './i18n';

export interface I18nDebugInfo {
  currentLanguage: string;
  availableLanguages: string[];
  hasResources: boolean;
  resourceKeys: string[];
  localStorageValue: string | null;
  missingTranslations: string[];
}

/**
 * Clear all i18n-related cache from browser storage
 */
export function clearI18nCache(): void {
  try {
    // Clear localStorage
    const keysToRemove = ['i18nextLng', 'i18next', 'lng'];
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });

    // Clear cookies related to i18n
    document.cookie = 'i18nextLng=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/;';
    document.cookie = 'lng=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/;';

    console.log('🧹 [I18N-DEBUG] Cache cleared successfully');
  } catch (error) {
    console.error('❌ [I18N-DEBUG] Failed to clear cache:', error);
  }
}

/**
 * Force reinitialize i18n with English as default
 */
export async function forceReinitializeI18n(): Promise<void> {
  try {
    console.log('🔄 [I18N-DEBUG] Force reinitializing i18n...');
    
    // Set English in localStorage before reinit
    localStorage.setItem('i18nextLng', 'en');
    
    // Change language to English
    await i18n.changeLanguage('en');
    
    console.log('✅ [I18N-DEBUG] i18n reinitialized successfully');
  } catch (error) {
    console.error('❌ [I18N-DEBUG] Failed to reinitialize i18n:', error);
    throw error;
  }
}

// Count all nested keys in translation object (same as in i18n.ts)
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

/**
 * Validate translation resources and check for missing keys with nested structure analysis
 */
export function validateI18nResources(language: string = 'en'): I18nDebugInfo {
  const debugInfo: I18nDebugInfo = {
    currentLanguage: i18n.language,
    availableLanguages: Object.keys(i18n.services.resourceStore.data || {}),
    hasResources: false,
    resourceKeys: [],
    localStorageValue: localStorage.getItem('i18nextLng'),
    missingTranslations: []
  };

  try {
    const resourceStore = i18n.services.resourceStore;
    const resources = resourceStore.data[language]?.translation || {};
    
    const hasBasicResources = Object.keys(resources).length > 0;
    debugInfo.hasResources = hasBasicResources;
    debugInfo.resourceKeys = Object.keys(resources);

    if (hasBasicResources) {
      // Analyze nested structure
      const { count: nestedKeyCount, keys: allNestedKeys } = countNestedKeys(resources);
      
      console.log('📊 [I18N-DEBUG] Resource structure analysis:', {
        topLevelKeys: Object.keys(resources).length,
        totalNestedKeys: nestedKeyCount,
        nestedKeysSample: allNestedKeys.slice(0, 20),
        resourceStructure: Object.keys(resources).map(key => ({
          key,
          type: typeof resources[key],
          hasChildren: typeof resources[key] === 'object',
          childKeys: typeof resources[key] === 'object' ? Object.keys(resources[key] || {}) : []
        }))
      });
    }

    // Check for common editor keys
    const criticalKeys = [
      'editor.writing',
      'editor.story', 
      'editor.aiAssistant',
      'editor.modes.focus',
      'editor.modes.normal',
      'common.close',
      'editor.explorer.newChapter',
      'editor.explorer.rename',
      'editor.explorer.delete'
    ];

    const workingKeys: string[] = [];
    criticalKeys.forEach(key => {
      const translation = i18n.t(key, { lng: language });
      if (translation === key) {
        debugInfo.missingTranslations.push(key);
      } else {
        workingKeys.push(key);
      }
    });

    console.log('🔍 [I18N-DEBUG] Resource validation:', {
      ...debugInfo,
      workingKeys,
      translationTests: criticalKeys.map(key => ({
        key,
        translation: i18n.t(key, { lng: language }),
        isWorking: i18n.t(key, { lng: language }) !== key
      }))
    });
  } catch (error) {
    console.error('❌ [I18N-DEBUG] Failed to validate resources:', error);
  }

  return debugInfo;
}

/**
 * Complete i18n reset: clear cache, reinitialize, and validate
 */
export async function resetI18nComplete(): Promise<I18nDebugInfo> {
  console.log('🚀 [I18N-DEBUG] Starting complete i18n reset...');
  
  // Step 1: Clear cache
  clearI18nCache();
  
  // Step 2: Reinitialize
  await forceReinitializeI18n();
  
  // Step 3: Force page reload to ensure clean state
  setTimeout(() => {
    console.log('🔄 [I18N-DEBUG] Reloading page for clean state...');
    window.location.reload();
  }, 1000);
  
  // Step 4: Validate (before reload)
  return validateI18nResources('en');
}

/**
 * Quick diagnostic function to log i18n status
 */
export function diagnoseI18n(): void {
  console.group('🔍 [I18N-DEBUG] Current i18n Status');
  
  console.log('Language:', i18n.language);
  console.log('localStorage:', localStorage.getItem('i18nextLng'));
  console.log('Resources:', i18n.services.resourceStore.data);
  console.log('Options:', i18n.options);
  
  // Test translations
  const testKeys = ['editor.writing', 'editor.story', 'common.close'];
  testKeys.forEach(key => {
    console.log(`${key}:`, i18n.t(key));
  });
  
  console.groupEnd();
}

/**
 * Hook to expose debug functions to browser console
 * Only works in development
 */
export function exposeDebugFunctions(): void {
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    (window as any).i18nDebug = {
      clear: clearI18nCache,
      reinit: forceReinitializeI18n,
      validate: validateI18nResources,
      reset: resetI18nComplete,
      diagnose: diagnoseI18n
    };
    
    console.log('🛠️ [I18N-DEBUG] Debug functions exposed: window.i18nDebug');
    console.log('Available commands: clear(), reinit(), validate(), reset(), diagnose()');
  }
}