// 설정 페이지 전체 기능 점검 스크립트

console.log('🔍 SonnetryAI 설정 시스템 종합 점검 시작...\n');

// 설정 카테고리별 정의
const SETTINGS_CATEGORIES = {
  editor: {
    name: '에디터 설정',
    keys: ['fontSize', 'fontFamily', 'autoSave', 'autoSaveInterval', 'showWordCount', 'showLineNumbers', 'theme'],
    testValues: {
      fontSize: '18',
      fontFamily: 'inter',
      autoSave: false,
      autoSaveInterval: '5',
      showWordCount: false,
      theme: 'dark'
    }
  },
  ai: {
    name: 'AI 설정',
    keys: ['ghostTextEnabled', 'ghostTextSensitivity', 'ghostTextLength', 'aiChatEnabled', 'aiSuggestionStyle'],
    testValues: {
      ghostTextEnabled: false,
      ghostTextSensitivity: 'creative',
      ghostTextLength: 'long',
      aiChatEnabled: false,
      aiSuggestionStyle: 'creative'
    }
  },
  notification: {
    name: '알림 설정',
    keys: ['emailNotifications', 'desktopNotifications', 'weeklyDigest', 'projectReminders'],
    testValues: {
      emailNotifications: false,
      desktopNotifications: true,
      weeklyDigest: false,
      projectReminders: false
    }
  },
  account: {
    name: '계정 설정',
    keys: ['language', 'timezone'],
    testValues: {
      language: 'en',
      timezone: 'America/New_York'
    }
  }
};

// 전역 변수
let currentUser = null;
let originalSettings = null;
let testResults = {
  storage: {},
  retrieval: {},
  application: {},
  persistence: {}
};

// 1. 사용자 인증 확인
async function checkUserAuthentication() {
  console.log('=== 1. 사용자 인증 확인 ===');
  
  try {
    // Supabase 클라이언트 확인
    if (!window.supabase) {
      console.error('❌ Supabase 클라이언트를 찾을 수 없습니다');
      return false;
    }

    const { data: { user }, error } = await window.supabase.auth.getUser();
    
    if (error) {
      console.error('❌ 사용자 조회 실패:', error);
      return false;
    }
    
    if (!user) {
      console.error('❌ 로그인된 사용자가 없습니다');
      return false;
    }
    
    currentUser = user;
    console.log('✅ 사용자 인증 성공:', {
      id: user.id,
      email: user.email
    });
    
    return true;
  } catch (error) {
    console.error('❌ 사용자 인증 확인 중 오류:', error);
    return false;
  }
}

// 2. 현재 설정 백업
async function backupCurrentSettings() {
  console.log('\n=== 2. 현재 설정 백업 ===');
  
  try {
    const { data, error } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', currentUser.id)
      .single();
    
    if (error) {
      console.error('❌ 설정 백업 실패:', error);
      return false;
    }
    
    originalSettings = data.preferences || {};
    console.log('✅ 현재 설정 백업 완료:', originalSettings);
    return true;
  } catch (error) {
    console.error('❌ 설정 백업 중 오류:', error);
    return false;
  }
}

// 3. 카테고리별 설정 저장 테스트
async function testSettingsStorage() {
  console.log('\n=== 3. 설정 저장 테스트 ===');
  
  for (const [category, config] of Object.entries(SETTINGS_CATEGORIES)) {
    console.log(`\n📝 ${config.name} 저장 테스트...`);
    
    try {
      // 테스트 설정 저장
      const { data, error } = await window.supabase
        .from('profiles')
        .update({
          preferences: {
            ...originalSettings,
            ...config.testValues
          }
        })
        .eq('id', currentUser.id)
        .select();
      
      if (error) {
        console.error(`❌ ${config.name} 저장 실패:`, error);
        testResults.storage[category] = { success: false, error };
      } else {
        console.log(`✅ ${config.name} 저장 성공`);
        testResults.storage[category] = { success: true, data };
        
        // 저장 후 즉시 확인
        await new Promise(resolve => setTimeout(resolve, 100));
        const verification = await verifySettingsStorage(category, config);
        testResults.storage[category].verification = verification;
      }
    } catch (error) {
      console.error(`❌ ${config.name} 저장 중 오류:`, error);
      testResults.storage[category] = { success: false, error };
    }
  }
}

// 4. 설정 저장 확인
async function verifySettingsStorage(category, config) {
  try {
    const { data, error } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', currentUser.id)
      .single();
    
    if (error) {
      return { success: false, error };
    }
    
    const savedSettings = data.preferences || {};
    const verification = {};
    
    for (const [key, expectedValue] of Object.entries(config.testValues)) {
      const actualValue = savedSettings[key];
      const matches = actualValue === expectedValue;
      verification[key] = {
        expected: expectedValue,
        actual: actualValue,
        matches
      };
      
      if (matches) {
        console.log(`  ✅ ${key}: ${actualValue}`);
      } else {
        console.log(`  ❌ ${key}: 예상 ${expectedValue}, 실제 ${actualValue}`);
      }
    }
    
    return { success: true, verification };
  } catch (error) {
    return { success: false, error };
  }
}

