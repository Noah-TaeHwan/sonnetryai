import { test, expect } from '@playwright/test';

test.describe('Core User Flows', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.goto('/');
    
    await page.evaluate(() => {
      localStorage.setItem('auth', JSON.stringify({
        user: { id: 'test-user', email: 'test@example.com' },
        expires: Date.now() + 3600000
      }));
    });
  });

  test.describe('Authentication Flow', () => {
    test('should login with email and password', async ({ page }) => {
      // Clear auth to test login
      await page.evaluate(() => {
        localStorage.removeItem('auth');
      });

      await page.goto('/');
      
      // Should redirect to login
      await expect(page).toHaveURL('/login');
      
      // Fill login form
      await page.locator('[data-testid="email-input"]').fill('test@example.com');
      await page.locator('[data-testid="password-input"]').fill('password123');
      
      // Submit form
      await page.locator('[data-testid="login-button"]').click();
      
      // Should redirect to dashboard
      await expect(page).toHaveURL('/dashboard');
      await expect(page.locator('h1')).toContainText('Dashboard');
    });

    test('should signup with email and password', async ({ page }) => {
      await page.goto('/signup');
      
      // Fill signup form
      await page.locator('[data-testid="email-input"]').fill('newuser@example.com');
      await page.locator('[data-testid="password-input"]').fill('password123');
      await page.locator('[data-testid="confirm-password-input"]').fill('password123');
      
      // Submit form
      await page.locator('[data-testid="signup-button"]').click();
      
      // Should redirect to dashboard
      await expect(page).toHaveURL('/dashboard');
    });

    test('should login with Google OAuth', async ({ page }) => {
      await page.evaluate(() => {
        localStorage.removeItem('auth');
      });

      await page.goto('/login');
      
      // Mock Google OAuth flow
      await page.route('**/auth/google', route => {
        route.fulfill({
          status: 302,
          headers: {
            'Location': '/dashboard'
          }
        });
      });
      
      // Click Google login button
      await page.locator('[data-testid="google-login-button"]').click();
      
      // Should redirect to dashboard
      await expect(page).toHaveURL('/dashboard');
    });

    test('should handle login errors', async ({ page }) => {
      await page.evaluate(() => {
        localStorage.removeItem('auth');
      });

      // Mock login error
      await page.route('**/auth/login', route => {
        route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Invalid credentials' })
        });
      });

      await page.goto('/login');
      
      await page.locator('[data-testid="email-input"]').fill('wrong@example.com');
      await page.locator('[data-testid="password-input"]').fill('wrongpassword');
      await page.locator('[data-testid="login-button"]').click();
      
      // Should show error message
      await expect(page.locator('[data-testid="login-error"]')).toContainText('잘못된 이메일 또는 비밀번호');
    });

    test('should logout successfully', async ({ page }) => {
      await page.goto('/dashboard');
      
      // Click user menu
      await page.locator('[data-testid="user-menu-button"]').click();
      
      // Click logout
      await page.locator('[data-testid="logout-button"]').click();
      
      // Should redirect to landing page
      await expect(page).toHaveURL('/');
      
      // Auth should be cleared
      const auth = await page.evaluate(() => localStorage.getItem('auth'));
      expect(auth).toBeNull();
    });
  });

  test.describe('Project Management Flow', () => {
    test('should create new project', async ({ page }) => {
      await page.goto('/dashboard');
      
      // Click create new project
      await page.locator('[data-testid="create-project-button"]').click();
      
      // Fill project form
      await page.locator('[data-testid="project-title-input"]').fill('My New Novel');
      await page.locator('[data-testid="project-genre-select"]').selectOption('fantasy');
      await page.locator('[data-testid="project-type-select"]').selectOption('novel');
      await page.locator('[data-testid="target-words-input"]').fill('80000');
      await page.locator('[data-testid="project-description-textarea"]').fill('An epic fantasy adventure');
      
      // Submit form
      await page.locator('[data-testid="create-project-submit"]').click();
      
      // Should navigate to new project
      await expect(page).toHaveURL(/\/project\/[a-zA-Z0-9-]+/);
      await expect(page.locator('[data-testid="project-title"]')).toContainText('My New Novel');
    });

    test('should open existing project', async ({ page }) => {
      // Mock existing project
      await page.evaluate(() => {
        localStorage.setItem('projects', JSON.stringify([
          {
            id: 'existing-project',
            title: 'Existing Novel',
            genre: 'romance',
            wordCount: 15000,
            targetWordCount: 80000,
            lastModified: new Date().toISOString()
          }
        ]));
      });

      await page.goto('/dashboard');
      
      // Should show project card
      await expect(page.locator('[data-testid="project-card-existing-project"]')).toBeVisible();
      
      // Click project card
      await page.locator('[data-testid="project-card-existing-project"]').click();
      
      // Should navigate to project
      await expect(page).toHaveURL('/project/existing-project');
      await expect(page.locator('[data-testid="project-title"]')).toContainText('Existing Novel');
    });

    test('should edit project settings', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Click project settings
      await page.locator('[data-testid="project-settings-button"]').click();
      
      // Should open settings modal
      await expect(page.locator('[data-testid="project-settings-modal"]')).toBeVisible();
      
      // Edit project title
      await page.locator('[data-testid="edit-project-title"]').fill('Updated Title');
      
      // Save changes
      await page.locator('[data-testid="save-project-settings"]').click();
      
      // Should update project title
      await expect(page.locator('[data-testid="project-title"]')).toContainText('Updated Title');
    });

    test('should delete project', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Click project settings
      await page.locator('[data-testid="project-settings-button"]').click();
      
      // Click delete project
      await page.locator('[data-testid="delete-project-button"]').click();
      
      // Confirm deletion
      await page.locator('[data-testid="confirm-delete-button"]').click();
      
      // Should redirect to dashboard
      await expect(page).toHaveURL('/dashboard');
      
      // Should show deletion success message
      await expect(page.locator('[data-testid="success-message"]')).toContainText('프로젝트가 삭제되었습니다');
    });
  });

  test.describe('Document Management Flow', () => {
    test('should create new document', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Right-click in project explorer
      await page.locator('[data-testid="project-explorer"]').click({ button: 'right' });
      
      // Click create document
      await page.locator('[data-testid="create-document-menu"]').click();
      
      // Fill document form
      await page.locator('[data-testid="document-title-input"]').fill('Chapter 2');
      await page.locator('[data-testid="document-type-select"]').selectOption('chapter');
      
      // Submit form
      await page.locator('[data-testid="create-document-submit"]').click();
      
      // Should create new tab
      await expect(page.locator('[data-testid="tab-chapter-2"]')).toBeVisible();
      
      // Should show in project explorer
      await expect(page.locator('[data-testid="document-chapter-2"]')).toBeVisible();
    });

    test('should switch between document tabs', async ({ page }) => {
      // Mock multiple documents
      await page.evaluate(() => {
        window.testProject = {
          id: 'test-project',
          documents: [
            { id: 'doc-1', title: 'Chapter 1', content: 'Chapter 1 content' },
            { id: 'doc-2', title: 'Chapter 2', content: 'Chapter 2 content' }
          ]
        };
      });

      await page.goto('/project/test-project');
      
      // Should show both tabs
      await expect(page.locator('[data-testid="tab-chapter-1"]')).toBeVisible();
      await expect(page.locator('[data-testid="tab-chapter-2"]')).toBeVisible();
      
      // Click Chapter 2 tab
      await page.locator('[data-testid="tab-chapter-2"]').click();
      
      // Should show Chapter 2 content
      await expect(page.locator('[data-testid="text-editor"]')).toContainText('Chapter 2 content');
      
      // Tab should be active
      await expect(page.locator('[data-testid="tab-chapter-2"]')).toHaveClass(/active/);
    });

    test('should auto-save document changes', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Click in editor
      await page.locator('[data-testid="text-editor"]').click();
      
      // Type some text
      await page.keyboard.type('This is new content that should be auto-saved.');
      
      // Should show saving indicator
      await expect(page.locator('[data-testid="save-status"]')).toContainText('저장 중...');
      
      // Wait for auto-save (2 second debounce)
      await page.waitForTimeout(2500);
      
      // Should show saved status
      await expect(page.locator('[data-testid="save-status"]')).toContainText('저장됨');
    });

    test('should handle save errors', async ({ page }) => {
      // Mock save error
      await page.route('**/api/documents/*/save', route => {
        route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Save failed' })
        });
      });

      await page.goto('/project/test-project');
      await page.locator('[data-testid="text-editor"]').click();
      await page.keyboard.type('This save will fail.');
      
      // Wait for save attempt
      await page.waitForTimeout(2500);
      
      // Should show error status
      await expect(page.locator('[data-testid="save-status"]')).toContainText('저장 실패');
      
      // Should show retry button
      await expect(page.locator('[data-testid="retry-save-button"]')).toBeVisible();
    });
  });

  test.describe('Focus Mode Flow', () => {
    test('should enter and exit focus mode', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Click focus mode button
      await page.locator('[data-testid="focus-mode-button"]').click();
      
      // Should hide sidebars
      await expect(page.locator('[data-testid="left-sidebar"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="right-sidebar"]')).not.toBeVisible();
      
      // Should show focus timer
      await expect(page.locator('[data-testid="focus-timer"]')).toBeVisible();
      
      // Should expand editor to full width
      await expect(page.locator('[data-testid="text-editor"]')).toHaveCSS('width', /100%/);
      
      // Press Escape to exit
      await page.keyboard.press('Escape');
      
      // Should restore sidebars
      await expect(page.locator('[data-testid="left-sidebar"]')).toBeVisible();
      
      // Should hide focus timer
      await expect(page.locator('[data-testid="focus-timer"]')).not.toBeVisible();
    });

    test('should track focus session statistics', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Enter focus mode
      await page.locator('[data-testid="focus-mode-button"]').click();
      
      // Type some content
      await page.locator('[data-testid="text-editor"]').click();
      await page.keyboard.type('Focus mode writing content.');
      
      // Wait a bit for session tracking
      await page.waitForTimeout(1000);
      
      // Exit focus mode
      await page.keyboard.press('Escape');
      
      // Should show focus session summary
      await expect(page.locator('[data-testid="focus-session-summary"]')).toBeVisible();
      
      // Should show session stats
      await expect(page.locator('[data-testid="session-duration"]')).toBeVisible();
      await expect(page.locator('[data-testid="words-written"]')).toBeVisible();
      await expect(page.locator('[data-testid="productivity-score"]')).toBeVisible();
    });
  });

  test.describe('Authorship Tracking Flow', () => {
    test('should track human-written content', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Type content manually
      await page.locator('[data-testid="text-editor"]').click();
      await page.keyboard.type('This is human-written content.');
      
      // Should mark as human-authored
      await expect(page.locator('[data-author="human"]')).toBeVisible();
    });

    test('should show authorship report', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Click authorship report button
      await page.locator('[data-testid="authorship-report-button"]').click();
      
      // Should show authorship modal
      await expect(page.locator('[data-testid="authorship-report-modal"]')).toBeVisible();
      
      // Should show authorship breakdown
      await expect(page.locator('[data-testid="human-percentage"]')).toBeVisible();
      await expect(page.locator('[data-testid="ai-assisted-percentage"]')).toBeVisible();
      await expect(page.locator('[data-testid="ai-generated-percentage"]')).toBeVisible();
      
      // Should show export options
      await expect(page.locator('[data-testid="export-with-metadata"]')).toBeVisible();
      await expect(page.locator('[data-testid="export-clean"]')).toBeVisible();
    });

    test('should toggle authorship visibility', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Should show authorship indicators by default
      await expect(page.locator('[data-testid="authorship-indicators"]')).toBeVisible();
      
      // Click toggle button
      await page.locator('[data-testid="toggle-authorship-button"]').click();
      
      // Should hide authorship indicators
      await expect(page.locator('[data-testid="authorship-indicators"]')).not.toBeVisible();
      
      // Click toggle again
      await page.locator('[data-testid="toggle-authorship-button"]').click();
      
      // Should show authorship indicators again
      await expect(page.locator('[data-testid="authorship-indicators"]')).toBeVisible();
    });
  });

  test.describe('Language Switching Flow', () => {
    test('should switch language with keyboard shortcut', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Should start in English (or default language)
      await expect(page.locator('[data-testid="language-indicator"]')).toContainText('EN');
      
      // Press Ctrl+Shift+L to switch language
      await page.keyboard.press('Control+Shift+KeyL');
      
      // Should switch to Korean
      await expect(page.locator('[data-testid="language-indicator"]')).toContainText('KO');
      
      // UI should be in Korean
      await expect(page.locator('[data-testid="focus-mode-button"]')).toContainText('집중 모드');
    });

    test('should switch language via menu', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Click language switcher
      await page.locator('[data-testid="language-switcher"]').click();
      
      // Select Korean
      await page.locator('[data-testid="language-option-ko"]').click();
      
      // Should switch to Korean
      await expect(page.locator('[data-testid="language-indicator"]')).toContainText('KO');
      
      // Should show language change notification
      await expect(page.locator('[data-testid="language-change-toast"]')).toContainText('언어가 한국어로 변경되었습니다');
    });

    test('should preserve cursor position during language switch', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Type some content and position cursor
      await page.locator('[data-testid="text-editor"]').click();
      await page.keyboard.type('Hello world. This is a test.');
      await page.keyboard.press('Home'); // Move to beginning
      await page.keyboard.press('ArrowRight'); // Move to after 'H'
      
      // Switch language
      await page.keyboard.press('Control+Shift+KeyL');
      
      // Cursor position should be preserved
      await page.keyboard.type('i');
      
      // Should insert at the correct position
      const content = await page.locator('[data-testid="text-editor"]').textContent();
      expect(content).toContain('Hiello world');
    });
  });

  test.describe('Keyboard Shortcuts Flow', () => {
    test('should show keyboard shortcuts help', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Press F1 or Ctrl+? to show help
      await page.keyboard.press('F1');
      
      // Should show shortcuts modal
      await expect(page.locator('[data-testid="shortcuts-help-modal"]')).toBeVisible();
      
      // Should show shortcut categories
      await expect(page.locator('[data-testid="shortcuts-general"]')).toBeVisible();
      await expect(page.locator('[data-testid="shortcuts-editor"]')).toBeVisible();
      await expect(page.locator('[data-testid="shortcuts-ai"]')).toBeVisible();
    });

    test('should use panel focus shortcuts', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Press Ctrl+1 to focus left panel
      await page.keyboard.press('Control+Digit1');
      await expect(page.locator('[data-testid="left-sidebar"]')).toBeFocused();
      
      // Press Ctrl+2 to focus editor
      await page.keyboard.press('Control+Digit2');
      await expect(page.locator('[data-testid="text-editor"]')).toBeFocused();
      
      // Press Ctrl+3 to focus right panel
      await page.keyboard.press('Control+Digit3');
      await expect(page.locator('[data-testid="right-sidebar"]')).toBeFocused();
    });

    test('should use AI shortcuts', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Press Ctrl+K to open AI chat
      await page.keyboard.press('Control+KeyK');
      await expect(page.locator('[data-testid="ai-chat-panel"]')).toBeVisible();
      
      // Press Ctrl+G to trigger ghost text
      await page.locator('[data-testid="text-editor"]').click();
      await page.keyboard.press('Control+KeyG');
      
      // Should show ghost text loading or suggestion
      await expect(page.locator('[data-testid="ghost-text"], [data-testid="ghost-text-loading"]')).toBeVisible();
    });
  });
});