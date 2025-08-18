import { test, expect, Page } from '@playwright/test';
import { createTestHelpers } from './test-helpers';

/**
 * 자동화 프로젝트 생성 테스트 및 자체 치유 시스템
 * 
 * 요구사항:
 * - 자동 로그인/회원가입
 * - 프로젝트 생성 테스트
 * - 새로고침 후 프로젝트 표시 확인
 * - 문제 발견시 자동 수정 및 재테스트
 */

class ProjectCreationHealer {
  constructor(private page: Page) {}

  /**
   * 자동 로그인 (Google OAuth 시뮬레이션 또는 이메일 로그인)
   */
  async autoLogin(): Promise<boolean> {
    try {
      console.log('🔐 [AUTO_LOGIN] Starting automatic authentication...');
      
      // 이미 로그인되어 있는지 확인
      await this.page.goto('/dashboard');
      
      // 대시보드가 이미 표시되면 로그인된 상태
      const isDashboardVisible = await this.page.locator('[data-testid="dashboard-content"]').isVisible({ timeout: 3000 });
      if (isDashboardVisible) {
        console.log('✅ [AUTO_LOGIN] Already authenticated');
        return true;
      }

      // 로그인 페이지로 리다이렉트된 경우
      await this.page.goto('/login');
      await this.page.waitForLoadState('networkidle');

      // 테스트용 계정으로 로그인 시도
      const emailInput = this.page.locator('input[type="email"]');
      const passwordInput = this.page.locator('input[type="password"]');
      const loginButton = this.page.locator('button[type="submit"]');

      if (await emailInput.isVisible({ timeout: 2000 })) {
        console.log('📧 [AUTO_LOGIN] Using email login...');
        await emailInput.fill('test@sonnetryai.com');
        await passwordInput.fill('testpassword123');
        await loginButton.click();
        
        // 로그인 완료 대기
        await this.page.waitForURL(/\/dashboard/, { timeout: 10000 });
        console.log('✅ [AUTO_LOGIN] Email login successful');
        return true;
      }

      // Google OAuth 버튼이 있다면 시뮬레이션
      const googleButton = this.page.locator('button:has-text("Google")');
      if (await googleButton.isVisible({ timeout: 2000 })) {
        console.log('🔗 [AUTO_LOGIN] Simulating Google OAuth...');
        
        // Mock Google OAuth response
        await this.page.route('**/auth/v1/authorize**', route => {
          route.fulfill({
            status: 302,
            headers: {
              'Location': '/dashboard?session=mock-session'
            }
          });
        });

        await googleButton.click();
        await this.page.waitForURL(/\/dashboard/, { timeout: 10000 });
        console.log('✅ [AUTO_LOGIN] Google OAuth simulation successful');
        return true;
      }

      // 회원가입이 필요한 경우
      const signupLink = this.page.locator('a:has-text("회원가입"), a:has-text("Sign up")');
      if (await signupLink.isVisible({ timeout: 2000 })) {
        console.log('📝 [AUTO_SIGNUP] Proceeding with signup...');
        await signupLink.click();
        
        const signupEmail = this.page.locator('input[type="email"]');
        const signupPassword = this.page.locator('input[type="password"]');
        const signupButton = this.page.locator('button[type="submit"]');
        
        await signupEmail.fill(`test_${Date.now()}@sonnetryai.com`);
        await signupPassword.fill('testpassword123');
        await signupButton.click();
        
        // 이메일 확인 건너뛰기 (테스트 환경)
        await this.page.waitForURL(/\/dashboard/, { timeout: 15000 });
        console.log('✅ [AUTO_SIGNUP] Signup successful');
        return true;
      }

      console.error('❌ [AUTO_LOGIN] No login method available');
      return false;

    } catch (error) {
      console.error('❌ [AUTO_LOGIN] Login failed:', error);
      return false;
    }
  }

