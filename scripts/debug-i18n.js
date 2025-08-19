/**
 * Browser Console i18n Debug Script
 * 
 * Paste this into the browser console to debug i18n issues.
 * This script will:
 * 1. Clear all i18n cache
 * 2. Force reinitialize i18n with English
 * 3. Reload the page for clean state
 */

(function() {
  console.log('🚀 Starting i18n debug and reset...');
  
  // Step 1: Clear localStorage
  console.log('🧹 Clearing localStorage...');
  const keysToRemove = ['i18nextLng', 'i18next', 'lng'];
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    console.log(`  - Removed: ${key}`);
  });

  // Step 2: Clear cookies
  console.log('🍪 Clearing cookies...');
  document.cookie = 'i18nextLng=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/;';
  document.cookie = 'lng=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/;';
  console.log('  - Cleared i18n cookies');

  // Step 3: Set English preference
  console.log('🇺🇸 Setting English preference...');
  localStorage.setItem('i18nextLng', 'en');
  console.log('  - localStorage set to "en"');

  // Step 4: Debug current i18n state
  console.log('🔍 Current i18n state:');
  if (typeof window.i18next !== 'undefined') {
    const i18n = window.i18next;
    console.log('  - Current language:', i18n.language);
    console.log('  - Available resources:', Object.keys(i18n.services.resourceStore.data || {}));
    
    // Analyze resource structure
    const resources = i18n.services.resourceStore.data[i18n.language]?.translation || {};
    const topLevelKeys = Object.keys(resources);
    console.log('  - Top-level keys:', topLevelKeys.length, topLevelKeys.slice(0, 10));
    
    // Count nested keys
    function countNested(obj, prefix = '') {
      let count = 0;
      for (const key in obj) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (typeof obj[key] === 'object' && obj[key] !== null) {
          count += countNested(obj[key], fullKey);
        } else {
          count++;
        }
      }
      return count;
    }
    
    const nestedCount = countNested(resources);
    console.log('  - Total nested keys:', nestedCount);
    
    // Test some translations
    const testKeys = [
      'editor.writing', 'editor.story', 'editor.aiAssistant', 
      'editor.modes.focus', 'editor.modes.normal',
      'common.close', 'editor.explorer.newChapter'
    ];
    console.log('  - Translation tests:');
    testKeys.forEach(key => {
      const translation = i18n.t(key);
      const isMissing = translation === key;
      console.log(`    ${key}: "${translation}" ${isMissing ? '❌ MISSING' : '✅'}`);
    });
    
    // Check editor structure specifically
    if (resources.editor) {
      console.log('  - Editor resource structure:');
      console.log('    - editor keys:', Object.keys(resources.editor));
      if (resources.editor.modes) {
        console.log('    - editor.modes keys:', Object.keys(resources.editor.modes));
      }
      if (resources.editor.explorer) {
        console.log('    - editor.explorer keys:', Object.keys(resources.editor.explorer));
      }
    }
  } else {
    console.log('  - i18next not found in window object');
  }

  // Step 5: Force reload
  console.log('🔄 Reloading page in 2 seconds...');
  setTimeout(() => {
    window.location.reload();
  }, 2000);

  console.log('✅ i18n reset complete. Page will reload shortly.');
})();

// Alternative: Just clear cache without reload
function clearI18nCacheOnly() {
  console.log('🧹 Clearing i18n cache only...');
  
  // Clear localStorage
  const keysToRemove = ['i18nextLng', 'i18next', 'lng'];
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
  });

  // Clear cookies
  document.cookie = 'i18nextLng=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/;';
  document.cookie = 'lng=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/;';

  // Set English
  localStorage.setItem('i18nextLng', 'en');

  console.log('✅ Cache cleared. Manually refresh the page to see changes.');
}

// Expose functions
if (typeof window !== 'undefined') {
  window.clearI18nCacheOnly = clearI18nCacheOnly;
  console.log('💡 Alternative function available: clearI18nCacheOnly()');
}