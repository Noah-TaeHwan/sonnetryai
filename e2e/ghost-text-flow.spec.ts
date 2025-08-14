import { test, expect } from '@playwright/test';

test.describe('Ghost Text Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.goto('/');
    
    // Mock login state
    await page.evaluate(() => {
      localStorage.setItem('auth', JSON.stringify({
        user: { id: 'test-user', email: 'test@example.com' },
        expires: Date.now() + 3600000
      }));
    });

    // Mock project data
    await page.evaluate(() => {
      localStorage.setItem('currentProject', JSON.stringify({
        id: 'test-project',
        title: 'Test Novel',
        documents: [
          {
            id: 'doc-1',
            title: 'Chapter 1',
            content: 'This is the beginning of the story.',
            type: 'chapter'
          }
        ]
      }));
    });
  });

  test('should show ghost text suggestions while typing', async ({ page }) => {
    // Navigate to project editor
    await page.goto('/project/test-project');
    
    // Wait for editor to load
    await expect(page.locator('[data-testid="text-editor"]')).toBeVisible();
    
    // Click in the editor to focus
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type some text
    await page.keyboard.type('The protagonist walked into the dark');
    
    // Wait for ghost text to appear (300ms debounce + processing time)
    await page.waitForTimeout(500);
    
    // Should show ghost text suggestion
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible();
    
    // Ghost text should have proper styling
    await expect(page.locator('[data-testid="ghost-text"]')).toHaveCSS('opacity', '0.5');
  });

  test('should accept ghost text with Tab key', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type text and wait for ghost text
    await page.keyboard.type('The character felt');
    await page.waitForTimeout(500);
    
    // Verify ghost text appears
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible();
    
    // Get the ghost text content
    const ghostText = await page.locator('[data-testid="ghost-text"]').textContent();
    
    // Press Tab to accept
    await page.keyboard.press('Tab');
    
    // Ghost text should disappear
    await expect(page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
    
    // Text should be inserted into editor
    const editorContent = await page.locator('[data-testid="text-editor"]').textContent();
    expect(editorContent).toContain(ghostText);
    
    // Should mark as AI-assisted in authorship ledger
    await expect(page.locator('[data-author="ai_assisted"]')).toBeVisible();
  });

  test('should dismiss ghost text with Escape key', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type text and wait for ghost text
    await page.keyboard.type('The story begins when');
    await page.waitForTimeout(500);
    
    // Verify ghost text appears
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible();
    
    // Press Escape to dismiss
    await page.keyboard.press('Escape');
    
    // Ghost text should disappear
    await expect(page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
  });

  test('should dismiss ghost text when continuing to type', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type text and wait for ghost text
    await page.keyboard.type('The mysterious figure');
    await page.waitForTimeout(500);
    
    // Verify ghost text appears
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible();
    
    // Continue typing
    await page.keyboard.type(' appeared suddenly');
    
    // Ghost text should disappear immediately
    await expect(page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
  });

  test('should adapt suggestions based on scene type', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type dialogue opening
    await page.keyboard.type('"Hello," she said');
    await page.waitForTimeout(500);
    
    // Should detect dialogue scene and provide appropriate suggestions
    const ghostText = await page.locator('[data-testid="ghost-text"]').textContent();
    
    // Ghost text for dialogue should include speech patterns or dialogue tags
    expect(ghostText).toMatch(/[,.]|said|replied|whispered|shouted/);
  });

  test('should show loading indicator for slow responses', async ({ page }) => {
    // Mock slow API response
    await page.route('**/api/ghost-text', route => {
      setTimeout(() => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ suggestion: 'slowly generated text' })
        });
      }, 1000);
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type text
    await page.keyboard.type('The slow response');
    
    // Should show loading indicator after 300ms
    await page.waitForTimeout(400);
    await expect(page.locator('[data-testid="ghost-text-loading"]')).toBeVisible();
    
    // Should eventually show the suggestion
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible({ timeout: 2000 });
    await expect(page.locator('[data-testid="ghost-text-loading"]')).not.toBeVisible();
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Mock API error
    await page.route('**/api/ghost-text', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'AI service unavailable' })
      });
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type text
    await page.keyboard.type('This should fail');
    await page.waitForTimeout(500);
    
    // Should not show ghost text
    await expect(page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
    
    // Should not show error to user (fail silently)
    await expect(page.locator('[data-testid="ghost-text-error"]')).not.toBeVisible();
  });

  test('should respect user typing speed for suggestions', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type very quickly (simulate >40 WPM)
    const fastText = 'This is very fast typing without pauses';
    for (const char of fastText) {
      await page.keyboard.type(char);
      await page.waitForTimeout(20); // Very fast typing
    }
    
    // Should not show ghost text during fast typing
    await expect(page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
    
    // Wait for typing to "stop"
    await page.waitForTimeout(400);
    
    // Now should show ghost text
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible();
  });

  test('should provide context-aware suggestions', async ({ page }) => {
    // Set up character context
    await page.evaluate(() => {
      window.testProject = {
        ...JSON.parse(localStorage.getItem('currentProject')),
        characters: [
          {
            id: 'char-1',
            name: 'Alice',
            role: 'protagonist',
            traits: ['brave', 'curious']
          }
        ]
      };
      localStorage.setItem('currentProject', JSON.stringify(window.testProject));
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type character name to establish context
    await page.keyboard.type('Alice looked around nervously');
    await page.waitForTimeout(500);
    
    // Should provide suggestions that match character traits
    const ghostText = await page.locator('[data-testid="ghost-text"]').textContent();
    
    // Should reflect character's brave/curious nature
    expect(ghostText).toMatch(/brave|curious|determined|explored|investigated/i);
  });

  test('should work in different languages', async ({ page }) => {
    // Set language to Korean
    await page.evaluate(() => {
      localStorage.setItem('language', 'ko');
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="text-editor"]').click();
    
    // Type Korean text
    await page.keyboard.type('주인공은 어둠 속으로');
    await page.waitForTimeout(500);
    
    // Should show Korean ghost text
    await expect(page.locator('[data-testid="ghost-text"]')).toBeVisible();
    
    const ghostText = await page.locator('[data-testid="ghost-text"]').textContent();
    
    // Should contain Korean characters
    expect(ghostText).toMatch(/[가-힣]/);
  });
});