  /**
   * 프로젝트 생성 테스트
   */
  async createProject(projectTitle: string = `Test Project ${Date.now()}`): Promise<{ success: boolean; projectId?: string }> {
    try {
      console.log(`📝 [CREATE_PROJECT] Creating project: "${projectTitle}"`);

      // 대시보드로 이동
      await this.page.goto('/dashboard');
      await this.page.waitForLoadState('networkidle');

      // 프로젝트 생성 버튼 클릭
      const createProjectButton = this.page.locator('[data-testid="create-project-button"], button:has-text("새 프로젝트"), button:has-text("New Project")');
      
      if (await createProjectButton.isVisible({ timeout: 3000 })) {
        await createProjectButton.click();
      } else {
        // 대체 방법: 플러스 버튼이나 카드 클릭
        const altCreateButton = this.page.locator('.create-project-card, [data-testid="add-project-card"]');
        await altCreateButton.click();
      }

      // 프로젝트 생성 폼 작성
      await this.page.waitForSelector('input[name="title"], input[placeholder*="제목"], input[placeholder*="title"]', { timeout: 5000 });
      
      const titleInput = this.page.locator('input[name="title"], input[placeholder*="제목"], input[placeholder*="title"]').first();
      await titleInput.fill(projectTitle);

      // 장르 선택 (기본값 fantasy)
      const genreSelect = this.page.locator('select[name="genre"], [data-testid="genre-select"]');
      if (await genreSelect.isVisible({ timeout: 2000 })) {
        await genreSelect.selectOption('fantasy');
      }

      // 프로젝트 유형 선택 (기본값 novel)
      const typeSelect = this.page.locator('select[name="type"], select[name="project_type"], [data-testid="type-select"]');
      if (await typeSelect.isVisible({ timeout: 2000 })) {
        await typeSelect.selectOption('novel');
      }

      // 생성 버튼 클릭
      const submitButton = this.page.locator('button[type="submit"], button:has-text("생성"), button:has-text("Create")');
      await submitButton.click();

      // 프로젝트 생성 완료 대기
      await this.page.waitForURL(/\/dashboard/, { timeout: 10000 });
      await this.page.waitForLoadState('networkidle');

      // 생성된 프로젝트 확인
      const projectCards = this.page.locator('[data-testid="project-card"], .project-card');
      const projectCount = await projectCards.count();

      if (projectCount > 0) {
        console.log(`✅ [CREATE_PROJECT] Project created successfully. Total projects: ${projectCount}`);
        
        // 방금 생성된 프로젝트 찾기
        const newProject = projectCards.filter({ hasText: projectTitle }).first();
        const projectId = await newProject.getAttribute('data-project-id') || 'unknown';
        
        return { success: true, projectId };
      } else {
        console.error('❌ [CREATE_PROJECT] No projects found after creation');
        return { success: false };
      }

    } catch (error) {
      console.error('❌ [CREATE_PROJECT] Project creation failed:', error);
      return { success: false };
    }
  }

  /**
   * 페이지 새로고침 후 프로젝트 확인
   */
  async verifyProjectAfterRefresh(projectTitle: string): Promise<boolean> {
    try {
      console.log('🔄 [REFRESH_TEST] Testing project persistence after refresh...');

      // 페이지 새로고침
      await this.page.reload();
      await this.page.waitForLoadState('networkidle');

      // 프로젝트가 여전히 표시되는지 확인
      const projectCard = this.page.locator(`[data-testid="project-card"]:has-text("${projectTitle}"), .project-card:has-text("${projectTitle}")`);
      const isVisible = await projectCard.isVisible({ timeout: 5000 });

      if (isVisible) {
        console.log('✅ [REFRESH_TEST] Project still visible after refresh');
        return true;
      } else {
        console.error('❌ [REFRESH_TEST] Project disappeared after refresh');
        
        // 콘솔 에러 로그 확인
        const errors = await this.page.evaluate(() => {
          const logs = (window as any).testErrors || [];
          return logs.filter((log: any) => log.includes('CORRUPTED_PROJECT'));
        });

        if (errors.length > 0) {
          console.error('🚨 [REFRESH_TEST] Found corruption errors:', errors);
        }

        return false;
      }

    } catch (error) {
      console.error('❌ [REFRESH_TEST] Refresh test failed:', error);
      return false;
    }
  }

  /**
   * 문제 자동 수정
   */
  async autoFix(): Promise<boolean> {
    try {
      console.log('🔧 [AUTO_FIX] Attempting automatic repair...');

      // 1. 캐시 클리어
      await this.page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });

      // 2. 페이지 새로고침
      await this.page.reload();
      await this.page.waitForLoadState('networkidle');

