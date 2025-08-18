// 설정 저장 기능을 직접 테스트하는 스크립트

console.log('🧪 설정 저장 테스트 시작...');

async function testSettingsSaveFlow() {
  try {
    // 1. 현재 사용자 확인
    const { data: { user }, error: userError } = await window.supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ 사용자 인증 실패:', userError);
      return;
    }
    
    console.log('✅ 현재 사용자:', user.email);
    
    // 2. 현재 설정 조회
    const { data: currentProfile, error: loadError } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', user.id)
      .single();
    
    if (loadError) {
      console.error('❌ 현재 설정 조회 실패:', loadError);
      return;
    }
    
    console.log('📋 현재 저장된 설정:', currentProfile.preferences);
    
    // 3. 테스트 설정으로 업데이트
    const testSettings = {
      fontSize: '14', // 16에서 14로 변경
      fontFamily: 'inter',
      theme: 'dark',
      autoSave: true,
      autoSaveInterval: '3',
      showWordCount: true,
      ghostTextEnabled: true,
      ghostTextSensitivity: 'creative',
      language: 'ko',
      timezone: 'Asia/Seoul'
    };
    
    console.log('💾 테스트 설정으로 저장 시도:', testSettings);
    
    const { data: saveResult, error: saveError } = await window.supabase
      .from('profiles')
      .update({ preferences: testSettings })
      .eq('id', user.id)
      .select();
    
    if (saveError) {
      console.error('❌ 설정 저장 실패:', saveError);
      return;
    }
    
    console.log('✅ 설정 저장 성공:', saveResult);
    
    // 4. 저장된 설정 다시 조회하여 확인
    const { data: verifyProfile, error: verifyError } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', user.id)
      .single();
    
    if (verifyError) {
      console.error('❌ 저장 확인 실패:', verifyError);
      return;
    }
    
    console.log('🔍 저장 후 확인된 설정:', verifyProfile.preferences);
    
    // 5. 설정이 올바르게 저장되었는지 확인
    const savedFontSize = verifyProfile.preferences?.fontSize;
    if (savedFontSize === '14') {
      console.log('✅ 글꼴 크기가 올바르게 저장됨: 14px');
    } else {
      console.log('❌ 글꼴 크기 저장 실패. 예상: 14, 실제:', savedFontSize);
    }
    
    // 6. 원래 설정으로 복원 (선택사항)
    console.log('\n🔄 원래 설정으로 복원할까요?');
    console.log('복원하려면: window.restoreOriginalSettings()');
    
    window.restoreOriginalSettings = async () => {
      const originalSettings = currentProfile.preferences || {
        fontSize: '16',
        fontFamily: 'ia-writer-mono',
        theme: 'dark',
        autoSave: true,
        autoSaveInterval: '2',
        showWordCount: true,
        ghostTextEnabled: true,
        ghostTextSensitivity: 'balanced',
        language: 'ko',
        timezone: 'Asia/Seoul'
      };
      
      const { error } = await window.supabase
        .from('profiles')
        .update({ preferences: originalSettings })
        .eq('id', user.id);
      
      if (error) {
        console.error('❌ 원래 설정 복원 실패:', error);
      } else {
        console.log('✅ 원래 설정으로 복원 완료');
      }
    };
    
  } catch (error) {
    console.error('❌ 테스트 중 오류 발생:', error);
  }
}

// 페이지 새로고침 후 설정 확인
async function checkSettingsAfterRefresh() {
  try {
    const { data: { user } } = await window.supabase.auth.getUser();
    if (!user) return;
    
    const { data: profile } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', user.id)
      .single();
    
    console.log('🔄 새로고침 후 설정:', profile.preferences);
    
    const fontSize = profile.preferences?.fontSize || '16';
    console.log(`📏 현재 글꼴 크기: ${fontSize}px`);
    
    // 실제 UI에서 선택된 값 확인
    const fontSizeSelect = document.querySelector('[data-testid="fontSize-select"]');
    if (fontSizeSelect) {
      console.log('🎛️ UI에서 선택된 글꼴 크기:', fontSizeSelect.textContent);
    }
    
  } catch (error) {
    console.error('❌ 새로고침 후 확인 중 오류:', error);
  }
}

// 전역 함수로 등록
window.testSettingsSave = testSettingsSaveFlow;
window.checkSettingsAfterRefresh = checkSettingsAfterRefresh;

console.log('✅ 테스트 함수들이 등록되었습니다:');
console.log('- window.testSettingsSave() : 설정 저장 테스트');
console.log('- window.checkSettingsAfterRefresh() : 새로고침 후 설정 확인');

// 자동으로 테스트 실행
testSettingsSaveFlow();