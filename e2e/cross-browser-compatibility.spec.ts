import { test, expect, devices } from '@playwright/test';

// Test core functionality across different browsers
test.describe('Cross-Browser Compatibility', () => {
  // Test on different browser engines
  ['chromium', 'firefox', 'webkit'].forEach(browserName => {
    test.describe(`${browserName} compatibility`, () => {
      test.beforeEach(async ({ page }) => {
        // Mock authentication for all browsers
        await page.goto('/');
        
        await page.evaluate(() => {
          localStorage.setItem('auth', JSON.stringify({
            user: { id: 'test-user', email: 'test@example.com' },
            expires: Date.now() + 3600000
          }));

          localStorage.setItem('currentProject', JSON.stringify({
            id: 'test-project',
            title: 'Cross-Browser Test Project',
            documents: [
              {
                id: 'doc-1',
                title: 'Chapter 1',
                content: 'Test content for cross-browser testing.',
                type: 'chapter'
              }
            ]
          }));
        });
      });

      test(`should load dashboard correctly in ${browserName}`, async ({ page }) => {
        await page.goto('/dashboard');
        
        // Basic layout should work
        await expect(page.locator('h1')).toContainText('Dashboard');
        await expect(page.locator('[data-testid="create-project-button"]')).toBeVisible();
        
        // CSS Grid/Flexbox should work
        const projectGrid = page.locator('[data-testid="projects-grid"]');
        await expect(projectGrid).toBeVisible();
        
        // Check responsive design
        await page.setViewportSize({ width: 768, height: 1024 }); // Tablet
        await expect(projectGrid).toBeVisible();
        
        await page.setViewportSize({ width: 375, height: 667 }); // Mobile
        await expect(projectGrid).toBeVisible();
      });

      test(`should handle text editing in ${browserName}`, async ({ page }) => {
        await page.goto('/project/test-project');
        
        // Wait for editor to load
        await expect(page.locator('[data-testid="text-editor"]')).toBeVisible();
        
        // Click and type
        await page.locator('[data-testid="text-editor"]').click();
        await page.keyboard.type('Testing text input in ' + browserName);
        
        // Verify text was entered
        const content = await page.locator('[data-testid="text-editor"]').textContent();
        expect(content).toContain('Testing text input in ' + browserName);
        
        // Test selection
        await page.keyboard.press('Control+a');
        const selection = await page.evaluate(() => window.getSelection()?.toString());
        expect(selection).toContain('Testing text input');
        
        // Test copy/paste
        await page.keyboard.press('Control+c');
        await page.keyboard.press('End');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Control+v');
        
        const updatedContent = await page.locator('[data-testid="text-editor"]').textContent();
        expect(updatedContent).toContain('Testing text input in ' + browserName);
      });

      test(`should handle CSS animations in ${browserName}`, async ({ page }) => {
        await page.goto('/project/test-project');
        
        // Test card expansion animation
        const storyCard = page.locator('[data-testid="story-card"]');
        await expect(storyCard).toBeVisible();
        
        // Trigger expansion
        await page.locator('[data-testid="text-editor"]').click();
        await page.keyboard.type('Alice'); // Trigger character mention
        
        // Animation should complete within reasonable time
        await page.waitForTimeout(500);
        
        // Card should be expanded
        const cardHeight = await storyCard.evaluate(el => el.getBoundingClientRect().height);
        expect(cardHeight).toBeGreaterThan(100);
      });

      test(`should handle file uploads in ${browserName}`, async ({ page }) => {
        await page.goto('/dashboard');
        
        // Click Smart Import
        await page.locator('[data-testid="smart-import-card"]').click();
        
        // File input should be accessible
        const fileInput = page.locator('input[type="file"]');
        await expect(fileInput).toBeVisible();
        
        // Test file selection
        await fileInput.setInputFiles({
          name: 'test-document.docx',
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          buffer: Buffer.from('Test document content')
        });
        
        // Upload button should be enabled
        await expect(page.locator('[data-testid="upload-button"]')).toBeEnabled();
      });

      test(`should handle keyboard events in ${browserName}`, async ({ page }) => {
        await page.goto('/project/test-project');
        
        // Test focus mode shortcut
        await page.keyboard.press('F11');
        await expect(page.locator('[data-testid="left-sidebar"]')).not.toBeVisible();
        
        // Test language switch shortcut
        await page.keyboard.press('Control+Shift+KeyL');
        await page.waitForTimeout(300); // Animation time
        
        // Test AI chat shortcut
        await page.keyboard.press('Control+KeyK');
        await expect(page.locator('[data-testid="ai-chat-panel"]')).toBeVisible();
        
        // Test panel focus shortcuts
        await page.keyboard.press('Control+Digit2');
        await expect(page.locator('[data-testid="text-editor"]')).toBeFocused();
      });

      test(`should handle local storage in ${browserName}`, async ({ page }) => {
        await page.goto('/project/test-project');
        
        // Type some content
        await page.locator('[data-testid="text-editor"]').click();
        await page.keyboard.type('Local storage test content');
        
        // Wait for auto-save
        await page.waitForTimeout(2500);
        
        // Refresh page
        await page.reload();
        
        // Content should be restored
        await expect(page.locator('[data-testid="text-editor"]')).toContainText('Local storage test content');
      });

      test(`should handle responsive design in ${browserName}`, async ({ page }) => {
        // Test desktop layout
        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.goto('/project/test-project');
        
        // All panels should be visible
        await expect(page.locator('[data-testid="left-sidebar"]')).toBeVisible();
        await expect(page.locator('[data-testid="text-editor"]')).toBeVisible();
        await expect(page.locator('[data-testid="right-sidebar"]')).toBeVisible();
        
        // Test tablet layout
        await page.setViewportSize({ width: 768, height: 1024 });
        
        // Layout should adapt
        await expect(page.locator('[data-testid="text-editor"]')).toBeVisible();
        
        // Test mobile layout
        await page.setViewportSize({ width: 375, height: 667 });
        
        // Should still be functional
        await expect(page.locator('[data-testid="text-editor"]')).toBeVisible();
        
        // Mobile menu should be accessible
        const mobileMenu = page.locator('[data-testid="mobile-menu-button"]');
        if (await mobileMenu.isVisible()) {
          await mobileMenu.click();
          await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
        }
      });

      test(`should handle WebSocket connections in ${browserName}`, async ({ page }) => {
        // Mock WebSocket for real-time features
        await page.addInitScript(() => {
          class MockWebSocket {
            constructor(url) {
              this.url = url;
              this.readyState = 1; // OPEN
              setTimeout(() => {
                if (this.onopen) this.onopen();
              }, 100);
            }
            
            send(data) {
              // Mock echo response
              setTimeout(() => {
                if (this.onmessage) {
                  this.onmessage({ data: JSON.stringify({ type: 'echo', data }) });
                }
              }, 50);
            }
            
            close() {
              this.readyState = 3; // CLOSED
              if (this.onclose) this.onclose();
            }
          }
          
          window.WebSocket = MockWebSocket;
        });

        await page.goto('/project/test-project');
        
        // Real-time features should work
        await page.locator('[data-testid="text-editor"]').click();
        await page.keyboard.type('Real-time sync test');
        
        // Should show sync status
        await expect(page.locator('[data-testid="sync-status"]')).toBeVisible();
      });

      test(`should handle drag and drop in ${browserName}`, async ({ page }) => {
        await page.goto('/dashboard');
        
        // Click Smart Import to open modal
        await page.locator('[data-testid="smart-import-card"]').click();
        
        // Test drag and drop area
        const dropZone = page.locator('[data-testid="file-drop-zone"]');
        await expect(dropZone).toBeVisible();
        
        // Simulate drag over
        await dropZone.dispatchEvent('dragover', {
          dataTransfer: {
            types: ['Files'],
            files: []
          }
        });
        
        // Drop zone should show active state
        await expect(dropZone).toHaveClass(/drag-over/);
        
        // Simulate drop
        await dropZone.dispatchEvent('drop', {
          dataTransfer: {
            files: [{
              name: 'test.docx',
              type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              size: 1024
            }]
          }
        });
        
        // Should process the dropped file
        await expect(page.locator('[data-testid="file-selected"]')).toBeVisible();
      });

      test(`should handle CSS custom properties in ${browserName}`, async ({ page }) => {
        await page.goto('/project/test-project');
        
        // Check if CSS custom properties are supported
        const editorBg = await page.locator('[data-testid="text-editor"]').evaluate(el => {
          return getComputedStyle(el).getPropertyValue('background-color');
        });
        
        // Should have proper background color (not default)
        expect(editorBg).not.toBe('rgba(0, 0, 0, 0)');
        
        // Test theme switching if available
        const themeToggle = page.locator('[data-testid="theme-toggle"]');
        if (await themeToggle.isVisible()) {
          await themeToggle.click();
          
          // Background should change
          const newBg = await page.locator('[data-testid="text-editor"]').evaluate(el => {
            return getComputedStyle(el).getPropertyValue('background-color');
          });
          
          expect(newBg).not.toBe(editorBg);
        }
      });
    });
  });

  // Test specific browser features
  test.describe('Browser-specific features', () => {
    test('should handle Safari-specific issues', async ({ page, browserName }) => {
      test.skip(browserName !== 'webkit', 'Safari-specific test');
      
      await page.goto('/project/test-project');
      
      // Test Safari's handling of contenteditable
      await page.locator('[data-testid="text-editor"]').click();
      await page.keyboard.type('Safari contenteditable test');
      
      // Safari should handle text input correctly
      const content = await page.locator('[data-testid="text-editor"]').textContent();
      expect(content).toContain('Safari contenteditable test');
      
      // Test Safari's handling of CSS Grid
      const layout = page.locator('[data-testid="editor-layout"]');
      const gridDisplay = await layout.evaluate(el => getComputedStyle(el).display);
      expect(gridDisplay).toBe('grid');
    });

    test('should handle Firefox-specific issues', async ({ page, browserName }) => {
      test.skip(browserName !== 'firefox', 'Firefox-specific test');
      
      await page.goto('/project/test-project');
      
      // Test Firefox's handling of file uploads
      await page.goto('/dashboard');
      await page.locator('[data-testid="smart-import-card"]').click();
      
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles({
        name: 'firefox-test.docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('Firefox file test')
      });
      
      // Firefox should handle file selection correctly
      const fileName = await page.locator('[data-testid="selected-file-name"]').textContent();
      expect(fileName).toContain('firefox-test.docx');
    });

    test('should handle Chrome-specific issues', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Chrome-specific test');
      
      await page.goto('/project/test-project');
      
      // Test Chrome's handling of performance APIs
      const performanceSupported = await page.evaluate(() => {
        return typeof window.performance !== 'undefined' && 
               typeof window.performance.mark === 'function';
      });
      
      expect(performanceSupported).toBe(true);
      
      // Test Chrome's handling of modern JavaScript features
      const modernJSSupported = await page.evaluate(() => {
        try {
          // Test optional chaining
          const obj = { a: { b: 'test' } };
          return obj?.a?.b === 'test';
        } catch {
          return false;
        }
      });
      
      expect(modernJSSupported).toBe(true);
    });
  });

  // Test accessibility across browsers
  test.describe('Cross-browser accessibility', () => {
    test('should maintain accessibility across browsers', async ({ page }) => {
      await page.goto('/project/test-project');
      
      // Test keyboard navigation
      await page.keyboard.press('Tab');
      const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(focusedElement).toBeTruthy();
      
      // Test ARIA labels
      const editorLabel = await page.locator('[data-testid="text-editor"]').getAttribute('aria-label');
      expect(editorLabel).toBeTruthy();
      
      // Test screen reader support
      const landmarks = await page.locator('[role="main"], [role="navigation"], [role="complementary"]').count();
      expect(landmarks).toBeGreaterThan(0);
    });

    test('should handle high contrast mode', async ({ page }) => {
      // Simulate high contrast mode
      await page.addInitScript(() => {
        const style = document.createElement('style');
        style.textContent = `
          @media (prefers-contrast: high) {
            * {
              background-color: white !important;
              color: black !important;
              border-color: black !important;
            }
          }
        `;
        document.head.appendChild(style);
      });

      await page.goto('/project/test-project');
      
      // Elements should still be visible and functional
      await expect(page.locator('[data-testid="text-editor"]')).toBeVisible();
      await expect(page.locator('[data-testid="left-sidebar"]')).toBeVisible();
      
      // Text should be readable
      const textColor = await page.locator('[data-testid="text-editor"]').evaluate(el => {
        return getComputedStyle(el).color;
      });
      
      // Should have sufficient contrast
      expect(textColor).not.toBe('rgba(0, 0, 0, 0)');
    });
  });
});