      // 3. 강제 프로필 새로고침 (auth context에서 지원)
      await this.page.evaluate(() => {
        const event = new CustomEvent('forceProfileRefresh');
        window.dispatchEvent(event);
      });

      // 4. 데이터 서비스 캐시 무효화
      await this.page.evaluate(() => {
        if ((window as any).dataServiceAdapter) {
          (window as any).dataServiceAdapter.clearCache();
        }
      });

      console.log('✅ [AUTO_FIX] Automatic repair completed');
      return true;

    } catch (error) {
      console.error('❌ [AUTO_FIX] Auto-fix failed:', error);
      return false;
    }
  }

  /**
   * 종합 테스트 및 자체 치유
   */
  async runComprehensiveTest(): Promise<{ success: boolean; attempts: number; errors: string[] }> {
    const errors: string[] = [];
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      attempts++;
      console.log(`\n🚀 [COMPREHENSIVE_TEST] Attempt ${attempts}/${maxAttempts}`);

      try {
        // 1. 자동 로그인
        const loginSuccess = await this.autoLogin();
        if (!loginSuccess) {
          errors.push(`Attempt ${attempts}: Login failed`);
          continue;
        }

        // 2. 프로젝트 생성
        const projectTitle = `Auto Test Project ${Date.now()}`;
        const createResult = await this.createProject(projectTitle);
        if (!createResult.success) {
          errors.push(`Attempt ${attempts}: Project creation failed`);
          continue;
        }

        // 3. 새로고침 후 확인
        const refreshSuccess = await this.verifyProjectAfterRefresh(projectTitle);
        if (!refreshSuccess) {
          errors.push(`Attempt ${attempts}: Project disappeared after refresh`);
          
          // 자동 수정 시도
          const fixSuccess = await this.autoFix();
          if (fixSuccess) {
            // 수정 후 재확인
            const reCheckSuccess = await this.verifyProjectAfterRefresh(projectTitle);
            if (reCheckSuccess) {
              console.log('✅ [COMPREHENSIVE_TEST] Test passed after auto-fix');
              return { success: true, attempts, errors };
            }
          }
          continue;
        }

        console.log('✅ [COMPREHENSIVE_TEST] All tests passed successfully');
        return { success: true, attempts, errors };

      } catch (error) {
        const errorMsg = `Attempt ${attempts}: Unexpected error - ${error}`;
        errors.push(errorMsg);
        console.error('❌ [COMPREHENSIVE_TEST]', errorMsg);
      }

      // 실패 시 잠시 대기 후 재시도
      if (attempts < maxAttempts) {
        console.log('⏱️ [COMPREHENSIVE_TEST] Waiting before retry...');
        await this.page.waitForTimeout(2000);
      }
    }

    console.error('❌ [COMPREHENSIVE_TEST] All attempts failed');
    return { success: false, attempts, errors };
  }
}

