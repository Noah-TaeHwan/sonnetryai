// 설정 통합 테스트 스크립트
// 브라우저 콘솔에서 실행하여 설정이 실제로 에디터에 적용되는지 확인

console.log('=== 설정 통합 테스트 시작 ===');

// 1. 설정 페이지에서 설정 변경 테스트
async function testSettingsPage() {
  console.log('1. 설정 페이지 테스트');
  
  // 설정 페이지로 이동
  if (window.location.pathname !== '/settings') {
    window.location.href = '/settings';
    return;
  }
  
  // 현재 설정값 확인
  const fontSizeSelect = document.querySelector('[data-testid="fontSize-select"]');
  const autoSaveToggle = document.querySelector('[data-testid="autoSave-toggle"]');
  
  console.log('현재 글꼴 크기:', fontSizeSelect?.value || 'N/A');
  console.log('현재 자동 저장:', autoSaveToggle?.checked || 'N/A');
  
  return {
    fontSize: fontSizeSelect?.value,
    autoSave: autoSaveToggle?.checked
  };
}

// 2. 설정 변경 및 저장
async function changeSettings() {
  console.log('2. 설정 변경 및 저장');
  
  const fontSizeSelect = document.querySelector('[data-testid="fontSize-select"]');
  const saveButton = document.querySelector('[data-testid="save-button"]');
  
  if (fontSizeSelect) {
    // 글꼴 크기를 20px로 변경
    fontSizeSelect.value = '20';
    fontSizeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    console.log('글꼴 크기를 20px로 변경');
    
    // 잠시 대기 후 저장 버튼 확인
    setTimeout(() => {
      if (saveButton && !saveButton.disabled) {
        saveButton.click();
        console.log('저장 버튼 클릭');
        
        // 저장 완료 대기
        setTimeout(() => {
          console.log('설정 저장 완료');
        }, 2000);
      } else {
        console.log('저장 버튼을 찾을 수 없거나 비활성화됨');
      }
    }, 500);
  }
}

// 3. 에디터에서 설정 적용 확인
async function testEditorSettings() {
  console.log('3. 에디터에서 설정 적용 확인');
  
  // 에디터 페이지로 이동 (프로젝트가 있다고 가정)
  const dashboardLink = document.querySelector('a[href="/dashboard"]');
  if (dashboardLink) {
    dashboardLink.click();
    
    setTimeout(() => {
      // 첫 번째 프로젝트 클릭
      const firstProject = document.querySelector('.project-card');
      if (firstProject) {
        firstProject.click();
        
        setTimeout(() => {
          // 에디터 텍스트 영역 확인
          const editorTextarea = document.querySelector('textarea, [contenteditable="true"]');
          if (editorTextarea) {
            const computedStyle = window.getComputedStyle(editorTextarea);
            console.log('에디터 글꼴 크기:', computedStyle.fontSize);
            console.log('에디터 글꼴 패밀리:', computedStyle.fontFamily);
            
            // 설정이 적용되었는지 확인
            if (computedStyle.fontSize === '20px') {
              console.log('✅ 글꼴 크기 설정이 올바르게 적용됨');
            } else {
              console.log('❌ 글꼴 크기 설정이 적용되지 않음');
            }
          } else {
            console.log('에디터 텍스트 영역을 찾을 수 없음');
          }
        }, 2000);
      } else {
        console.log('프로젝트를 찾을 수 없음');
      }
    }, 1000);
  }
}

// 4. 새로고침 후 설정 유지 확인
async function testSettingsPersistence() {
  console.log('4. 새로고침 후 설정 유지 확인');
  
  // 현재 설정 저장
  const currentSettings = await testSettingsPage();
  
  // 새로고침
  setTimeout(() => {
    window.location.reload();
    
    // 새로고침 후 설정 확인
    setTimeout(async () => {
      const newSettings = await testSettingsPage();
      
      if (currentSettings.fontSize === newSettings.fontSize) {
        console.log('✅ 글꼴 크기 설정이 유지됨');
      } else {
        console.log('❌ 글꼴 크기 설정이 유지되지 않음');
      }
      
      if (currentSettings.autoSave === newSettings.autoSave) {
        console.log('✅ 자동 저장 설정이 유지됨');
      } else {
        console.log('❌ 자동 저장 설정이 유지되지 않음');
      }
    }, 2000);
  }, 1000);
}

// 5. 데이터베이스 확인 (개발자 도구에서)
function checkDatabase() {
  console.log('5. 데이터베이스 설정 확인');
  console.log('Supabase 클라이언트를 통해 프로필 확인:');
  
  // 이 부분은 실제 Supabase 클라이언트가 전역으로 노출되어 있을 때만 작동
  if (window.supabase) {
    window.supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        return window.supabase
          .from('profiles')
          .select('preferences')
          .eq('id', user.id)
          .single();
      }
    }).then(({ data, error }) => {
      if (error) {
        console.error('프로필 조회 실패:', error);
      } else {
        console.log('데이터베이스의 사용자 설정:', data?.preferences);
      }
    });
  } else {
    console.log('Supabase 클라이언트에 접근할 수 없음');
  }
}

// 전체 테스트 실행
async function runFullTest() {
  console.log('=== 전체 설정 테스트 실행 ===');
  
  await testSettingsPage();
  await changeSettings();
  
  setTimeout(() => {
    testEditorSettings();
  }, 3000);
  
  setTimeout(() => {
    testSettingsPersistence();
  }, 6000);
  
  setTimeout(() => {
    checkDatabase();
  }, 9000);
}

// 개별 테스트 함수들을 전역으로 노출
window.testSettings = {
  testSettingsPage,
  changeSettings,
  testEditorSettings,
  testSettingsPersistence,
  checkDatabase,
  runFullTest
};

console.log('테스트 함수들이 window.testSettings에 등록되었습니다.');
console.log('사용법:');
console.log('- window.testSettings.runFullTest() : 전체 테스트 실행');
console.log('- window.testSettings.testSettingsPage() : 설정 페이지만 테스트');
console.log('- window.testSettings.changeSettings() : 설정 변경 테스트');
console.log('- window.testSettings.testEditorSettings() : 에디터 설정 적용 테스트');