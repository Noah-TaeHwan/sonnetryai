// 설정 저장/로드 테스트 스크립트
// 브라우저 콘솔에서 실행하여 설정이 제대로 저장되는지 확인

console.log('=== 설정 저장/로드 테스트 ===');

// 1. 현재 사용자 프로필 확인
async function checkUserProfile() {
  try {
    const response = await fetch('/api/user/profile', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
      }
    });
    const profile = await response.json();
    console.log('현재 사용자 프로필:', profile);
    return profile;
  } catch (error) {
    console.error('프로필 조회 실패:', error);
  }
}

// 2. 설정 변경 테스트
async function testSettingsChange() {
  console.log('설정 변경 테스트 시작...');
  
  // 설정 페이지에서 글꼴 크기를 18px로 변경
  const fontSizeSelect = document.querySelector('[data-testid="fontSize-select"]');
  if (fontSizeSelect) {
    fontSizeSelect.value = '18';
    fontSizeSelect.dispatchEvent(new Event('change'));
    console.log('글꼴 크기를 18px로 변경');
  }
  
  // 자동 저장을 비활성화
  const autoSaveToggle = document.querySelector('[data-testid="autoSave-toggle"]');
  if (autoSaveToggle) {
    autoSaveToggle.click();
    console.log('자동 저장 비활성화');
  }
  
  // 저장 버튼 클릭
  const saveButton = document.querySelector('[data-testid="save-button"]');
  if (saveButton) {
    saveButton.click();
    console.log('저장 버튼 클릭');
  }
}

// 3. 새로고침 후 설정 확인
function checkSettingsAfterRefresh() {
  setTimeout(() => {
    const fontSizeSelect = document.querySelector('[data-testid="fontSize-select"]');
    const autoSaveToggle = document.querySelector('[data-testid="autoSave-toggle"]');
    
    console.log('새로고침 후 설정 확인:');
    console.log('글꼴 크기:', fontSizeSelect?.value);
    console.log('자동 저장:', autoSaveToggle?.checked);
  }, 1000);
}

// 실행
checkUserProfile();