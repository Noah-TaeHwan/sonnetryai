import { test, expect } from '@playwright/test';
import { createTestHelpers, TestData } from './test-helpers';

test.describe('Smart Import Flow', () => {
  test.beforeEach(async ({ page }) => {
    const helpers = createTestHelpers(page);
    
    // Set up authentication and mock APIs
    await helpers.setupAuth();
    await helpers.mockAPIResponses();
    
    await page.goto('/');
  });

  test('should complete full smart import process', async ({ page }) => {
    // Navigate to dashboard
    await page.goto('/dashboard');
    
    // Wait for dashboard to load
    await expect(page.locator('h1')).toContainText('Dashboard');
    
    // Click on Smart Import card
    await page.locator('[data-testid="smart-import-card"]').click();
    
    // Should open file upload modal
    await expect(page.locator('[data-testid="file-upload-modal"]')).toBeVisible();
    
    // Upload a test file
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-document.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('Mock document content for testing')
    });
    
    // Click upload button
    await page.locator('[data-testid="upload-button"]').click();
    
    // Should show progress indicator
    await expect(page.locator('[data-testid="upload-progress"]')).toBeVisible();
    
    // Wait for analysis to complete (mock)
    await page.waitForSelector('[data-testid="analysis-complete"]', { timeout: 10000 });
    
    // Should show analysis results
    await expect(page.locator('[data-testid="analysis-results"]')).toBeVisible();
    
    // Should show extracted chapters
    await expect(page.locator('[data-testid="extracted-chapters"]')).toBeVisible();
    
    // Should show extracted characters
    await expect(page.locator('[data-testid="extracted-characters"]')).toBeVisible();
    
    // Click create project button
    await page.locator('[data-testid="create-project-button"]').click();
    
    // Should navigate to the new project
    await expect(page).toHaveURL(/\/project\/[a-zA-Z0-9-]+/);
    
    // Should show project editor
    await expect(page.locator('[data-testid="project-editor"]')).toBeVisible();
  });

  test('should handle file validation errors', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Click on Smart Import card
    await page.locator('[data-testid="smart-import-card"]').click();
    
    // Try to upload an unsupported file type
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-image.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('fake image data')
    });
    
    // Should show validation error
    await expect(page.locator('[data-testid="file-error"]')).toContainText('지원하지 않는 파일 형식');
    
    // Upload button should be disabled
    await expect(page.locator('[data-testid="upload-button"]')).toBeDisabled();
  });

  test('should handle large file size errors', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Click on Smart Import card
    await page.locator('[data-testid="smart-import-card"]').click();
    
    // Try to upload a large file (mock)
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'large-document.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.alloc(51 * 1024 * 1024) // 51MB
    });
    
    // Should show size error
    await expect(page.locator('[data-testid="file-error"]')).toContainText('파일 크기가 50MB를 초과');
  });

  test('should allow manual editing of analysis results', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Complete upload process (abbreviated)
    await page.locator('[data-testid="smart-import-card"]').click();
    
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-document.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('Mock document content')
    });
    
    await page.locator('[data-testid="upload-button"]').click();
    await page.waitForSelector('[data-testid="analysis-complete"]');
    
    // Edit character information
    await page.locator('[data-testid="edit-character-0"]').click();
    
    // Should open character edit modal
    await expect(page.locator('[data-testid="character-edit-modal"]')).toBeVisible();
    
    // Edit character name
    await page.locator('[data-testid="character-name-input"]').fill('Updated Character Name');
    
    // Save changes
    await page.locator('[data-testid="save-character-button"]').click();
    
    // Should update the character list
    await expect(page.locator('[data-testid="character-0-name"]')).toContainText('Updated Character Name');
  });

  test('should handle analysis failures gracefully', async ({ page }) => {
    // Mock API to return analysis failure
    await page.route('**/api/analyze-document', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Analysis failed' })
      });
    });

    await page.goto('/dashboard');
    await page.locator('[data-testid="smart-import-card"]').click();
    
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-document.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('Mock document content')
    });
    
    await page.locator('[data-testid="upload-button"]').click();
    
    // Should show error message
    await expect(page.locator('[data-testid="analysis-error"]')).toContainText('분석 중 오류가 발생했습니다');
    
    // Should show retry button
    await expect(page.locator('[data-testid="retry-analysis-button"]')).toBeVisible();
  });
});