// 5. 설정 로드 테스트
async function testSettingsRetrieval() {
  console.log('\n=== 4. 설정 로드 테스트 ===');
  
  try {
    const { data, error } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', currentUser.id)
      .single();
    
    if (error) {
      console.error('❌ 설정 로드 실패:', error);
      testResults.retrieval = { success: false, error };
      return false;
    }
    
    const loadedSettings = data.preferences || {};
    console.log('✅ 설정 로드 성공:', loadedSettings);
    
    // 각 카테고리별 설정 확인
    for (const [category, config] of Object.entries(SETTINGS_CATEGORIES)) {
      const categoryResults = {};
      
      for (const key of config.keys) {
        const value = loadedSettings[key];
        categoryResults[key] = {
          exists: value !== undefined,
          value: value,
          type: typeof value
        };
      }
      
      testResults.retrieval[category] = categoryResults;
      console.log(`📋 ${config.name}:`, categoryResults);
    }
    
    return true;
  } catch (error) {
    console.error('❌ 설정 로드 중 오류:', error);
    testResults.retrieval = { success: false, error };
    return false;
  }
}

// 6. UI 적용 테스트
async function testSettingsApplication() {
  console.log('\n=== 5. UI 적용 테스트 ===');
  
  // 에디터 설정 적용 확인
  console.log('📝 에디터 설정 적용 확인...');
  
  // DocumentEditor에서 useUserSettings 사용 확인
  const editorElements = document.querySelectorAll('[style*="font-size"], [style*="font-family"]');
  if (editorElements.length > 0) {
    console.log('✅ 에디터 스타일이 적용된 요소들을 찾았습니다:', editorElements.length);
    
    editorElements.forEach((element, index) => {
      const styles = element.style;
      console.log(`  요소 ${index + 1}:`, {
        fontSize: styles.fontSize,
        fontFamily: styles.fontFamily
      });
    });
  } else {
    console.log('⚠️ 에디터 스타일이 적용된 요소를 찾을 수 없습니다');
  }
  
  // 설정 페이지 UI 확인
  console.log('🎛️ 설정 페이지 UI 확인...');
  
  const settingsElements = {
    fontSizeSelect: document.querySelector('[data-testid="fontSize-select"]'),
    autoSaveToggle: document.querySelector('[data-testid="autoSave-toggle"]'),
    saveButtons: document.querySelectorAll('[data-testid*="save-button"]')
  };
  
  for (const [name, element] of Object.entries(settingsElements)) {
    if (element) {
      console.log(`✅ ${name} 요소 발견`);
      if (name === 'fontSizeSelect') {
        console.log(`  현재 값: ${element.textContent || element.value}`);
      }
    } else {
      console.log(`❌ ${name} 요소를 찾을 수 없습니다`);
    }
  }
  
  testResults.application = {
    editorElements: editorElements.length,
    settingsElements: Object.keys(settingsElements).filter(key => settingsElements[key]).length
  };
}

// 7. 페이지 새로고침 후 지속성 테스트
async function testSettingsPersistence() {
  console.log('\n=== 6. 설정 지속성 테스트 ===');
  
  console.log('💡 페이지를 새로고침한 후 다음 명령어를 실행하세요:');
  console.log('window.settingsAudit.checkPersistenceAfterRefresh()');
  
  // 새로고침 후 확인할 함수 등록
  window.checkPersistenceAfterRefresh = async () => {
    console.log('🔄 새로고침 후 설정 지속성 확인...');
    
    await new Promise(resolve => setTimeout(resolve, 2000)); // 로딩 대기
    
    const { data, error } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', currentUser.id)
      .single();
    
    if (error) {
      console.error('❌ 새로고침 후 설정 로드 실패:', error);
      return;
    }
    
    const persistedSettings = data.preferences || {};
    console.log('✅ 새로고침 후 설정 상태:', persistedSettings);
    
    // 테스트 설정이 유지되었는지 확인
    let persistenceScore = 0;
    let totalTests = 0;
    
    for (const [category, config] of Object.entries(SETTINGS_CATEGORIES)) {
      for (const [key, expectedValue] of Object.entries(config.testValues)) {
        totalTests++;
        if (persistedSettings[key] === expectedValue) {
          persistenceScore++;
          console.log(`✅ ${key}: 지속됨`);
        } else {
          console.log(`❌ ${key}: 지속되지 않음 (예상: ${expectedValue}, 실제: ${persistedSettings[key]})`);
        }
      }
    }
    
    const persistenceRate = (persistenceScore / totalTests * 100).toFixed(1);
    console.log(`📊 설정 지속성: ${persistenceScore}/${totalTests} (${persistenceRate}%)`);
    
    testResults.persistence = {
      score: persistenceScore,
      total: totalTests,
      rate: persistenceRate,
      settings: persistedSettings
    };
  };
}

