import { Page, expect } from '@playwright/test';

/**
 * Common test helpers for E2E tests
 */

export class TestHelpers {
  constructor(private page: Page) {}

  /**
   * Set up authenticated user session
   */
  async setupAuth(userOverrides: Partial<any> = {}) {
    const defaultUser = {
      id: 'test-user',
      email: 'test@example.com',
      name: 'Test User',
      ...userOverrides
    };

    await this.page.evaluate((user) => {
      localStorage.setItem('auth', JSON.stringify({
        user,
        expires: Date.now() + 3600000
      }));
    }, defaultUser);
  }

  /**
   * Set up mock project data
   */
  async setupMockProject(projectOverrides: Partial<any> = {}) {
    const defaultProject = {
      id: 'test-project',
      title: 'Test Novel',
      genre: 'fantasy',
      type: 'novel',
      wordCount: 15000,
      targetWordCount: 80000,
      characters: [
        {
          id: 'char-1',
          name: 'Aria',
          role: 'protagonist',
          description: 'A brave young mage',
          traits: ['brave', 'curious', 'magical'],
          relationships: {}
        },
        {
          id: 'char-2',
          name: 'Kael',
          role: 'antagonist',
          description: 'A dark sorcerer',
          traits: ['cunning', 'powerful', 'ruthless'],
          relationships: {}
        }
      ],
      locations: [
        {
          id: 'loc-1',
          name: 'Crystal Tower',
          description: 'An ancient magical tower'
        }
      ],
      documents: [
        {
          id: 'doc-1',
          title: 'Chapter 1: The Beginning',
          content: 'Aria stood before the Crystal Tower, her heart racing with anticipation.',
          type: 'chapter',
          wordCount: 500,
          parentId: null,
          order: 0
        }
      ],
      ...projectOverrides
    };

    await this.page.evaluate((project) => {
      localStorage.setItem('currentProject', JSON.stringify(project));
    }, defaultProject);
  }

