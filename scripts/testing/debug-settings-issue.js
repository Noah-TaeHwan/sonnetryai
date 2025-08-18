// 브라우저 콘솔에서 실행하여 설정 저장 문제를 디버깅하는 스크립트

console.log('🔍 설정 저장 문제 디버깅 시작...');

// 1. 현재 사용자 확인
async function checkCurrentUser() {
  console.log('\n=== 1. 사용자 확인 ===');
  
  try {
    const { data: { user }, error } = await window.supabase.auth.getUser();
    
    if (error) {
      console.error('❌ 사용자 조회 실패:', error);
      return null;
    }
    
    if (!user) {
      console.error('❌ 로그인된 사용자가 없습니다');
      return null;
    }
    
    console.log('✅ 현재 사용자:', {
      id: user.id,
      email: user.email,
      created_at: user.created_at
    });
    
    return user;
  } catch (error) {
    console.error('❌ 사용자 확인 중 오류:', error);
    return null;
  }
}

// 2. 프로필 테이블 구조 확인
async function checkProfileSchema() {
  console.log('\n=== 2. 프로필 테이블 구조 확인 ===');
  
  try {
    // 현재 사용자의 프로필 조회
    const { data: { user } } = await window.supabase.auth.getUser();
    if (!user) return;
    
    const { data, error } = await window.supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    
    if (error) {
      console.error('❌ 프로필 조회 실패:', error);
      return;
    }
    
    console.log('✅ 현재 프로필 데이터:', data);
    console.log('✅ preferences 컬럼 존재:', 'preferences' in data);
    console.log('✅ 현재 preferences 값:', data.preferences);
    
    return data;
  } catch (error) {
    console.error('❌ 프로필 스키마 확인 중 오류:', error);
  }
}

// 3. 설정 저장 테스트
async function testSettingsSave() {
  console.log('\n=== 3. 설정 저장 테스트 ===');
  
  try {
    const { data: { user } } = await window.supabase.auth.getUser();
    if (!user) {
      console.error('❌ 사용자가 로그인되어 있지 않습니다');
      return;
    }
    
    const testSettings = {
      fontSize: '20',
      fontFamily: 'inter',
      theme: 'dark',
      autoSave: true,
      autoSaveInterval: '5',
      showWordCount: true,
      ghostTextEnabled: true,
      language: 'ko',
      timezone: 'Asia/Seoul'
    };
    
    console.log('📝 테스트 설정 저장 시도:', testSettings);
    
    const { data, error } = await window.supabase
      .from('profiles')
      .update({ preferences: testSettings })
      .eq('id', user.id)
      .select();
    
    if (error) {
      console.error('❌ 설정 저장 실패:', error);
      console.log('💡 가능한 원인:');
      console.log('   - RLS 정책 문제');
      console.log('   - preferences 컬럼이 존재하지 않음');
      console.log('   - 권한 부족');
      return false;
    }
    
    console.log('✅ 설정 저장 성공:', data);
    return true;
  } catch (error) {
    console.error('❌ 설정 저장 테스트 중 오류:', error);
    return false;
  }
}

// 4. 설정 로드 테스트
async function testSettingsLoad() {
  console.log('\n=== 4. 설정 로드 테스트 ===');
  
  try {
    const { data: { user } } = await window.supabase.auth.getUser();
    if (!user) return;
    
    const { data, error } = await window.supabase
      .from('profiles')
      .select('preferences')
      .eq('id', user.id)
      .single();
    
    if (error) {
      console.error('❌ 설정 로드 실패:', error);
      return;
    }
    
    console.log('✅ 로드된 설정:', data.preferences);
    
    // 기본값과 병합 테스트
    const defaultSettings = {
      fontSize: '16',
      fontFamily: 'ia-writer-mono',
      theme: 'dark',
      autoSave: true,
      autoSaveInterval: '2',
      showWordCount: true,
      ghostTextEnabled: true,
      language: 'ko',
      timezone: 'Asia/Seoul'
    };
    
    const mergedSettings = {
      ...defaultSettings,
      ...(data.preferences || {})
    };
    
    console.log('✅ 기본값과 병합된 설정:', mergedSettings);
    
  } catch (error) {
    console.error('❌ 설정 로드 테스트 중 오류:', error);
  }
}

// 5. RLS 정책 확인
async function checkRLSPolicies() {
  console.log('\n=== 5. RLS 정책 확인 ===');
  
  try {
    // 간단한 SELECT 테스트
    const { data: selectData, error: selectError } = await window.supabase
      .from('profiles')
      .select('id')
      .limit(1);
    
    console.log('SELECT 권한:', selectError ? '❌ 없음' : '✅ 있음');
    if (selectError) console.log('SELECT 오류:', selectError);
    
    // 간단한 UPDATE 테스트 (현재 사용자)
    const { data: { user } } = await window.supabase.auth.getUser();
    if (user) {
      const { data: updateData, error: updateError } = await window.supabase
        .from('profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', user.id)
        .select();
      
      console.log('UPDATE 권한:', updateError ? '❌ 없음' : '✅ 있음');
      if (updateError) console.log('UPDATE 오류:', updateError);
    }
    
  } catch (error) {
    console.error('❌ RLS 정책 확인 중 오류:', error);
  }
}

// 6. 전체 진단 실행
async function runFullDiagnosis() {
  console.log('🚀 설정 저장 문제 전체 진단 시작\n');
  
  const user = await checkCurrentUser();
  if (!user) {
    console.log('\n❌ 사용자 인증 문제로 진단을 중단합니다.');
    return;
  }
  
  await checkProfileSchema();
  await checkRLSPolicies();
  
  const saveSuccess = await testSettingsSave();
  if (saveSuccess) {
    await testSettingsLoad();
  }
  
  console.log('\n🏁 진단 완료');
  console.log('\n💡 문제 해결 방법:');
  console.log('1. RLS 정책 문제: Supabase 대시보드에서 profiles 테이블의 RLS 정책 확인');
  console.log('2. 컬럼 누락: preferences 컬럼이 JSONB 타입으로 존재하는지 확인');
  console.log('3. 권한 문제: 사용자가 자신의 프로필을 업데이트할 수 있는지 확인');
  console.log('4. 네트워크 문제: 브라우저 네트워크 탭에서 API 요청 확인');
}

// 전역 함수로 등록
window.debugSettingsIssue = {
  checkCurrentUser,
  checkProfileSchema,
  testSettingsSave,
  testSettingsLoad,
  checkRLSPolicies,
  runFullDiagnosis
};

console.log('✅ 디버깅 함수들이 window.debugSettingsIssue에 등록되었습니다.');
console.log('\n사용법:');
console.log('- window.debugSettingsIssue.runFullDiagnosis() : 전체 진단 실행');
console.log('- window.debugSettingsIssue.testSettingsSave() : 설정 저장 테스트');
console.log('- window.debugSettingsIssue.checkRLSPolicies() : 권한 확인');

// 자동으로 전체 진단 실행
console.log('\n자동으로 전체 진단을 실행합니다...');
runFullDiagnosis();