/**
 * Enhanced i18n Testing Script
 * 
 * Tests the improved i18n system with:
 * 1. Dynamic resource loading
 * 2. Nested key counting
 * 3. Actual translation validation
 * 
 * Run this in browser console after page load
 */

(function() {
  console.log('🧪 Starting Enhanced i18n Testing...');
  
  // Wait for i18n to be initialized
  function waitForI18n(maxAttempts = 10, attempt = 1) {
    if (typeof window.i18next !== 'undefined' && window.i18next.isInitialized) {
      runTests();
    } else if (attempt < maxAttempts) {
      console.log(`⏳ Waiting for i18n initialization (attempt ${attempt}/${maxAttempts})...`);
      setTimeout(() => waitForI18n(maxAttempts, attempt + 1), 500);
    } else {
      console.error('❌ i18n not found or not initialized after maximum attempts');
    }
  }
  
  function runTests() {
    const i18n = window.i18next;
    console.log('✅ i18n found and initialized, running tests...');
    
    // Test 1: Basic info
    console.log('\n📊 Test 1: Basic i18n Info');
    console.log('Current language:', i18n.language);
    console.log('Available languages:', Object.keys(i18n.services.resourceStore.data || {}));
    console.log('localStorage language:', localStorage.getItem('i18nextLng'));
    
    // Test 2: Resource structure analysis
    console.log('\n🏗️ Test 2: Resource Structure Analysis');
    const currentLang = i18n.language || 'en';
    const resources = i18n.services.resourceStore.data[currentLang]?.translation || {};
    
    const topLevelKeys = Object.keys(resources);
    console.log('Top-level keys:', topLevelKeys.length, topLevelKeys);
    
    // Count nested keys
    function countAllKeys(obj, prefix = '') {
      let count = 0;
      const keys = [];
      
      for (const key in obj) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
          const nested = countAllKeys(obj[key], fullKey);
          count += nested.count;
          keys.push(...nested.keys);
        } else {
          count++;
          keys.push(fullKey);
        }
      }
      
      return { count, keys };
    }
    
    const { count: totalKeys, keys: allKeys } = countAllKeys(resources);
    console.log('Total nested keys:', totalKeys);
    console.log('Sample nested keys:', allKeys.slice(0, 20));
    
    // Test 3: Critical translation testing
    console.log('\n🔍 Test 3: Critical Translation Testing');
    const criticalKeys = [
      'editor.writing',
      'editor.story',
      'editor.aiAssistant',
      'editor.modes.focus',
      'editor.modes.normal',
      'common.close',
      'editor.explorer.newChapter',
      'editor.explorer.rename',
      'editor.explorer.delete',
      'common.cancel',
      'common.save',
      'landing.title'
    ];
    
    let workingCount = 0;
    let missingCount = 0;
    
    console.log('Testing critical keys:');
    criticalKeys.forEach(key => {
      const translation = i18n.t(key);
      const isWorking = translation !== key;
      const status = isWorking ? '✅' : '❌';
      
      console.log(`  ${status} ${key}: "${translation}"`);
      
      if (isWorking) {
        workingCount++;
      } else {
        missingCount++;
      }
    });
    
    // Test 4: Resource structure deep analysis
    console.log('\n📋 Test 4: Resource Structure Deep Analysis');
    
    // Check specific structures
    if (resources.editor) {
      console.log('Editor structure:');
      console.log('  - editor keys:', Object.keys(resources.editor));
      
      if (resources.editor.modes) {
        console.log('  - editor.modes keys:', Object.keys(resources.editor.modes));
      }
      
      if (resources.editor.explorer) {
        console.log('  - editor.explorer keys:', Object.keys(resources.editor.explorer));
      }
    }
    
    if (resources.common) {
      console.log('Common structure:');
      console.log('  - common keys:', Object.keys(resources.common));
      
      if (resources.common.notifications) {
        console.log('  - common.notifications keys:', Object.keys(resources.common.notifications));
      }
    }
    
    // Test 5: Results summary
    console.log('\n📈 Test 5: Results Summary');
    console.log('─'.repeat(50));
    console.log(`Language: ${currentLang}`);
    console.log(`Top-level keys: ${topLevelKeys.length}`);
    console.log(`Total nested keys: ${totalKeys}`);
    console.log(`Working critical keys: ${workingCount}/${criticalKeys.length}`);
    console.log(`Missing critical keys: ${missingCount}/${criticalKeys.length}`);
    console.log('─'.repeat(50));
    
    // Test 6: Overall health check
    console.log('\n🏥 Test 6: Overall Health Check');
    
    const healthScore = {
      hasResources: topLevelKeys.length > 0 ? 25 : 0,
      hasNestedStructure: totalKeys > 50 ? 25 : 0,
      criticalKeysWork: (workingCount / criticalKeys.length) * 30,
      languageIsCorrect: (currentLang === 'en') ? 20 : 0
    };
    
    const totalScore = Object.values(healthScore).reduce((sum, score) => sum + score, 0);
    
    console.log('Health scores:');
    Object.entries(healthScore).forEach(([key, score]) => {
      console.log(`  - ${key}: ${score.toFixed(1)}/max`);
    });
    
    console.log(`\n🎯 Overall Health Score: ${totalScore.toFixed(1)}/100`);
    
    let healthStatus;
    if (totalScore >= 90) {
      healthStatus = '🟢 Excellent';
    } else if (totalScore >= 70) {
      healthStatus = '🟡 Good';
    } else if (totalScore >= 50) {
      healthStatus = '🟠 Fair';
    } else {
      healthStatus = '🔴 Poor';
    }
    
    console.log(`Status: ${healthStatus}`);
    
    // Test 7: Recommendations
    console.log('\n💡 Test 7: Recommendations');
    
    if (totalKeys < 50) {
      console.log('⚠️  Low nested key count - check resource loading');
    }
    
    if (missingCount > 0) {
      console.log(`⚠️  ${missingCount} critical keys missing - check translation files`);
    }
    
    if (currentLang !== 'en') {
      console.log('⚠️  Language not set to English - check language preference');
    }
    
    if (topLevelKeys.length === 0) {
      console.log('🚨 No resources loaded - major i18n failure!');
    }
    
    console.log('\n✅ Enhanced i18n testing complete!');
  }
  
  // Start testing
  waitForI18n();
})();

// Alternative: Just test current state without waiting
function testCurrentI18nState() {
  console.log('🔍 Testing current i18n state immediately...');
  
  if (typeof window.i18next === 'undefined') {
    console.log('❌ i18next not found in window object');
    return;
  }
  
  const i18n = window.i18next;
  const resources = i18n.services.resourceStore.data[i18n.language]?.translation || {};
  const keys = Object.keys(resources);
  
  console.log('Current state:');
  console.log('  Language:', i18n.language);
  console.log('  Top-level keys:', keys.length, keys.slice(0, 10));
  console.log('  editor.writing:', i18n.t('editor.writing'));
  console.log('  editor.story:', i18n.t('editor.story'));
  console.log('  common.close:', i18n.t('common.close'));
}

// Expose functions
if (typeof window !== 'undefined') {
  window.testCurrentI18nState = testCurrentI18nState;
  console.log('💡 Available: testCurrentI18nState()');
}