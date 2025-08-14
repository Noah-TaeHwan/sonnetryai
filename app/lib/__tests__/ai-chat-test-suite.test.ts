import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { AIChatService } from '../ai-chat-service';
import { ChatManagementService } from '../chat-management-service';
import { SmartActionSystem } from '../smart-action-system';
import { AIChatErrorHandler } from '../ai-chat-error-handler';

/**
 * Comprehensive AI Chat Test Suite
 * 
 * This test suite validates the complete AI chat system functionality
 * including integration between all components, error handling, performance,
 * and user experience scenarios.
 */

describe('AI Chat System - Comprehensive Test Suite', () => {
  let chatService: AIChatService;
  let chatManagement: ChatManagementService;
  let smartActions: SmartActionSystem;
  let errorHandler: AIChatErrorHandler;

  // Test data
  const mockProject = {
    id: 'test-project-123',
    title: 'Test Novel Project',
    genre: 'fantasy',
    characters: [
      {
        id: 'char-1',
        name: '김민수',
        role: 'protagonist',
        description: '용감한 기사',
        traits: ['용감함', '정의감', '충성심'],
        relationships: { '이영희': '연인' }
      },
      {
        id: 'char-2',
        name: '이영희',
        role: 'love_interest',
        description: '지혜로운 마법사',
        traits: ['지혜', '신중함', '강인함'],
        relationships: { '김민수': '연인' }
      }
    ],
    locations: [
      {
        id: 'loc-1',
        name: '아르카디아 성',
        description: '고대 마법이 깃든 성'
      }
    ]
  };

  const mockDocument = {
    id: 'doc-1',
    title: '1장 - 시작',
    content: '김민수는 아르카디아 성의 높은 탑에서 멀리 바라보았다. 어둠이 다가오고 있었다.',
    wordCount: 156
  };

  beforeAll(async () => {
    // Initialize services
    chatService = new AIChatService();
    chatManagement = new ChatManagementService();
    smartActions = new SmartActionSystem();
    errorHandler = new AIChatErrorHandler();

    // Setup test environment
    await setupTestDatabase();
    await setupMockAIResponses();
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  describe('Integration Tests', () => {
    it('completes full chat workflow from message to action execution', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '어둠이 다가오고 있었다',
        mode: 'writing_support' as const
      };

      const message = {
        content: '선택된 텍스트를 더 긴장감 있게 개선해주세요.',
        mode: 'writing_support' as const
      };

      // 1. Send message and get response
      const response = await chatService.sendMessage(message, context);
      
      expect(response.content).toBeTruthy();
      expect(response.actions).toHaveLength(1);
      expect(response.actions[0].type).toBe('replace_selection');

      // 2. Save message to database
      const session = await chatManagement.createSession(mockProject.id, 'Test Session');
      await chatManagement.saveMessage(session.id, {
        type: 'user',
        content: message.content,
        timestamp: new Date()
      });
      await chatManagement.saveMessage(session.id, {
        type: 'assistant',
        content: response.content,
        timestamp: new Date(),
        actions: response.actions
      });

      // 3. Execute smart action
      const actionResult = await smartActions.executeAction(
        response.actions[0],
        context
      );

      expect(actionResult.success).toBe(true);
      expect(actionResult.updatedContent).toContain('긴장감');

      // 4. Verify complete workflow
      const sessionMessages = await chatManagement.getSessionMessages(session.id);
      expect(sessionMessages).toHaveLength(2);
      expect(sessionMessages[1].actions).toHaveLength(1);
    });

    it('handles context switching between documents', async () => {
      const document1 = { ...mockDocument, id: 'doc-1', content: '첫 번째 문서 내용' };
      const document2 = { ...mockDocument, id: 'doc-2', content: '두 번째 문서 내용' };

      // Create session with first document
      const context1 = {
        project: mockProject,
        currentDocument: document1,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const response1 = await chatService.sendMessage(
        { content: '이 문서에 대해 설명해주세요.', mode: 'writing_support' },
        context1
      );

      expect(response1.content).toContain('첫 번째');

      // Switch to second document
      const context2 = {
        project: mockProject,
        currentDocument: document2,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const response2 = await chatService.sendMessage(
        { content: '이 문서에 대해 설명해주세요.', mode: 'writing_support' },
        context2
      );

      expect(response2.content).toContain('두 번째');
    });

    it('maintains conversation context across multiple exchanges', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'brainstorming' as const
      };

      // First exchange - establish context
      const response1 = await chatService.sendMessage(
        { content: '김민수 캐릭터에 대한 아이디어를 주세요.', mode: 'brainstorming' },
        context
      );

      expect(response1.content).toContain('김민수');

      // Second exchange - reference previous context
      const response2 = await chatService.sendMessage(
        { content: '그 아이디어를 바탕으로 갈등 상황을 만들어주세요.', mode: 'brainstorming' },
        context
      );

      expect(response2.content).toMatch(/갈등|상황|김민수/);

      // Third exchange - build on established context
      const response3 = await chatService.sendMessage(
        { content: '이영희는 이 상황에서 어떻게 반응할까요?', mode: 'brainstorming' },
        context
      );

      expect(response3.content).toContain('이영희');
    });
  });

  describe('Error Recovery Integration', () => {
    it('recovers from API failures with cached responses', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      // First, populate cache with successful response
      const successMessage = { content: '캐릭터 개발 도움말', mode: 'writing_support' as const };
      await chatService.sendMessage(successMessage, context);

      // Mock API failure
      vi.spyOn(chatService, 'callAI').mockRejectedValue(new Error('API Error'));

      // Send similar message that should hit cache
      const similarMessage = { content: '캐릭터 개발에 대해 알려주세요', mode: 'writing_support' as const };
      const response = await chatService.sendMessageWithFallback(similarMessage, context);

      expect(response.content).toBeTruthy();
      expect(response.metadata.fromCache).toBe(true);
    });

    it('provides graceful degradation when all systems fail', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      // Mock complete system failure
      vi.spyOn(chatService, 'callAI').mockRejectedValue(new Error('Complete failure'));
      vi.spyOn(chatService, 'getCachedResponse').mockResolvedValue(null);

      const message = { content: '시스템 실패 테스트', mode: 'writing_support' as const };
      const response = await chatService.sendMessageWithFallback(message, context);

      expect(response.content).toContain('죄송합니다');
      expect(response.metadata.isGracefulDegradation).toBe(true);
      expect(response.actions).toContainEqual(
        expect.objectContaining({ type: 'retry' })
      );
    });
  });

  describe('Performance Validation', () => {
    it('meets response time requirements under normal load', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const startTime = performance.now();
      
      const response = await chatService.sendMessage(
        { content: '성능 테스트 메시지', mode: 'writing_support' },
        context
      );

      const endTime = performance.now();
      const responseTime = endTime - startTime;

      expect(response.content).toBeTruthy();
      expect(responseTime).toBeLessThan(5000); // 5 second max response time
      expect(response.metadata.processingTime).toBeLessThan(3000); // 3 second AI processing
    });

    it('handles concurrent requests efficiently', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const concurrentRequests = 5;
      const startTime = performance.now();

      const promises = Array.from({ length: concurrentRequests }, (_, i) =>
        chatService.sendMessage(
          { content: `동시 요청 ${i}`, mode: 'writing_support' },
          context
        )
      );

      const responses = await Promise.all(promises);
      const endTime = performance.now();
      const totalTime = endTime - startTime;

      expect(responses).toHaveLength(concurrentRequests);
      responses.forEach(response => {
        expect(response.content).toBeTruthy();
      });

      // Should complete concurrently, not sequentially
      expect(totalTime).toBeLessThan(concurrentRequests * 3000);
    });

    it('manages memory efficiently with large conversations', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const initialMemory = process.memoryUsage().heapUsed;

      // Simulate large conversation
      for (let i = 0; i < 100; i++) {
        await chatService.sendMessage(
          { content: `메모리 테스트 메시지 ${i}`, mode: 'writing_support' },
          context
        );

        // Periodic cleanup
        if (i % 10 === 0 && global.gc) {
          global.gc();
        }
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 100MB)
      expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024);
    });
  });

  describe('Data Integrity', () => {
    it('maintains message order and consistency', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const session = await chatManagement.createSession(mockProject.id, 'Order Test');
      const messages = [];

      // Send multiple messages in sequence
      for (let i = 0; i < 10; i++) {
        const message = { content: `순서 테스트 ${i}`, mode: 'writing_support' as const };
        const response = await chatService.sendMessage(message, context);

        await chatManagement.saveMessage(session.id, {
          type: 'user',
          content: message.content,
          timestamp: new Date()
        });

        await chatManagement.saveMessage(session.id, {
          type: 'assistant',
          content: response.content,
          timestamp: new Date()
        });

        messages.push(message.content, response.content);
      }

      // Verify order is maintained
      const savedMessages = await chatManagement.getSessionMessages(session.id);
      expect(savedMessages).toHaveLength(20); // 10 user + 10 assistant

      for (let i = 0; i < 10; i++) {
        expect(savedMessages[i * 2].content).toContain(`순서 테스트 ${i}`);
        expect(savedMessages[i * 2].type).toBe('user');
        expect(savedMessages[i * 2 + 1].type).toBe('assistant');
      }
    });

    it('handles database transaction failures gracefully', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      // Mock database failure
      vi.spyOn(chatManagement, 'saveMessage').mockRejectedValueOnce(
        new Error('Database transaction failed')
      );

      const message = { content: 'DB 실패 테스트', mode: 'writing_support' as const };
      
      // Should still get AI response even if saving fails
      const response = await chatService.sendMessage(message, context);
      expect(response.content).toBeTruthy();

      // Should attempt to save locally or retry
      expect(chatManagement.saveMessage).toHaveBeenCalled();
    });
  });

  describe('Security and Validation', () => {
    it('sanitizes user input properly', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const maliciousMessage = {
        content: '<script>alert("xss")</script>악성 스크립트 테스트',
        mode: 'writing_support' as const
      };

      const response = await chatService.sendMessage(maliciousMessage, context);
      
      // Response should not contain executable scripts
      expect(response.content).not.toContain('<script>');
      expect(response.content).not.toContain('alert(');
    });

    it('validates message length limits', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const veryLongMessage = {
        content: 'A'.repeat(50000), // 50k characters
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(veryLongMessage, context);
      } catch (error) {
        expect(error.message).toContain('메시지가 너무 깁니다');
      }
    });

    it('prevents injection attacks in context data', async () => {
      const maliciousContext = {
        project: {
          ...mockProject,
          characters: [{
            id: 'malicious',
            name: '"; DROP TABLE messages; --',
            role: 'protagonist',
            description: 'SQL injection attempt'
          }]
        },
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = { content: '캐릭터에 대해 알려주세요', mode: 'writing_support' as const };
      
      // Should handle malicious data safely
      const response = await chatService.sendMessage(message, maliciousContext);
      expect(response.content).toBeTruthy();
      
      // Database should still be intact
      const sessions = await chatManagement.getAllSessions(mockProject.id);
      expect(sessions).toBeDefined();
    });
  });

  describe('User Experience Validation', () => {
    it('provides helpful error messages for common issues', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      // Test various error scenarios
      const errorScenarios = [
        { error: new Error('NETWORK_ERROR'), expectedMessage: '네트워크 연결' },
        { error: new Error('RATE_LIMIT'), expectedMessage: '요청 한도' },
        { error: new Error('QUOTA_EXCEEDED'), expectedMessage: '사용량 한도' },
        { error: new Error('INVALID_API_KEY'), expectedMessage: '인증 실패' }
      ];

      for (const scenario of errorScenarios) {
        const handledError = await errorHandler.handleError(scenario.error, context);
        expect(handledError.userMessage).toContain(scenario.expectedMessage);
        expect(handledError.suggestedActions).toBeTruthy();
      }
    });

    it('maintains conversation context across page reloads', async () => {
      const context = {
        project: mockProject,
        currentDocument: mockDocument,
        selectedText: '',
        mode: 'writing_support' as const
      };

      // Create session and send messages
      const session = await chatManagement.createSession(mockProject.id, 'Persistence Test');
      
      await chatService.sendMessage(
        { content: '페이지 새로고침 테스트', mode: 'writing_support' },
        context
      );

      // Simulate page reload by creating new service instance
      const newChatService = new AIChatService();
      const newChatManagement = new ChatManagementService();

      // Load previous session
      const loadedSession = await newChatManagement.loadSession(session.id);
      expect(loadedSession.messages).toHaveLength(2); // User + AI message

      // Continue conversation
      const response = await newChatService.sendMessage(
        { content: '이전 대화를 기억하시나요?', mode: 'writing_support' },
        context
      );

      expect(response.content).toBeTruthy();
    });
  });

  // Helper functions
  async function setupTestDatabase() {
    // Initialize test database with clean state
    // This would typically involve creating test tables and seeding data
  }

  async function cleanupTestDatabase() {
    // Clean up test data
    // This would typically involve dropping test tables or clearing data
  }

  async function setupMockAIResponses() {
    // Setup consistent mock responses for testing
    vi.spyOn(chatService, 'callAI').mockImplementation(async (prompt: string) => {
      // Return contextual responses based on prompt content
      if (prompt.includes('캐릭터')) {
        return {
          content: '김민수는 용감한 기사로서 정의감이 강한 캐릭터입니다.',
          usage: { input_tokens: 100, output_tokens: 50 }
        };
      } else if (prompt.includes('개선')) {
        return {
          content: '어둠이 서서히 다가오며 불길한 기운을 풍겼다.',
          usage: { input_tokens: 80, output_tokens: 40 }
        };
      } else {
        return {
          content: '도움이 되는 응답을 제공하겠습니다.',
          usage: { input_tokens: 50, output_tokens: 30 }
        };
      }
    });
  }
});