// 8. 원래 설정 복원
async function restoreOriginalSettings() {
  console.log('\n=== 7. 원래 설정 복원 ===');
  
  try {
    const { error } = await window.supabase
      .from('profiles')
      .update({
        preferences: originalSettings
      })
      .eq('id', currentUser.id);
    
    if (error) {
      console.error('❌ 설정 복원 실패:', error);
      return false;
    }
    
    console.log('✅ 원래 설정으로 복원 완료');
    return true;
  } catch (error) {
    console.error('❌ 설정 복원 중 오류:', error);
    return false;
  }
}

// 9. 종합 결과 리포트
function generateReport() {
  console.log('\n=== 📊 종합 결과 리포트 ===');
  
  console.log('\n🏪 저장 테스트 결과:');
  for (const [category, result] of Object.entries(testResults.storage)) {
    const status = result.success ? '✅' : '❌';
    console.log(`  ${status} ${SETTINGS_CATEGORIES[category]?.name || category}`);
    if (result.verification) {
      const verificationResults = Object.values(result.verification.verification || {});
      const successCount = verificationResults.filter(v => v.matches).length;
      console.log(`    검증: ${successCount}/${verificationResults.length} 성공`);
    }
  }
  
  console.log('\n📥 로드 테스트 결과:');
  for (const [category, result] of Object.entries(testResults.retrieval)) {
    if (typeof result === 'object' && result !== null) {
      const keys = Object.keys(result);
      const existingKeys = keys.filter(key => result[key]?.exists);
      console.log(`  📋 ${SETTINGS_CATEGORIES[category]?.name || category}: ${existingKeys.length}/${keys.length} 설정 존재`);
    }
  }
  
  console.log('\n🎨 UI 적용 결과:');
  console.log(`  에디터 요소: ${testResults.application?.editorElements || 0}개`);
  console.log(`  설정 UI 요소: ${testResults.application?.settingsElements || 0}개`);
  
  if (testResults.persistence?.rate) {
    console.log('\n💾 지속성 결과:');
    console.log(`  지속성 비율: ${testResults.persistence.rate}%`);
  }
  
  console.log('\n🔧 권장사항:');
  
  // 저장 실패한 카테고리 확인
  const failedStorage = Object.entries(testResults.storage).filter(([_, result]) => !result.success);
  if (failedStorage.length > 0) {
    console.log('  ⚠️ 저장 실패한 설정 카테고리들을 확인하세요:', failedStorage.map(([cat]) => cat));
  }
  
  // UI 적용 확인
  if ((testResults.application?.editorElements || 0) === 0) {
    console.log('  ⚠️ 에디터에서 설정이 적용되지 않고 있을 수 있습니다');
  }
  
  console.log('\n✨ 점검 완료! 결과를 검토하고 필요한 수정사항을 적용하세요.');
}

// 메인 실행 함수
async function runComprehensiveAudit() {
  console.log('🚀 설정 시스템 종합 점검 시작\n');
  
  // 1. 사용자 인증 확인
  const authSuccess = await checkUserAuthentication();
  if (!authSuccess) {
    console.log('❌ 사용자 인증 실패로 점검을 중단합니다.');
    return;
  }
  
  // 2. 현재 설정 백업
  const backupSuccess = await backupCurrentSettings();
  if (!backupSuccess) {
    console.log('❌ 설정 백업 실패로 점검을 중단합니다.');
    return;
  }
  
  // 3. 설정 저장 테스트
  await testSettingsStorage();
  
  // 4. 설정 로드 테스트
  await testSettingsRetrieval();
  
  // 5. UI 적용 테스트
  await testSettingsApplication();
  
  // 6. 지속성 테스트 준비
  await testSettingsPersistence();
  
  // 7. 원래 설정 복원
  await restoreOriginalSettings();
  
  // 8. 결과 리포트
  generateReport();
  
  return testResults;
}

// 전역 함수로 등록
window.settingsAudit = {
  runComprehensiveAudit,
  checkPersistenceAfterRefresh: () => window.checkPersistenceAfterRefresh?.(),
  testResults,
  SETTINGS_CATEGORIES
};

console.log('✅ 설정 점검 도구가 준비되었습니다!');
console.log('\n사용법:');
console.log('- window.settingsAudit.runComprehensiveAudit() : 종합 점검 실행');
console.log('- window.settingsAudit.checkPersistenceAfterRefresh() : 새로고침 후 지속성 확인');

// 자동 실행
console.log('\n자동으로 종합 점검을 시작합니다...');
runComprehensiveAudit();