import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIChatService } from '../ai-chat-service';
import { AIChatErrorHandler } from '../ai-chat-error-handler';
import { ClaudeAPIClient } from '../claude-api';
import { NetworkErrorHandler } from '../network-error-handler';

// Mock dependencies
vi.mock('../claude-api');
vi.mock('../network-error-handler');
vi.mock('../supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user' } } })
    },
    from: vi.fn().mockReturnValue({
      insert: vi.fn().mockResolvedValue({ data: null, error: null }),
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: null })
        })
      })
    })
  }
}));

const mockClaudeAPI = vi.mocked(ClaudeAPIClient);
const mockNetworkErrorHandler = vi.mocked(NetworkErrorHandler);

describe('AI Chat Error Scenarios', () => {
  let chatService: AIChatService;
  let errorHandler: AIChatErrorHandler;
  let mockClaudeClient: any;
  let mockNetworkHandler: any;

  beforeEach(() => {
    mockClaudeClient = {
      sendMessage: vi.fn(),
      streamMessage: vi.fn(),
      cancelStream: vi.fn(),
      estimateTokens: vi.fn().mockReturnValue(100)
    };

    mockNetworkHandler = {
      handleError: vi.fn(),
      isNetworkError: vi.fn(),
      shouldRetry: vi.fn(),
      getRetryDelay: vi.fn()
    };

    mockClaudeAPI.mockImplementation(() => mockClaudeClient);
    mockNetworkErrorHandler.mockImplementation(() => mockNetworkHandler);

    chatService = new AIChatService();
    errorHandler = new AIChatErrorHandler();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Network Errors', () => {
    it('handles connection timeout', async () => {
      const timeoutError = new Error('Request timeout');
      timeoutError.name = 'TimeoutError';
      
      mockClaudeClient.sendMessage.mockRejectedValue(timeoutError);
      mockNetworkHandler.isNetworkError.mockReturnValue(true);
      mockNetworkHandler.shouldRetry.mockReturnValue(true);
      mockNetworkHandler.getRetryDelay.mockReturnValue(1000);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test timeout',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('network_error');
        expect(handledError.canRetry).toBe(true);
        expect(handledError.userMessage).toContain('연결 시간이 초과');
        expect(handledError.suggestedActions).toContain('retry');
      }
    });

    it('handles connection refused', async () => {
      const connectionError = new Error('Connection refused');
      connectionError.name = 'ConnectionError';
      
      mockClaudeClient.sendMessage.mockRejectedValue(connectionError);
      mockNetworkHandler.isNetworkError.mockReturnValue(true);
      mockNetworkHandler.shouldRetry.mockReturnValue(false);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test connection refused',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('network_error');
        expect(handledError.canRetry).toBe(false);
        expect(handledError.userMessage).toContain('서버에 연결할 수 없습니다');
        expect(handledError.suggestedActions).toContain('check_connection');
      }
    });

    it('handles offline state', async () => {
      // Mock offline state
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test offline',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('offline_error');
        expect(handledError.userMessage).toContain('오프라인 상태');
        expect(handledError.suggestedActions).toContain('save_locally');
      }

      // Restore online state
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });
    });
  });

  describe('API Errors', () => {
    it('handles rate limiting (429)', async () => {
      const rateLimitError = new Error('Rate limit exceeded');
      rateLimitError.name = 'RateLimitError';
      (rateLimitError as any).status = 429;
      (rateLimitError as any).headers = {
        'retry-after': '60'
      };

      mockClaudeClient.sendMessage.mockRejectedValue(rateLimitError);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test rate limit',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('rate_limit_error');
        expect(handledError.canRetry).toBe(true);
        expect(handledError.retryAfter).toBe(60000);
        expect(handledError.userMessage).toContain('요청 한도를 초과');
        expect(handledError.suggestedActions).toContain('wait_and_retry');
      }
    });

    it('handles authentication errors (401)', async () => {
      const authError = new Error('Invalid API key');
      authError.name = 'AuthenticationError';
      (authError as any).status = 401;

      mockClaudeClient.sendMessage.mockRejectedValue(authError);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test auth error',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('authentication_error');
        expect(handledError.canRetry).toBe(false);
        expect(handledError.userMessage).toContain('인증에 실패');
        expect(handledError.suggestedActions).toContain('contact_support');
      }
    });

    it('handles quota exceeded (402)', async () => {
      const quotaError = new Error('Quota exceeded');
      quotaError.name = 'QuotaExceededError';
      (quotaError as any).status = 402;

      mockClaudeClient.sendMessage.mockRejectedValue(quotaError);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test quota error',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('quota_exceeded_error');
        expect(handledError.canRetry).toBe(false);
        expect(handledError.userMessage).toContain('사용량 한도를 초과');
        expect(handledError.suggestedActions).toContain('upgrade_plan');
      }
    });

    it('handles server errors (500)', async () => {
      const serverError = new Error('Internal server error');
      serverError.name = 'ServerError';
      (serverError as any).status = 500;

      mockClaudeClient.sendMessage.mockRejectedValue(serverError);
      mockNetworkHandler.shouldRetry.mockReturnValue(true);
      mockNetworkHandler.getRetryDelay.mockReturnValue(2000);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test server error',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('server_error');
        expect(handledError.canRetry).toBe(true);
        expect(handledError.userMessage).toContain('서버에 일시적인 문제');
        expect(handledError.suggestedActions).toContain('retry');
      }
    });
  });

  describe('Content Errors', () => {
    it('handles content policy violations', async () => {
      const contentError = new Error('Content policy violation');
      contentError.name = 'ContentPolicyError';
      (contentError as any).status = 400;
      (contentError as any).details = {
        type: 'content_policy_violation',
        reason: 'inappropriate_content'
      };

      mockClaudeClient.sendMessage.mockRejectedValue(contentError);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test content policy',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('content_policy_error');
        expect(handledError.canRetry).toBe(false);
        expect(handledError.userMessage).toContain('콘텐츠 정책 위반');
        expect(handledError.suggestedActions).toContain('modify_content');
      }
    });

    it('handles token limit exceeded', async () => {
      const tokenError = new Error('Token limit exceeded');
      tokenError.name = 'TokenLimitError';
      (tokenError as any).status = 400;
      (tokenError as any).details = {
        type: 'token_limit_exceeded',
        limit: 200000,
        used: 250000
      };

      mockClaudeClient.sendMessage.mockRejectedValue(tokenError);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Very long message that exceeds token limit...',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('token_limit_error');
        expect(handledError.canRetry).toBe(true);
        expect(handledError.userMessage).toContain('메시지가 너무 깁니다');
        expect(handledError.suggestedActions).toContain('shorten_message');
      }
    });
  });

  describe('Database Errors', () => {
    it('handles database connection errors', async () => {
      // Mock Supabase error
      vi.mocked(require('../supabase').supabase.from).mockReturnValue({
        insert: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Connection to database failed', code: 'PGRST301' }
        })
      });

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test database error',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        const handledError = await errorHandler.handleError(error, context);
        
        expect(handledError.type).toBe('database_error');
        expect(handledError.canRetry).toBe(true);
        expect(handledError.userMessage).toContain('데이터 저장 중 오류');
        expect(handledError.suggestedActions).toContain('save_locally');
      }
    });
  });

  describe('Recovery Mechanisms', () => {
    it('implements exponential backoff for retries', async () => {
      const networkError = new Error('Network error');
      mockClaudeClient.sendMessage
        .mockRejectedValueOnce(networkError)
        .mockRejectedValueOnce(networkError)
        .mockResolvedValueOnce({ content: 'Success', metadata: {} });

      mockNetworkHandler.isNetworkError.mockReturnValue(true);
      mockNetworkHandler.shouldRetry.mockReturnValue(true);
      mockNetworkHandler.getRetryDelay
        .mockReturnValueOnce(1000)  // First retry: 1s
        .mockReturnValueOnce(2000)  // Second retry: 2s
        .mockReturnValueOnce(4000); // Third retry: 4s

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test retry mechanism',
        mode: 'writing_support' as const
      };

      const startTime = Date.now();
      const result = await chatService.sendMessageWithRetry(message, context, { maxRetries: 3 });
      const endTime = Date.now();

      expect(result.content).toBe('Success');
      expect(endTime - startTime).toBeGreaterThan(3000); // At least 1s + 2s delays
      expect(mockClaudeClient.sendMessage).toHaveBeenCalledTimes(3);
    });

    it('falls back to cached responses when available', async () => {
      const networkError = new Error('Network error');
      mockClaudeClient.sendMessage.mockRejectedValue(networkError);

      // Mock cache with similar response
      const cachedResponse = {
        content: 'Cached response for similar query',
        metadata: { fromCache: true, confidence: 0.8 }
      };

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Similar query to cached one',
        mode: 'writing_support' as const
      };

      // Mock cache lookup
      vi.spyOn(chatService, 'getCachedResponse').mockResolvedValue(cachedResponse);

      const result = await chatService.sendMessageWithFallback(message, context);

      expect(result.content).toBe('Cached response for similar query');
      expect(result.metadata.fromCache).toBe(true);
    });

    it('provides graceful degradation when all else fails', async () => {
      const criticalError = new Error('Critical system failure');
      mockClaudeClient.sendMessage.mockRejectedValue(criticalError);

      // Mock no cached responses available
      vi.spyOn(chatService, 'getCachedResponse').mockResolvedValue(null);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test graceful degradation',
        mode: 'writing_support' as const
      };

      const result = await chatService.sendMessageWithFallback(message, context);

      expect(result.content).toContain('죄송합니다');
      expect(result.content).toContain('일시적으로 사용할 수 없습니다');
      expect(result.metadata.isGracefulDegradation).toBe(true);
      expect(result.actions).toContainEqual(
        expect.objectContaining({
          type: 'retry',
          label: '다시 시도'
        })
      );
    });
  });

  describe('Error Reporting and Analytics', () => {
    it('logs errors with proper context', async () => {
      const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      const error = new Error('Test error for logging');
      mockClaudeClient.sendMessage.mockRejectedValue(error);

      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      const message = {
        content: 'Test error logging',
        mode: 'writing_support' as const
      };

      try {
        await chatService.sendMessage(message, context);
      } catch (error) {
        await errorHandler.handleError(error, context);
      }

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('AI Chat Error'),
        expect.objectContaining({
          error: expect.any(Error),
          context: expect.objectContaining({
            projectId: 'test-project',
            documentId: 'test-doc',
            mode: 'writing_support'
          }),
          timestamp: expect.any(Date),
          userAgent: expect.any(String)
        })
      );

      logSpy.mockRestore();
    });

    it('tracks error metrics for monitoring', async () => {
      const metricsTracker = vi.fn();
      errorHandler.setMetricsTracker(metricsTracker);

      const error = new Error('Metrics test error');
      error.name = 'NetworkError';
      
      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      await errorHandler.handleError(error, context);

      expect(metricsTracker).toHaveBeenCalledWith({
        event: 'ai_chat_error',
        errorType: 'NetworkError',
        errorMessage: 'Metrics test error',
        context: {
          projectId: 'test-project',
          mode: 'writing_support'
        },
        timestamp: expect.any(Date)
      });
    });
  });
});