  /**
   * Mock API responses
   */
  async mockAPIResponses() {
    // Mock Ghost Text API
    await this.page.route('**/api/ghost-text', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          suggestion: ' and felt the magical energy flowing through the ancient stones.',
          confidence: 0.85,
          metadata: {
            sceneType: 'description',
            processingTime: 250
          }
        })
      });
    });

    // Mock AI Chat API
    await this.page.route('**/api/ai-chat', route => {
      const request = route.request();
      const postData = JSON.parse(request.postData() || '{}');
      
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          response: `This is a helpful AI response about: ${postData.message}`,
          actions: [
            {
              type: 'insert_text',
              label: 'Insert into editor',
              text: 'AI-generated text to insert',
              insertPosition: 'cursor'
            }
          ],
          metadata: {
            tokensUsed: 150,
            processingTime: 800
          }
        })
      });
    });

    // Mock Smart Import API
    await this.page.route('**/api/smart-import/analyze', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          jobId: 'test-job-123',
          status: 'processing'
        })
      });
    });

    await this.page.route('**/api/smart-import/status/*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'completed',
          progress: 100,
          result: {
            chapters: [
              {
                title: 'Chapter 1',
                startPosition: 0,
                endPosition: 1000,
                wordCount: 500,
                summary: 'The story begins...'
              }
            ],
            characters: [
              {
                name: 'Protagonist',
                role: 'main',
                description: 'The main character',
                firstAppearance: 0
              }
            ],
            locations: [
              {
                name: 'Starting Location',
                description: 'Where the story begins'
              }
            ]
          }
        })
      });
    });

    // Mock document save API
    await this.page.route('**/api/documents/*/save', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          savedAt: new Date().toISOString()
        })
      });
    });
  }

  /**
   * Wait for editor to be ready
   */
  async waitForEditorReady() {
    await expect(this.page.locator('[data-testid="text-editor"]')).toBeVisible();
    await expect(this.page.locator('[data-testid="project-explorer"]')).toBeVisible();
    
    // Wait for any loading states to complete
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Type text with realistic timing
   */
  async typeRealistic(text: string, wpm: number = 60) {
    const delayMs = (60 / wpm) * 1000 / 5; // Average 5 characters per word
    
    for (const char of text) {
      await this.page.keyboard.type(char);
      await this.page.waitForTimeout(delayMs + Math.random() * delayMs * 0.5);
    }
  }

  /**
   * Wait for ghost text to appear
   */
  async waitForGhostText(timeout: number = 1000) {
    await expect(
      this.page.locator('[data-testid="ghost-text"], [data-testid="ghost-text-loading"]')
    ).toBeVisible({ timeout });
  }

  /**
   * Accept ghost text suggestion
   */
  async acceptGhostText() {
    await this.waitForGhostText();
    await this.page.keyboard.press('Tab');
    await expect(this.page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
  }

  /**
   * Dismiss ghost text suggestion
   */
  async dismissGhostText() {
    await this.waitForGhostText();
    await this.page.keyboard.press('Escape');
    await expect(this.page.locator('[data-testid="ghost-text"]')).not.toBeVisible();
  }

  /**
   * Open AI chat panel
   */
  async openAIChat() {
    await this.page.locator('[data-testid="ai-chat-toggle"]').click();
    await expect(this.page.locator('[data-testid="ai-chat-panel"]')).toBeVisible();
  }

  /**
   * Send AI chat message
   */
  async sendChatMessage(message: string) {
    const chatInput = this.page.locator('[data-testid="chat-input"]');
    await chatInput.fill(message);
    await this.page.locator('[data-testid="send-message-button"]').click();
    
    // Wait for response
    await expect(this.page.locator('[data-testid="ai-message"]').last()).toBeVisible();
  }

  /**
   * Enter focus mode
   */
  async enterFocusMode() {
    await this.page.locator('[data-testid="focus-mode-button"]').click();
    await expect(this.page.locator('[data-testid="left-sidebar"]')).not.toBeVisible();
    await expect(this.page.locator('[data-testid="focus-timer"]')).toBeVisible();
  }

  /**
   * Exit focus mode
   */
  async exitFocusMode() {
    await this.page.keyboard.press('Escape');
    await expect(this.page.locator('[data-testid="left-sidebar"]')).toBeVisible();
    await expect(this.page.locator('[data-testid="focus-timer"]')).not.toBeVisible();
  }

  /**
   * Switch language
   */
  async switchLanguage(language: 'en' | 'ko') {
    await this.page.keyboard.press('Control+Shift+KeyL');
    
    // Verify language switch
    const expectedIndicator = language === 'ko' ? 'KO' : 'EN';
    await expect(this.page.locator('[data-testid="language-indicator"]')).toContainText(expectedIndicator);
  }

  /**
   * Upload file via Smart Import
   */
  async uploadFileSmartImport(fileName: string, content: string = 'Mock document content') {
    await this.page.goto('/dashboard');
    await this.page.locator('[data-testid="smart-import-card"]').click();
    
    const fileInput = this.page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: fileName,
      mimeType: fileName.endsWith('.docx') 
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'text/plain',
      buffer: Buffer.from(content)
    });
    
    await this.page.locator('[data-testid="upload-button"]').click();
  }

  /**
   * Wait for auto-save to complete
   */
  async waitForAutoSave() {
    // Wait for save indicator to show "saving"
    await expect(this.page.locator('[data-testid="save-status"]')).toContainText('저장 중');
    
    // Wait for save to complete
    await expect(this.page.locator('[data-testid="save-status"]')).toContainText('저장됨', { timeout: 5000 });
  }

  /**
   * Check authorship tracking
   */
  async verifyAuthorshipTracking(authorType: 'human' | 'ai_assisted' | 'ai_generated') {
    await expect(this.page.locator(`[data-author="${authorType}"]`)).toBeVisible();
  }

  /**
   * Take screenshot with timestamp
   */
  async takeTimestampedScreenshot(name: string) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await this.page.screenshot({ 
      path: `test-results/screenshots/${name}-${timestamp}.png`,
      fullPage: true 
    });
  }

  /**
   * Check for console errors
   */
  async checkConsoleErrors() {
    const errors: string[] = [];
    
    this.page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    this.page.on('pageerror', error => {
      errors.push(error.message);
    });

    return errors;
  }

  /**
   * Simulate network conditions
   */
  async simulateSlowNetwork() {
    await this.page.route('**/*', route => {
      setTimeout(() => {
        route.continue();
      }, 1000); // 1 second delay
    });
  }

  /**
   * Simulate offline mode
   */
  async simulateOffline() {
    await this.page.context().setOffline(true);
  }

  /**
   * Restore online mode
   */
  async restoreOnline() {
    await this.page.context().setOffline(false);
  }

  /**
   * Check accessibility violations
   */
  async checkAccessibility() {
    // Basic accessibility checks
    const missingAltImages = await this.page.locator('img:not([alt])').count();
    const missingLabels = await this.page.locator('input:not([aria-label]):not([aria-labelledby])').count();
    const missingHeadings = await this.page.locator('h1, h2, h3, h4, h5, h6').count();
    
    return {
      missingAltImages,
      missingLabels,
      hasHeadings: missingHeadings > 0
    };
  }

  /**
   * Test keyboard navigation
   */
  async testKeyboardNavigation() {
    // Start from the beginning
    await this.page.keyboard.press('Tab');
    
    const focusableElements = [];
    let attempts = 0;
    const maxAttempts = 20;
    
    while (attempts < maxAttempts) {
      const activeElement = await this.page.evaluate(() => {
        const el = document.activeElement;
        return el ? {
          tagName: el.tagName,
          id: el.id,
          className: el.className,
          testId: el.getAttribute('data-testid')
        } : null;
      });
      
      if (activeElement) {
        focusableElements.push(activeElement);
      }
      
      await this.page.keyboard.press('Tab');
      attempts++;
    }
    
    return focusableElements;
  }

  /**
   * Measure performance metrics
   */
  async measurePerformance() {
    const metrics = await this.page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
        largestContentfulPaint: performance.getEntriesByName('largest-contentful-paint')[0]?.startTime || 0
      };
    });
    
    return metrics;
  }
}

