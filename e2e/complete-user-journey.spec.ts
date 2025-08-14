import { test, expect } from '@playwright/test';
import { createTestHelpers, TestData, TestAssertions } from './test-helpers';

test.describe('Complete User Journey', () => {
  test('should complete full user journey from signup to writing', async ({ page }) => {
    const helpers = createTestHelpers(page);
    
    // Step 1: Landing page and signup
    await page.goto('/');
    
    // Should show landing page
    await expect(page.locator('h1')).toContainText('SonnetryAI');
    
    // Click signup
    await page.locator('[data-testid="signup-button"]').click();
    await expect(page).toHaveURL('/signup');
    
    // Fill signup form
    await page.locator('[data-testid="email-input"]').fill('newuser@example.com');
    await page.locator('[data-testid="password-input"]').fill('password123');
    await page.locator('[data-testid="confirm-password-input"]').fill('password123');
    await page.locator('[data-testid="signup-submit"]').click();
    
    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    
    // Step 2: Smart Import workflow
    await page.locator('[data-testid="smart-import-card"]').click();
    
    // Upload a document
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'my-novel.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from(`
        Chapter 1: The Beginning
        
        Alice stood at the edge of the forest, her heart pounding with anticipation. 
        The ancient trees seemed to whisper secrets in the wind.
        
        "Are you ready?" asked her companion, Marcus, a tall warrior with kind eyes.
        
        "As ready as I'll ever be," Alice replied, gripping her staff tightly.
        
        Chapter 2: Into the Unknown
        
        They ventured deeper into the forest, where magical creatures dwelled.
        The Crystal Cave lay somewhere ahead, holding the key to their quest.
      `)
    });
    
    await page.locator('[data-testid="upload-button"]').click();
    
    // Wait for analysis to complete
    await expect(page.locator('[data-testid="analysis-complete"]')).toBeVisible({ timeout: 15000 });
    
    // Should show extracted content
    await expect(page.locator('[data-testid="extracted-chapters"]')).toContainText('Chapter 1: The Beginning');
    await expect(page.locator('[data-testid="extracted-chapters"]')).toContainText('Chapter 2: Into the Unknown');
    await expect(page.locator('[data-testid="extracted-characters"]')).toContainText('Alice');
    await expect(page.locator('[data-testid="extracted-characters"]')).toContainText('Marcus');
    
    // Create project from analysis
    await page.locator('[data-testid="create-project-button"]').click();
    
    // Should navigate to project editor
    await expect(page).toHaveURL(/\/project\/[a-zA-Z0-9-]+/);
    await helpers.waitForEditorReady();
    
    // Step 3: Explore the editor interface
    // Should show project structure
    await expect(page.locator('[data-testid="project-explorer"]')).toContainText('Chapter 1: The Beginning');
    await expect(page.locator('[data-testid="project-explorer"]')).toContainText('Chapter 2: Into the Unknown');
    
    // Should show character cards
    await expect(page.locator('[data-testid="story-card"]')).toContainText('Alice');
    await expect(page.locator('[data-testid="story-card"]')).toContainText('Marcus');
    
    // Should show writing stats
    await expect(page.locator('[data-testid="writing-card"]')).toBeVisible();
    
    // Step 4: Test Ghost Text functionality
    await page.locator('[data-testid="text-editor"]').click();
    
    // Position cursor at end of existing content
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    
    // Type to trigger ghost text
    await helpers.typeRealistic('Alice looked around nervously', 40);
    
    // Should show ghost text suggestion
    await helpers.waitForGhostText();
    
    // Accept the suggestion
    await helpers.acceptGhostText();
    
    // Should mark as AI-assisted
    await helpers.verifyAuthorshipTracking('ai_assisted');
    
    // Step 5: Test AI Chat functionality
    await helpers.openAIChat();
    
    // Switch to brainstorming mode
    await page.locator('[data-testid="chat-mode-brainstorming"]').click();
    
    // Send a message
    await helpers.sendChatMessage('What should happen next in Alice\'s journey?');
    
    // Should receive AI response
    await expect(page.locator('[data-testid="ai-message"]').last()).toContainText('Alice');
    
    // Should show action buttons
    await expect(page.locator('[data-testid="chat-action-insert_text"]')).toBeVisible();
    
    // Execute an action
    await page.locator('[data-testid="chat-action-insert_text"]').click();
    
    // Should insert AI-generated content
    await helpers.verifyAuthorshipTracking('ai_generated');
    
    // Step 6: Test Focus Mode
    await helpers.enterFocusMode();
    
    // Write in focus mode
    await page.locator('[data-testid="text-editor"]').click();
    await helpers.typeRealistic('In focus mode, Alice discovered her true potential.', 50);
    
    // Should track focus session
    await expect(page.locator('[data-testid="focus-timer"]')).toBeVisible();
    
    // Exit focus mode
    await helpers.exitFocusMode();
    
    // Should show focus session summary
    await expect(page.locator('[data-testid="focus-session-summary"]')).toBeVisible();
    
    // Step 7: Test document management
    // Create a new chapter
    await page.locator('[data-testid="project-explorer"]').click({ button: 'right' });
    await page.locator('[data-testid="create-document-menu"]').click();
    
    await page.locator('[data-testid="document-title-input"]').fill('Chapter 3: The Discovery');
    await page.locator('[data-testid="document-type-select"]').selectOption('chapter');
    await page.locator('[data-testid="create-document-submit"]').click();
    
    // Should create new tab
    await expect(page.locator('[data-testid="tab-chapter-3-the-discovery"]')).toBeVisible();
    
    // Write content in new chapter
    await page.locator('[data-testid="text-editor"]').click();
    await helpers.typeRealistic('Chapter 3 begins with a new discovery...', 45);
    
    // Should auto-save
    await helpers.waitForAutoSave();
    
    // Step 8: Test authorship tracking and reporting
    await page.locator('[data-testid="authorship-report-button"]').click();
    
    // Should show authorship breakdown
    await expect(page.locator('[data-testid="authorship-report-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="human-percentage"]')).toBeVisible();
    await expect(page.locator('[data-testid="ai-assisted-percentage"]')).toBeVisible();
    await expect(page.locator('[data-testid="ai-generated-percentage"]')).toBeVisible();
    
    // Close report
    await page.locator('[data-testid="close-authorship-report"]').click();
    
    // Step 9: Test language switching
    await helpers.switchLanguage('ko');
    
    // UI should be in Korean
    await expect(page.locator('[data-testid="focus-mode-button"]')).toContainText('집중 모드');
    
    // Switch back to English
    await helpers.switchLanguage('en');
    
    // Step 10: Test export functionality
    await page.locator('[data-testid="export-button"]').click();
    
    // Should show export options
    await expect(page.locator('[data-testid="export-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="export-with-metadata"]')).toBeVisible();
    await expect(page.locator('[data-testid="export-clean"]')).toBeVisible();
    
    // Export clean version
    await page.locator('[data-testid="export-clean"]').click();
    
    // Should trigger download
    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-testid="confirm-export"]').click();
    const download = await downloadPromise;
    
    expect(download.suggestedFilename()).toContain('.docx');
    
    // Step 11: Return to dashboard and verify project is saved
    await page.locator('[data-testid="dashboard-link"]').click();
    await expect(page).toHaveURL('/dashboard');
    
    // Should show the created project
    await expect(page.locator('[data-testid^="project-card-"]')).toBeVisible();
    
    // Project should show updated word count
    const projectCard = page.locator('[data-testid^="project-card-"]').first();
    await expect(projectCard).toContainText('단어');
    
    // Step 12: Test project reopening
    await projectCard.click();
    
    // Should return to project with all content preserved
    await helpers.waitForEditorReady();
    await expect(page.locator('[data-testid="text-editor"]')).toContainText('Alice looked around nervously');
    await expect(page.locator('[data-testid="text-editor"]')).toContainText('Chapter 3 begins with a new discovery');
    
    // Authorship should be preserved
    await expect(page.locator('[data-author="human"]')).toBeVisible();
    await expect(page.locator('[data-author="ai_assisted"]')).toBeVisible();
    await expect(page.locator('[data-author="ai_generated"]')).toBeVisible();
    
    // Step 13: Test logout
    await page.locator('[data-testid="user-menu-button"]').click();
    await page.locator('[data-testid="logout-button"]').click();
    
    // Should redirect to landing page
    await expect(page).toHaveURL('/');
    
    // Auth should be cleared
    const auth = await page.evaluate(() => localStorage.getItem('auth'));
    expect(auth).toBeNull();
  });

  test('should handle errors gracefully throughout the journey', async ({ page }) => {
    const helpers = createTestHelpers(page);
    
    // Set up auth but mock API failures
    await helpers.setupAuth();
    
    // Mock various API failures
    await page.route('**/api/smart-import/analyze', route => {
      route.fulfill({ status: 500, body: JSON.stringify({ error: 'Analysis failed' }) });
    });
    
    await page.route('**/api/ghost-text', route => {
      route.fulfill({ status: 503, body: JSON.stringify({ error: 'Service unavailable' }) });
    });
    
    await page.route('**/api/ai-chat', route => {
      route.fulfill({ status: 429, body: JSON.stringify({ error: 'Rate limit exceeded' }) });
    });
    
    await page.goto('/dashboard');
    
    // Test Smart Import error handling
    await page.locator('[data-testid="smart-import-card"]').click();
    
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('Test content')
    });
    
    await page.locator('[data-testid="upload-button"]').click();
    
    // Should show error message
    await expect(page.locator('[data-testid="analysis-error"]')).toContainText('분석 중 오류가 발생했습니다');
    
    // Should show retry option
    await expect(page.locator('[data-testid="retry-analysis-button"]')).toBeVisible();
    
    // Create project manually instead
    await page.locator('[data-testid="close-import-modal"]').click();
    await page.locator('[data-testid="create-project-button"]').click();
    
    await page.locator('[data-testid="project-title-input"]').fill('Error Test Project');
    await page.locator('[data-testid="project-genre-select"]').selectOption('fantasy');
    await page.locator('[data-testid="create-project-submit"]').click();
    
    await helpers.waitForEditorReady();
    
    // Test Ghost Text error handling
    await page.locator('[data-testid="text-editor"]').click();
    await helpers.typeRealistic('This should trigger an error', 40);
    
    // Should not show ghost text due to error
    await page.waitForTimeout(1000);
    await expect(page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
    
    // Test AI Chat error handling
    await helpers.openAIChat();
    await helpers.sendChatMessage('This should fail');
    
    // Should show error message
    await expect(page.locator('[data-testid="chat-error"]')).toContainText('일시적으로 사용할 수 없습니다');
    
    // Should show retry button
    await expect(page.locator('[data-testid="retry-message-button"]')).toBeVisible();
    
    // App should remain functional despite errors
    await page.locator('[data-testid="text-editor"]').click();
    await helpers.typeRealistic('The app should still work for basic editing', 40);
    
    // Should still track authorship for human content
    await helpers.verifyAuthorshipTracking('human');
    
    // Should still auto-save
    await helpers.waitForAutoSave();
  });

  test('should work offline and sync when back online', async ({ page }) => {
    const helpers = createTestHelpers(page);
    
    await helpers.setupAuth();
    await helpers.setupMockProject();
    await page.goto('/project/test-project');
    await helpers.waitForEditorReady();
    
    // Work online first
    await page.locator('[data-testid="text-editor"]').click();
    await helpers.typeRealistic('Online content', 40);
    await helpers.waitForAutoSave();
    
    // Go offline
    await helpers.simulateOffline();
    
    // Should show offline indicator
    await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();
    
    // Continue working offline
    await helpers.typeRealistic(' and offline content', 40);
    
    // Should save locally
    await expect(page.locator('[data-testid="save-status"]')).toContainText('오프라인 저장됨');
    
    // Go back online
    await helpers.restoreOnline();
    
    // Should sync automatically
    await expect(page.locator('[data-testid="sync-status"]')).toContainText('동기화 중');
    await expect(page.locator('[data-testid="sync-status"]')).toContainText('동기화 완료');
    
    // Content should be preserved
    await expect(page.locator('[data-testid="text-editor"]')).toContainText('Online content and offline content');
  });

  test('should maintain performance under load', async ({ page }) => {
    const helpers = createTestHelpers(page);
    
    await helpers.setupAuth();
    await helpers.setupMockProject();
    await page.goto('/project/test-project');
    await helpers.waitForEditorReady();
    
    // Measure initial performance
    const initialMetrics = await helpers.measurePerformance();
    
    // Simulate heavy usage
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type a lot of content quickly
    for (let i = 0; i < 50; i++) {
      await helpers.typeRealistic(`Paragraph ${i}: This is a lot of content to test performance. `, 80);
      
      // Trigger ghost text occasionally
      if (i % 10 === 0) {
        await page.waitForTimeout(400); // Allow ghost text to trigger
        if (await page.locator('[data-testid="ghost-text"]').isVisible()) {
          await page.keyboard.press('Tab'); // Accept suggestion
        }
      }
    }
    
    // Should still be responsive
    const finalMetrics = await helpers.measurePerformance();
    
    // Performance shouldn't degrade significantly
    expect(finalMetrics.domContentLoaded).toBeLessThan(initialMetrics.domContentLoaded * 2);
    
    // Should still auto-save
    await helpers.waitForAutoSave();
    
    // UI should still be responsive
    await helpers.openAIChat();
    await expect(page.locator('[data-testid="ai-chat-panel"]')).toBeVisible();
  });
});