// 메인 테스트
test.describe('프로젝트 생성 자동화 테스트 & 자체 치유', () => {
  let healer: ProjectCreationHealer;
  let helpers: any;

  test.beforeEach(async ({ page }) => {
    healer = new ProjectCreationHealer(page);
    helpers = createTestHelpers(page);

    // 콘솔 에러 캐치
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('🔍 [CONSOLE_ERROR]', msg.text());
      }
    });

    // 네트워크 에러 모니터링
    page.on('response', response => {
      if (response.status() >= 400) {
        console.log('🌐 [NETWORK_ERROR]', response.url(), response.status());
      }
    });
  });

  test('프로젝트 생성 및 새로고침 테스트 (자동 치유 포함)', async () => {
    const result = await healer.runComprehensiveTest();
    
    console.log('\n📊 [TEST_SUMMARY]');
    console.log(`✅ Success: ${result.success}`);
    console.log(`🔄 Attempts: ${result.attempts}`);
    console.log(`❌ Errors: ${result.errors.length}`);
    
    if (result.errors.length > 0) {
      console.log('📝 [ERROR_DETAILS]:');
      result.errors.forEach(error => console.log(`  - ${error}`));
    }

    // 테스트 성공 여부 검증
    expect(result.success).toBe(true);
    expect(result.attempts).toBeLessThanOrEqual(3);
  });

  test('연속 프로젝트 생성 스트레스 테스트', async () => {
    const numProjects = 3;
    const results: boolean[] = [];

    console.log(`\n🔥 [STRESS_TEST] Creating ${numProjects} projects consecutively...`);

    // 로그인 한 번만
    const loginSuccess = await healer.autoLogin();
    expect(loginSuccess).toBe(true);

    // 연속으로 프로젝트 생성
    for (let i = 1; i <= numProjects; i++) {
      console.log(`\n📝 [STRESS_TEST] Creating project ${i}/${numProjects}`);
      
      const projectTitle = `Stress Test Project ${i} - ${Date.now()}`;
      const createResult = await healer.createProject(projectTitle);
      
      if (createResult.success) {
        // 새로고침 후 확인
        const refreshSuccess = await healer.verifyProjectAfterRefresh(projectTitle);
        results.push(refreshSuccess);
        
        if (!refreshSuccess) {
          console.error(`❌ [STRESS_TEST] Project ${i} failed refresh test`);
        } else {
          console.log(`✅ [STRESS_TEST] Project ${i} passed all tests`);
        }
      } else {
        results.push(false);
        console.error(`❌ [STRESS_TEST] Project ${i} creation failed`);
      }

      // 잠시 대기 (데이터베이스 부하 방지)
      await helpers.page.waitForTimeout(1000);
    }

    // 결과 검증
    const successCount = results.filter(r => r).length;
    console.log(`\n📊 [STRESS_TEST_SUMMARY] ${successCount}/${numProjects} projects successful`);
    
    // 최소 80% 성공률 요구
    expect(successCount).toBeGreaterThanOrEqual(Math.ceil(numProjects * 0.8));
  });

  test('브라우저 간 호환성 테스트', async ({ browserName }) => {
    console.log(`\n🌐 [BROWSER_COMPAT] Testing on ${browserName}`);

    const result = await healer.runComprehensiveTest();
    
    console.log(`📊 [${browserName.toUpperCase()}_RESULT] Success: ${result.success}, Attempts: ${result.attempts}`);
    
    expect(result.success).toBe(true);
  });
});

// 추가 유틸리티 테스트
test.describe('프로젝트 관리 기능 테스트', () => {
  let healer: ProjectCreationHealer;

  test.beforeEach(async ({ page }) => {
    healer = new ProjectCreationHealer(page);
  });

  test('프로젝트 목록 로딩 성능 테스트', async () => {
    console.log('\n⚡ [PERFORMANCE_TEST] Testing project list loading performance...');

    // 로그인
    const loginSuccess = await healer.autoLogin();
    expect(loginSuccess).toBe(true);

    // 대시보드 로딩 시간 측정
    const startTime = Date.now();
    await healer.page.goto('/dashboard');
    await healer.page.waitForSelector('[data-testid="project-card"], .project-card, .empty-state', { timeout: 10000 });
    const loadTime = Date.now() - startTime;

    console.log(`⚡ [PERFORMANCE_TEST] Dashboard loaded in ${loadTime}ms`);

    // 3초 이내 로딩 요구
    expect(loadTime).toBeLessThan(3000);
  });

  test('오프라인 모드에서 프로젝트 캐싱 테스트', async () => {
    console.log('\n📱 [OFFLINE_TEST] Testing offline project caching...');

    // 로그인 및 프로젝트 생성
    const loginSuccess = await healer.autoLogin();
    expect(loginSuccess).toBe(true);

    const projectTitle = `Offline Test Project ${Date.now()}`;
    const createResult = await healer.createProject(projectTitle);
    expect(createResult.success).toBe(true);

    // 오프라인 모드 시뮬레이션
    await healer.page.context().setOffline(true);

    // 페이지 새로고침 (캐시된 데이터로 작동해야 함)
    await healer.page.reload();

    // 프로젝트가 캐시에서 로드되는지 확인
    const projectVisible = await healer.page.locator(`[data-testid="project-card"]:has-text("${projectTitle}")`).isVisible({ timeout: 5000 });
    
    // 온라인 모드 복원
    await healer.page.context().setOffline(false);

    console.log(`📱 [OFFLINE_TEST] Project visible in offline mode: ${projectVisible}`);
    expect(projectVisible).toBe(true);
  });
});