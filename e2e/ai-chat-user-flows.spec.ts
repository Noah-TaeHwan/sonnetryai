import { test, expect, Page } from '@playwright/test';
import { TestHelpers } from './test-helpers';

test.describe('AI Chat User Flows', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
    await helpers.loginAsTestUser();
    await helpers.createTestProject();
  });

  test.afterEach(async ({ page }) => {
    await helpers.cleanup();
  });

  test.describe('Basic Chat Functionality', () => {
    test('user can send message and receive AI response', async ({ page }) => {
      // Navigate to editor with AI chat
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Open AI chat if not already open
      const chatPanel = page.locator('[data-testid="ai-chat-panel"]');
      if (!(await chatPanel.isVisible())) {
        await page.click('[data-testid="toggle-ai-chat"]');
      }

      // Type a message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('이 캐릭터의 성격을 더 자세히 설명해주세요.');

      // Send message
      await page.click('[data-testid="send-message-button"]');

      // Wait for user message to appear
      await expect(page.locator('[data-testid="user-message"]').last()).toContainText('이 캐릭터의 성격을');

      // Wait for AI response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });
      
      // Verify response contains relevant content
      const aiResponse = page.locator('[data-testid="assistant-message"]').last();
      await expect(aiResponse).toContainText(/캐릭터|성격|특징/);

      // Verify message was saved to database
      const messageCount = await page.locator('[data-testid="chat-message"]').count();
      expect(messageCount).toBeGreaterThanOrEqual(2); // User message + AI response
    });

    test('user can switch between chat modes', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Test switching to brainstorming mode
      await page.click('[data-testid="chat-mode-brainstorming"]');
      await expect(page.locator('[data-testid="brainstorming-prompts"]')).toBeVisible();
      await expect(page.locator('text=아이디어 생성')).toBeVisible();

      // Test switching to research mode
      await page.click('[data-testid="chat-mode-research"]');
      await expect(page.locator('[data-testid="research-prompts"]')).toBeVisible();
      await expect(page.locator('text=설정 확인')).toBeVisible();

      // Switch back to writing support
      await page.click('[data-testid="chat-mode-writing"]');
      await expect(page.locator('[data-testid="writing-prompts"]')).toBeVisible();
    });

    test('user can use quick action prompts', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Click on a quick prompt
      await page.click('[data-testid="quick-prompt-improve-scene"]');

      // Verify prompt was added to input
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await expect(messageInput).toHaveValue(/장면.*개선/);

      // Send the prompt
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Streaming Response Handling', () => {
    test('displays streaming response in real-time', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Send a message that will trigger streaming
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('긴 스토리 아이디어를 제안해주세요.');
      await page.click('[data-testid="send-message-button"]');

      // Wait for streaming to start
      await expect(page.locator('[data-testid="streaming-indicator"]')).toBeVisible();

      // Monitor streaming response
      const responseContainer = page.locator('[data-testid="assistant-message"]').last();
      
      // Wait for first chunk
      await expect(responseContainer).not.toBeEmpty({ timeout: 5000 });
      
      const initialText = await responseContainer.textContent();
      
      // Wait a bit more and check if text has grown
      await page.waitForTimeout(2000);
      const updatedText = await responseContainer.textContent();
      
      expect(updatedText!.length).toBeGreaterThan(initialText!.length);

      // Wait for streaming to complete
      await expect(page.locator('[data-testid="streaming-indicator"]')).not.toBeVisible({ timeout: 15000 });
    });

    test('user can cancel streaming response', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Send a message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('매우 긴 응답이 필요한 복잡한 질문입니다.');
      await page.click('[data-testid="send-message-button"]');

      // Wait for streaming to start
      await expect(page.locator('[data-testid="streaming-indicator"]')).toBeVisible();

      // Click cancel button
      await page.click('[data-testid="cancel-streaming-button"]');

      // Verify streaming stopped
      await expect(page.locator('[data-testid="streaming-indicator"]')).not.toBeVisible();
      await expect(page.locator('text=응답이 중단되었습니다')).toBeVisible();
    });
  });

  test.describe('Smart Actions', () => {
    test('user can insert AI response into editor', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Position cursor in editor
      const editor = page.locator('[data-testid="document-editor"]');
      await editor.click();
      await editor.type('캐릭터가 ');

      // Ask AI for continuation
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('이 문장을 완성해주세요: "캐릭터가 "');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response with actions
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });
      
      // Click insert action
      await page.click('[data-testid="action-insert-text"]');

      // Verify text was inserted into editor
      const editorContent = await editor.textContent();
      expect(editorContent).toContain('캐릭터가');
      expect(editorContent!.length).toBeGreaterThan('캐릭터가 '.length);
    });

    test('user can create character from AI suggestion', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Ask AI to create a character
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('새로운 조연 캐릭터를 만들어주세요.');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Click create character action
      await page.click('[data-testid="action-create-character"]');

      // Verify character was added to project
      await page.click('[data-testid="project-explorer-characters"]');
      await expect(page.locator('[data-testid="character-list"]')).toContainText(/새로운|캐릭터/);
    });

    test('user can replace selected text with AI suggestion', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Add some text to editor and select it
      const editor = page.locator('[data-testid="document-editor"]');
      await editor.click();
      await editor.type('이 문장은 개선이 필요합니다.');
      
      // Select the text
      await page.keyboard.press('Control+a');

      // Ask AI to improve it
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('선택된 텍스트를 더 생동감 있게 개선해주세요.');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Click replace action
      await page.click('[data-testid="action-replace-text"]');

      // Verify text was replaced
      const newContent = await editor.textContent();
      expect(newContent).not.toBe('이 문장은 개선이 필요합니다.');
      expect(newContent!.length).toBeGreaterThan(0);
    });
  });

  test.describe('Context Awareness', () => {
    test('AI uses current document context in responses', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Add specific content to editor
      const editor = page.locator('[data-testid="document-editor"]');
      await editor.click();
      await editor.type('김민수는 어둠 속에서 걸어가고 있었다. 갑자기 뒤에서 발소리가 들렸다.');

      // Ask AI about the scene
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('이 장면의 분위기를 어떻게 더 긴장감 있게 만들 수 있을까요?');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Verify AI referenced the specific content
      const aiResponse = await page.locator('[data-testid="assistant-message"]').last().textContent();
      expect(aiResponse).toMatch(/김민수|어둠|발소리|긴장/);
    });

    test('AI considers project characters in responses', async ({ page }) => {
      // First, add a character to the project
      await helpers.addCharacterToProject('이영희', '주인공의 친구', '밝고 활발한 성격');

      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Ask about character interactions
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('이영희와 주인공의 대화 장면을 써주세요.');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Verify AI used character information
      const aiResponse = await page.locator('[data-testid="assistant-message"]').last().textContent();
      expect(aiResponse).toContain('이영희');
      expect(aiResponse).toMatch(/밝고|활발|친구/);
    });

    test('AI adapts to selected text context', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Add text and select a portion
      const editor = page.locator('[data-testid="document-editor"]');
      await editor.click();
      await editor.type('그는 천천히 문을 열었다. 방 안은 완전히 어두웠다.');
      
      // Select "완전히 어두웠다"
      await page.keyboard.press('Control+Shift+Left');
      await page.keyboard.press('Control+Shift+Left');
      await page.keyboard.press('Control+Shift+Left');

      // The selected text should automatically appear in chat
      await expect(page.locator('[data-testid="selected-text-context"]')).toContainText('완전히 어두웠다');

      // Ask AI about the selected text
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('이 부분을 더 구체적으로 묘사해주세요.');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Verify AI focused on the selected text
      const aiResponse = await page.locator('[data-testid="assistant-message"]').last().textContent();
      expect(aiResponse).toMatch(/어둠|어두|묘사|구체/);
    });
  });

  test.describe('Session Management', () => {
    test('user can create new chat session', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Send initial message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('첫 번째 세션 메시지');
      await page.click('[data-testid="send-message-button"]');

      // Wait for response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Create new session
      await page.click('[data-testid="new-chat-session"]');
      await expect(page.locator('[data-testid="chat-message"]')).toHaveCount(0);

      // Send message in new session
      await messageInput.fill('새 세션 메시지');
      await page.click('[data-testid="send-message-button"]');

      // Verify new session works
      await expect(page.locator('[data-testid="user-message"]').last()).toContainText('새 세션 메시지');
    });

    test('user can switch between chat sessions', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Create first session with message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('첫 번째 세션');
      await page.click('[data-testid="send-message-button"]');
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Create second session
      await page.click('[data-testid="new-chat-session"]');
      await messageInput.fill('두 번째 세션');
      await page.click('[data-testid="send-message-button"]');
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Open session list
      await page.click('[data-testid="chat-sessions-list"]');

      // Switch back to first session
      await page.click('[data-testid="session-0"]');

      // Verify first session content is restored
      await expect(page.locator('[data-testid="user-message"]').first()).toContainText('첫 번째 세션');
    });

    test('user can search chat history', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Create multiple messages with searchable content
      const messages = [
        '캐릭터 개발에 대해 알려주세요',
        '플롯 구조는 어떻게 짜야 하나요',
        '대화 장면 작성 팁을 주세요'
      ];

      for (const message of messages) {
        const messageInput = page.locator('[data-testid="chat-message-input"]');
        await messageInput.fill(message);
        await page.click('[data-testid="send-message-button"]');
        await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });
      }

      // Open search
      await page.click('[data-testid="search-chat-history"]');

      // Search for specific term
      const searchInput = page.locator('[data-testid="chat-search-input"]');
      await searchInput.fill('캐릭터');
      await page.click('[data-testid="search-button"]');

      // Verify search results
      await expect(page.locator('[data-testid="search-results"]')).toContainText('캐릭터 개발');
      await expect(page.locator('[data-testid="search-results"]')).not.toContainText('플롯 구조');
    });
  });

  test.describe('Error Handling', () => {
    test('handles network errors gracefully', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Simulate network failure
      await page.route('**/api/ai/chat', route => route.abort());

      // Try to send message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('네트워크 오류 테스트');
      await page.click('[data-testid="send-message-button"]');

      // Verify error message appears
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('text=네트워크 오류')).toBeVisible();

      // Verify retry button is available
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
    });

    test('handles API rate limiting', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Mock rate limit response
      await page.route('**/api/ai/chat', route => 
        route.fulfill({
          status: 429,
          headers: { 'retry-after': '60' },
          body: JSON.stringify({ error: 'Rate limit exceeded' })
        })
      );

      // Try to send message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('레이트 리미트 테스트');
      await page.click('[data-testid="send-message-button"]');

      // Verify rate limit message
      await expect(page.locator('text=요청 한도를 초과')).toBeVisible();
      await expect(page.locator('text=60초 후')).toBeVisible();
    });

    test('recovers from temporary failures', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      let requestCount = 0;
      
      // Fail first request, succeed second
      await page.route('**/api/ai/chat', route => {
        requestCount++;
        if (requestCount === 1) {
          route.abort();
        } else {
          route.continue();
        }
      });

      // Send message
      const messageInput = page.locator('[data-testid="chat-message-input"]');
      await messageInput.fill('복구 테스트');
      await page.click('[data-testid="send-message-button"]');

      // Wait for error and retry
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
      await page.click('[data-testid="retry-button"]');

      // Verify successful response
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Performance', () => {
    test('handles large conversation history efficiently', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Create a conversation with many messages
      for (let i = 0; i < 20; i++) {
        const messageInput = page.locator('[data-testid="chat-message-input"]');
        await messageInput.fill(`메시지 ${i + 1}`);
        await page.click('[data-testid="send-message-button"]');
        
        // Wait for response (with shorter timeout for performance)
        await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 5000 });
      }

      // Verify all messages are present but UI remains responsive
      const messageCount = await page.locator('[data-testid="chat-message"]').count();
      expect(messageCount).toBeGreaterThanOrEqual(40); // 20 user + 20 AI messages

      // Test scrolling performance
      const chatContainer = page.locator('[data-testid="chat-container"]');
      await chatContainer.scrollIntoView({ block: 'start' });
      await chatContainer.scrollIntoView({ block: 'end' });

      // UI should remain responsive
      await expect(page.locator('[data-testid="chat-message-input"]')).toBeEnabled();
    });

    test('maintains performance with concurrent operations', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Start typing in editor while sending chat message
      const editor = page.locator('[data-testid="document-editor"]');
      const messageInput = page.locator('[data-testid="chat-message-input"]');

      // Send chat message
      await messageInput.fill('동시 작업 테스트');
      const sendPromise = page.click('[data-testid="send-message-button"]');

      // Immediately start typing in editor
      await editor.click();
      await editor.type('동시에 타이핑하는 텍스트입니다.');

      // Wait for chat response
      await sendPromise;
      await expect(page.locator('[data-testid="assistant-message"]').last()).toBeVisible({ timeout: 10000 });

      // Verify both operations completed successfully
      const editorContent = await editor.textContent();
      expect(editorContent).toContain('동시에 타이핑하는 텍스트입니다.');
      
      const chatMessage = await page.locator('[data-testid="user-message"]').last().textContent();
      expect(chatMessage).toContain('동시 작업 테스트');
    });
  });

  test.describe('Accessibility', () => {
    test('supports keyboard navigation', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Focus message input with keyboard
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab'); // Navigate to chat input
      
      // Type message
      await page.keyboard.type('키보드 네비게이션 테스트');
      
      // Send with Ctrl+Enter
      await page.keyboard.press('Control+Enter');

      // Verify message was sent
      await expect(page.locator('[data-testid="user-message"]').last()).toContainText('키보드 네비게이션 테스트');
    });

    test('provides proper ARIA labels and roles', async ({ page }) => {
      await page.goto('/editor/test-project');
      await page.waitForSelector('[data-testid="ai-chat-panel"]');

      // Check ARIA attributes
      await expect(page.locator('[data-testid="chat-container"]')).toHaveAttribute('role', 'log');
      await expect(page.locator('[data-testid="chat-message-input"]')).toHaveAttribute('aria-label');
      await expect(page.locator('[data-testid="send-message-button"]')).toHaveAttribute('aria-label');
    });
  });
});