/**
 * Create test helpers instance
 */
export function createTestHelpers(page: Page) {
  return new TestHelpers(page);
}

/**
 * Common test data generators
 */
export const TestData = {
  generateMockDocument: (overrides: Partial<any> = {}) => ({
    id: `doc-${Date.now()}`,
    title: 'Test Document',
    content: 'This is test document content.',
    type: 'chapter',
    wordCount: 100,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides
  }),

  generateMockCharacter: (overrides: Partial<any> = {}) => ({
    id: `char-${Date.now()}`,
    name: 'Test Character',
    role: 'supporting',
    description: 'A test character for E2E testing.',
    traits: ['test-trait'],
    relationships: {},
    ...overrides
  }),

  generateMockProject: (overrides: Partial<any> = {}) => ({
    id: `project-${Date.now()}`,
    title: 'Test Project',
    genre: 'fantasy',
    type: 'novel',
    wordCount: 0,
    targetWordCount: 50000,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    documents: [],
    characters: [],
    locations: [],
    ...overrides
  })
};

/**
 * Test assertions helpers
 */
export const TestAssertions = {
  async expectEditorContent(page: Page, expectedContent: string) {
    const content = await page.locator('[data-testid="text-editor"]').textContent();
    expect(content).toContain(expectedContent);
  },

  async expectSaveStatus(page: Page, status: 'saving' | 'saved' | 'error') {
    const statusMap = {
      saving: '저장 중',
      saved: '저장됨',
      error: '저장 실패'
    };
    
    await expect(page.locator('[data-testid="save-status"]')).toContainText(statusMap[status]);
  },

  async expectAuthorship(page: Page, type: 'human' | 'ai_assisted' | 'ai_generated') {
    await expect(page.locator(`[data-author="${type}"]`)).toBeVisible();
  },

  async expectNoConsoleErrors(page: Page) {
    const errors: string[] = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Allow some time for errors to surface
    await page.waitForTimeout(1000);
    
    expect(errors).toHaveLength(0);
  }
};