import { test, expect } from '@playwright/test';

test.describe('AI Chat Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.goto('/');
    
    await page.evaluate(() => {
      localStorage.setItem('auth', JSON.stringify({
        user: { id: 'test-user', email: 'test@example.com' },
        expires: Date.now() + 3600000
      }));

      // Mock project with characters and context
      localStorage.setItem('currentProject', JSON.stringify({
        id: 'test-project',
        title: 'Test Novel',
        genre: 'fantasy',
        characters: [
          {
            id: 'char-1',
            name: 'Aria',
            role: 'protagonist',
            description: 'A brave young mage',
            traits: ['brave', 'curious', 'magical']
          },
          {
            id: 'char-2',
            name: 'Kael',
            role: 'antagonist',
            description: 'A dark sorcerer',
            traits: ['cunning', 'powerful', 'ruthless']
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
            type: 'chapter'
          }
        ]
      }));
    });
  });

  test('should open AI chat panel', async ({ page }) => {
    await page.goto('/project/test-project');
    
    // Wait for editor to load
    await expect(page.locator('[data-testid="project-editor"]')).toBeVisible();
    
    // Click AI chat toggle button
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // AI chat panel should be visible
    await expect(page.locator('[data-testid="ai-chat-panel"]')).toBeVisible();
    
    // Should show mode tabs
    await expect(page.locator('[data-testid="chat-mode-writing"]')).toBeVisible();
    await expect(page.locator('[data-testid="chat-mode-brainstorming"]')).toBeVisible();
    await expect(page.locator('[data-testid="chat-mode-research"]')).toBeVisible();
  });

  test('should send message and receive AI response', async ({ page }) => {
    // Mock AI response
    await page.route('**/api/ai-chat', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          response: 'This is a helpful AI response about your story.',
          actions: [
            {
              type: 'insert_text',
              label: 'Insert into editor',
              text: 'suggested text to insert'
            }
          ]
        })
      });
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // Type message in chat input
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('How can I improve this scene?');
    
    // Send message
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Should show user message
    await expect(page.locator('[data-testid="user-message"]').last()).toContainText('How can I improve this scene?');
    
    // Should show AI response
    await expect(page.locator('[data-testid="ai-message"]').last()).toContainText('This is a helpful AI response');
    
    // Should show action buttons
    await expect(page.locator('[data-testid="chat-action-insert_text"]')).toBeVisible();
  });

  test('should stream AI responses in real-time', async ({ page }) => {
    // Mock streaming response
    await page.route('**/api/ai-chat', route => {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          const chunks = [
            'This is ',
            'a streaming ',
            'AI response ',
            'that appears ',
            'word by word.'
          ];
          
          let i = 0;
          const interval = setInterval(() => {
            if (i < chunks.length) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: chunks[i] })}\n\n`));
              i++;
            } else {
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
              clearInterval(interval);
            }
          }, 100);
        }
      });

      route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        },
        body: stream
      });
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('Tell me about character development');
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Should show streaming indicator
    await expect(page.locator('[data-testid="ai-typing-indicator"]')).toBeVisible();
    
    // Should gradually show the response
    await expect(page.locator('[data-testid="ai-message"]').last()).toContainText('This is');
    await page.waitForTimeout(200);
    await expect(page.locator('[data-testid="ai-message"]').last()).toContainText('This is a streaming');
    
    // Should hide typing indicator when complete
    await expect(page.locator('[data-testid="ai-typing-indicator"]')).not.toBeVisible({ timeout: 2000 });
  });

  test('should switch between different chat modes', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // Default should be writing mode
    await expect(page.locator('[data-testid="chat-mode-writing"]')).toHaveClass(/active/);
    
    // Switch to brainstorming mode
    await page.locator('[data-testid="chat-mode-brainstorming"]').click();
    await expect(page.locator('[data-testid="chat-mode-brainstorming"]')).toHaveClass(/active/);
    
    // Should show brainstorming-specific prompts
    await expect(page.locator('[data-testid="quick-prompt"]')).toContainText('아이디어 생성');
    
    // Switch to research mode
    await page.locator('[data-testid="chat-mode-research"]').click();
    await expect(page.locator('[data-testid="chat-mode-research"]')).toHaveClass(/active/);
    
    // Should show research-specific prompts
    await expect(page.locator('[data-testid="quick-prompt"]')).toContainText('설정 확인');
  });

  test('should use selected text as context', async ({ page }) => {
    await page.goto('/project/test-project');
    
    // Select text in editor
    await page.locator('[data-testid="text-editor"]').click();
    await page.keyboard.press('Control+a'); // Select all text
    
    // Open AI chat
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // Chat input should contain selected text as context
    const chatInput = page.locator('[data-testid="chat-input"]');
    const inputValue = await chatInput.inputValue();
    
    expect(inputValue).toContain('Aria stood before the Crystal Tower');
  });

  test('should execute chat actions', async ({ page }) => {
    // Mock AI response with actions
    await page.route('**/api/ai-chat', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          response: 'Here is an improved version of your scene.',
          actions: [
            {
              type: 'insert_text',
              label: 'Insert into editor',
              text: 'The ancient Crystal Tower loomed before Aria, its crystalline walls pulsing with mysterious energy.',
              insertPosition: 'cursor'
            },
            {
              type: 'create_character',
              label: 'Add new character',
              payload: {
                name: 'Elder Mage',
                role: 'mentor',
                description: 'A wise old wizard who guides Aria'
              }
            }
          ]
        })
      });
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('Improve this opening scene');
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Wait for response
    await expect(page.locator('[data-testid="ai-message"]').last()).toBeVisible();
    
    // Click insert text action
    await page.locator('[data-testid="chat-action-insert_text"]').click();
    
    // Text should be inserted into editor
    const editorContent = await page.locator('[data-testid="text-editor"]').textContent();
    expect(editorContent).toContain('The ancient Crystal Tower loomed before Aria');
    
    // Should mark as AI-generated in authorship ledger
    await expect(page.locator('[data-author="ai_generated"]')).toBeVisible();
  });

  test('should maintain conversation history', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // Send first message
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('What do you think about Aria?');
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Wait for response
    await expect(page.locator('[data-testid="ai-message"]').first()).toBeVisible();
    
    // Send follow-up message
    await chatInput.fill('How can I develop her character further?');
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Should maintain both messages in history
    await expect(page.locator('[data-testid="user-message"]')).toHaveCount(2);
    await expect(page.locator('[data-testid="ai-message"]')).toHaveCount(2);
    
    // Messages should be in correct order
    await expect(page.locator('[data-testid="user-message"]').first()).toContainText('What do you think about Aria?');
    await expect(page.locator('[data-testid="user-message"]').last()).toContainText('How can I develop her character further?');
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Mock API error
    await page.route('**/api/ai-chat', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'AI service temporarily unavailable' })
      });
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('This should fail');
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Should show error message
    await expect(page.locator('[data-testid="chat-error"]')).toContainText('일시적으로 사용할 수 없습니다');
    
    // Should show retry button
    await expect(page.locator('[data-testid="retry-message-button"]')).toBeVisible();
  });

  test('should provide project-aware responses', async ({ page }) => {
    // Mock AI response that uses project context
    await page.route('**/api/ai-chat', route => {
      const request = route.request();
      const postData = JSON.parse(request.postData());
      
      // Verify project context is included
      expect(postData.context.characters).toBeDefined();
      expect(postData.context.characters[0].name).toBe('Aria');
      
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          response: `Based on your character Aria, who is a brave young mage, I suggest developing her magical abilities further. The Crystal Tower setting provides great opportunities for magical scenes.`
        })
      });
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('How should I develop my main character?');
    await page.locator('[data-testid="send-message-button"]').click();
    
    // Should receive context-aware response
    await expect(page.locator('[data-testid="ai-message"]').last()).toContainText('Based on your character Aria');
    await expect(page.locator('[data-testid="ai-message"]').last()).toContainText('Crystal Tower');
  });

  test('should support keyboard shortcuts', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('Test message');
    
    // Send with Ctrl+Enter
    await page.keyboard.press('Control+Enter');
    
    // Should send the message
    await expect(page.locator('[data-testid="user-message"]').last()).toContainText('Test message');
    
    // Focus should return to input
    await expect(chatInput).toBeFocused();
  });

  test('should clear conversation history', async ({ page }) => {
    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // Send a message to create history
    const chatInput = page.locator('[data-testid="chat-input"]');
    await chatInput.fill('Test message');
    await page.locator('[data-testid="send-message-button"]').click();
    
    await expect(page.locator('[data-testid="user-message"]')).toHaveCount(1);
    
    // Click clear history button
    await page.locator('[data-testid="clear-history-button"]').click();
    
    // Confirm in dialog
    await page.locator('[data-testid="confirm-clear-button"]').click();
    
    // History should be cleared
    await expect(page.locator('[data-testid="user-message"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="ai-message"]')).toHaveCount(0);
  });

  test('should work in different languages', async ({ page }) => {
    // Set language to Korean
    await page.evaluate(() => {
      localStorage.setItem('language', 'ko');
    });

    await page.goto('/project/test-project');
    await page.locator('[data-testid="ai-chat-toggle"]').click();
    
    // UI should be in Korean
    await expect(page.locator('[data-testid="chat-mode-writing"]')).toContainText('글쓰기 지원');
    await expect(page.locator('[data-testid="chat-input"]')).toHaveAttribute('placeholder', /메시지를 입력/);
    
    // Quick prompts should be in Korean
    await expect(page.locator('[data-testid="quick-prompt"]').first()).toContainText('장면을 더 긴장감 있게');
  });
});