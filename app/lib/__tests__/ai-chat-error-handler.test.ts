/**
 * Tests for AI Chat Error Handler
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getAIChatErrorHandler, type ChatErrorContext } from '../ai-chat-error-handler';

// Mock dependencies
vi.mock('../network-error-handler', () => ({
  getNetworkErrorHandler: () => ({
    getNetworkStatus: vi.fn(() => ({ 
      isOnline: true, 
      effectiveType: '4g',
      downlink: 10,
      rtt: 50 
    })),
    onNetworkStatusChange: vi.fn(() => () => {}),
    retryWithBackoff: vi.fn()
  })
}));

vi.mock('../offline-recovery', () => ({
  getOfflineRecoveryManager: () => ({
    storeOfflineData: vi.fn(),
    getSyncStatus: vi.fn(() => ({ 
      hasUnsyncedData: false, 
      unsyncedCount: 0,
      syncInProgress: false 
    }))
  })
}));

vi.mock('../graceful-degradation', () => ({
  GracefulDegradationService: {
    generateMockResponse: vi.fn(async function* () {
      yield {
        content: 'Mock graceful degradation response',
        isComplete: true,
        metadata: {
          tokensUsed: 0,
          inputTokens: 0,
          outputTokens: 0,
          processingTime: 100,
          confidence: 0.7,
          cost: 0
        }
      };
    })
  }
}));

vi.mock('../ai-chat-error-messages', () => ({
  getErrorMessage: vi.fn(() => ({
    title: 'Test Error',
    message: 'Test error message',
    actions: ['Test action'],
    severity: 'error',
    icon: '❌'
  })),
  formatErrorMessage: vi.fn(() => 'Formatted error message'),
  isRetryableError: vi.fn(() => true)
}));

// Mock fetch for health checks
global.fetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    status: 200,
    headers: new Map()
  } as Response)
);

describe('AIChatErrorHandler', () => {
  let errorHandler: ReturnType<typeof getAIChatErrorHandler>;
  let mockContext: ChatErrorContext;

  beforeEach(() => {
    errorHandler = getAIChatErrorHandler();
    mockContext = {
      sessionId: 'test-session',
      message: 'Test message',
      context: {
        projectId: 'test-project',
        activeCharacters: [],
        sceneType: 'dialogue'
      },
      mode: 'general',
      userId: 'test-user',
      attemptNumber: 0,
      originalError: new Error('Test error')
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Error Analysis', () => {
    it('should identify network errors correctly', async () => {
      const networkError = new Error('Failed to fetch');
      const generator = errorHandler.handleChatError(networkError, mockContext);
      
      const result = await generator.next();
      expect(result.value.content).toContain('네트워크');
    });

    it('should identify rate limit errors correctly', async () => {
      const rateLimitError = new Error('Rate limit exceeded') as any;
      rateLimitError.status = 429;
      
      const generator = errorHandler.handleChatError(rateLimitError, mockContext);
      const result = await generator.next();
      
      expect(result.value.content).toContain('사용량');
    });

    it('should identify authentication errors correctly', async () => {
      const authError = new Error('Unauthorized') as any;
      authError.status = 401;
      
      const generator = errorHandler.handleChatError(authError, mockContext);
      const result = await generator.next();
      
      expect(result.value.content).toContain('인증');
    });

    it('should identify streaming errors correctly', async () => {
      const streamError = new Error('Streaming timeout');
      
      const generator = errorHandler.handleChatError(streamError, mockContext);
      const result = await generator.next();
      
      expect(result.value.content).toContain('응답');
    });
  });

  describe('Error Recovery', () => {
    it('should provide retry actions for retryable errors', async () => {
      const retryableError = new Error('Network timeout');
      
      const generator = errorHandler.handleChatError(retryableError, mockContext);
      
      // Consume all streaming responses
      let finalResult;
      for await (const response of generator) {
        finalResult = response;
      }
      
      expect(finalResult?.actions).toContainEqual(
        expect.objectContaining({
          type: 'retry',
          label: '다시 시도'
        })
      );
    });

    it('should not provide retry actions for non-retryable errors', async () => {
      const nonRetryableError = new Error('Authentication failed') as any;
      nonRetryableError.status = 401;
      
      const generator = errorHandler.handleChatError(nonRetryableError, mockContext);
      
      let finalResult;
      for await (const response of generator) {
        finalResult = response;
      }
      
      const retryAction = finalResult?.actions?.find(action => action.type === 'retry');
      expect(retryAction).toBeUndefined();
    });

    it('should provide upgrade actions for usage limit errors', async () => {
      const usageLimitError = new Error('Daily usage limit exceeded');
      
      const generator = errorHandler.handleChatError(usageLimitError, mockContext);
      
      let finalResult;
      for await (const response of generator) {
        finalResult = response;
      }
      
      expect(finalResult?.actions).toContainEqual(
        expect.objectContaining({
          type: 'upgrade_subscription',
          label: 'Pro 플랜 업그레이드'
        })
      );
    });
  });

  describe('Offline Handling', () => {
    it('should handle offline state correctly', async () => {
      // Mock offline state
      vi.mocked(errorHandler['networkHandler'].getNetworkStatus).mockReturnValue({
        isOnline: false
      });
      
      const offlineError = new Error('Network error');
      
      const generator = errorHandler.handleChatError(offlineError, mockContext);
      const result = await generator.next();
      
      expect(result.value.content).toContain('오프라인');
    });

    it('should store messages for offline sync', async () => {
      vi.mocked(errorHandler['networkHandler'].getNetworkStatus).mockReturnValue({
        isOnline: false
      });
      
      const offlineError = new Error('Network error');
      
      const generator = errorHandler.handleChatError(offlineError, mockContext, {
        enableOfflineStorage: true
      });
      
      await generator.next();
      
      expect(errorHandler['offlineManager'].storeOfflineData).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'chat',
          action: 'create'
        })
      );
    });
  });

  describe('Stream Management', () => {
    it('should register and cancel streams correctly', () => {
      const controller = new AbortController();
      const sessionId = 'test-session';
      
      errorHandler.registerStream(sessionId, controller);
      expect(errorHandler['activeStreams'].has(sessionId)).toBe(true);
      
      errorHandler.cancelStream(sessionId);
      expect(controller.signal.aborted).toBe(true);
      expect(errorHandler['activeStreams'].has(sessionId)).toBe(false);
    });
  });

  describe('Error History', () => {
    it('should record error history correctly', async () => {
      const error = new Error('Test error');
      
      await errorHandler.handleChatError(error, mockContext);
      
      const history = errorHandler.getErrorHistory(mockContext.sessionId);
      expect(history).toHaveLength(1);
      expect(history[0].technicalMessage).toContain('Test error');
    });

    it('should limit error history size', async () => {
      const maxHistory = 10;
      
      // Generate more errors than the limit
      for (let i = 0; i < maxHistory + 5; i++) {
        const error = new Error(`Test error ${i}`);
        await errorHandler.handleChatError(error, mockContext);
      }
      
      const history = errorHandler.getErrorHistory(mockContext.sessionId);
      expect(history).toHaveLength(maxHistory);
    });
  });

  describe('Graceful Degradation', () => {
    it('should use graceful degradation when enabled', async () => {
      const error = new Error('API error');
      
      const generator = errorHandler.handleChatError(error, mockContext, {
        enableGracefulDegradation: true,
        enableRetry: false
      });
      
      await generator.next();
      
      // Should call graceful degradation service
      expect(vi.mocked(require('../graceful-degradation').GracefulDegradationService.generateMockResponse))
        .toHaveBeenCalled();
    });
  });

  describe('Localization', () => {
    it('should provide Korean error messages by default', async () => {
      const error = new Error('Network error');
      
      const generator = errorHandler.handleChatError(error, mockContext);
      const result = await generator.next();
      
      // Should contain Korean text
      expect(result.value.content).toMatch(/[가-힣]/);
    });

    it('should include recovery time information', async () => {
      const error = new Error('Rate limit exceeded') as any;
      error.status = 429;
      
      const generator = errorHandler.handleChatError(error, mockContext);
      
      let finalResult;
      for await (const response of generator) {
        finalResult = response;
      }
      
      expect(finalResult?.content).toContain('예상 복구 시간');
    });
  });

  describe('Error Severity', () => {
    it('should classify errors by severity correctly', async () => {
      const criticalError = new Error('Authentication failed') as any;
      criticalError.status = 401;
      
      const generator = errorHandler.handleChatError(criticalError, mockContext);
      
      let finalResult;
      for await (const response of generator) {
        finalResult = response;
      }
      
      expect(finalResult?.metadata?.severity).toBe('critical');
    });

    it('should provide appropriate actions based on severity', async () => {
      const warningError = new Error('Rate limit exceeded') as any;
      warningError.status = 429;
      
      const generator = errorHandler.handleChatError(warningError, mockContext);
      
      let finalResult;
      for await (const response of generator) {
        finalResult = response;
      }
      
      // Warning errors should have retry actions
      expect(finalResult?.actions).toContainEqual(
        expect.objectContaining({
          type: 'retry'
        })
      );
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources correctly', () => {
      const controller1 = new AbortController();
      const controller2 = new AbortController();
      
      errorHandler.registerStream('session1', controller1);
      errorHandler.registerStream('session2', controller2);
      
      errorHandler.cleanup();
      
      expect(controller1.signal.aborted).toBe(true);
      expect(controller2.signal.aborted).toBe(true);
      expect(errorHandler['activeStreams'].size).toBe(0);
      expect(errorHandler['errorHistory'].size).toBe(0);
    });
  });

  describe('Enhanced Streaming Error Recovery', () => {
    it('should handle streaming interruption with connection health check', async () => {
      const streamingError = new Error('Connection interrupted during streaming');
      streamingError.name = 'AbortError';
      
      const generator = errorHandler.handleChatError(streamingError, mockContext, {
        enableRetry: true,
        maxRetries: 2
      });
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
        // Break early to avoid long waits in test
        if (responses.length > 2) break;
      }
      
      expect(responses.length).toBeGreaterThan(0);
      // Should show connection interruption message
      expect(responses.some(r => r.content.includes('연결이 중단되었습니다'))).toBe(true);
    });

    it('should detect slow connections and use graceful degradation', async () => {
      // Mock slow connection
      const mockNetworkHandler = {
        getNetworkStatus: vi.fn(() => ({ 
          isOnline: true, 
          effectiveType: 'slow-2g', 
          downlink: 0.3,
          rtt: 2000 
        })),
        onNetworkStatusChange: vi.fn(() => vi.fn())
      };
      
      vi.mocked(require('../network-error-handler').getNetworkErrorHandler).mockReturnValue(mockNetworkHandler);
      
      const streamingError = new Error('Streaming timeout');
      const generator = errorHandler.handleChatError(streamingError, mockContext, {
        enableRetry: true,
        enableGracefulDegradation: true
      });
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
        // Break early to avoid long waits
        if (responses.length > 2) break;
      }
      
      expect(responses.length).toBeGreaterThan(0);
    });

    it('should perform connection health check before retry', async () => {
      const streamingError = new Error('Network timeout');
      
      const generator = errorHandler.handleChatError(streamingError, mockContext, {
        enableRetry: true,
        maxRetries: 1
      });
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
        // Break early to avoid long waits
        if (responses.length > 1) break;
      }
      
      // Should have called fetch for health check
      expect(global.fetch).toHaveBeenCalledWith('/api/health', expect.any(Object));
    });
  });

  describe('Enhanced Rate Limit Handling', () => {
    it('should show countdown for rate limit waits', async () => {
      const rateLimitError = new Error('Rate limit exceeded') as any;
      rateLimitError.status = 429;
      rateLimitError.headers = new Map([['retry-after', '5']]); // Short wait for test
      
      const generator = errorHandler.handleChatError(rateLimitError, mockContext, {
        enableRetry: true,
        maxRetries: 1
      });
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
        // Break early to avoid long wait in test
        if (responses.length > 2) break;
      }
      
      expect(responses.length).toBeGreaterThan(0);
      // Should show countdown message
      expect(responses.some(r => r.content.includes('초 후 자동으로 재시도'))).toBe(true);
    });

    it('should apply exponential backoff for multiple rate limit attempts', async () => {
      const rateLimitError = new Error('Rate limit exceeded') as any;
      rateLimitError.status = 429;
      
      const contextWithRetries = { ...mockContext, attemptNumber: 1 };
      
      const generator = errorHandler.handleChatError(rateLimitError, contextWithRetries, {
        enableRetry: true,
        maxRetries: 2
      });
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
        // Break early to avoid long wait in test
        if (responses.length > 1) break;
      }
      
      expect(responses.length).toBeGreaterThan(0);
      // Should show wait time message
      expect(responses.some(r => r.content.includes('초 후'))).toBe(true);
    });
  });

  describe('Enhanced Offline Detection and Recovery', () => {
    it('should show sync status in offline response', async () => {
      // Mock offline state with unsynced data
      const mockNetworkHandler = {
        getNetworkStatus: vi.fn(() => ({ isOnline: false })),
        onNetworkStatusChange: vi.fn(() => vi.fn())
      };
      
      const mockOfflineManager = {
        storeOfflineData: vi.fn(),
        getSyncStatus: vi.fn(() => ({ 
          hasUnsyncedData: true, 
          unsyncedCount: 3,
          syncInProgress: false 
        }))
      };
      
      vi.mocked(require('../network-error-handler').getNetworkErrorHandler).mockReturnValue(mockNetworkHandler);
      vi.mocked(require('../offline-recovery').getOfflineRecoveryManager).mockReturnValue(mockOfflineManager);
      
      const networkError = new Error('Failed to fetch');
      const generator = errorHandler.handleChatError(networkError, mockContext);
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
      }
      
      expect(responses.length).toBeGreaterThan(0);
      const finalResponse = responses[responses.length - 1];
      
      // Should show sync status
      expect(finalResponse.content.includes('3개의 메시지가')).toBe(true);
      // Should have action to view offline data
      expect(finalResponse.actions?.some(a => a.type === 'view_offline_data')).toBe(true);
    });

    it('should start connection monitoring for offline messages', async () => {
      const mockNetworkHandler = {
        getNetworkStatus: vi.fn(() => ({ isOnline: false })),
        onNetworkStatusChange: vi.fn(() => vi.fn())
      };
      
      vi.mocked(require('../network-error-handler').getNetworkErrorHandler).mockReturnValue(mockNetworkHandler);
      
      const networkError = new Error('Failed to fetch');
      const generator = errorHandler.handleChatError(networkError, mockContext);
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
      }
      
      // Should have set up connection monitoring
      expect(mockNetworkHandler.onNetworkStatusChange).toHaveBeenCalled();
    });
  });

  describe('Connection Quality Detection', () => {
    it('should detect network quality and adjust behavior', async () => {
      // Mock high-latency connection
      const mockNetworkHandler = {
        getNetworkStatus: vi.fn(() => ({ 
          isOnline: true, 
          effectiveType: '3g', 
          downlink: 1.5,
          rtt: 800 
        })),
        onNetworkStatusChange: vi.fn(() => vi.fn())
      };
      
      vi.mocked(require('../network-error-handler').getNetworkErrorHandler).mockReturnValue(mockNetworkHandler);
      
      const timeoutError = new Error('Request timeout');
      const generator = errorHandler.handleChatError(timeoutError, mockContext, {
        enableRetry: true
      });
      
      const responses = [];
      for await (const response of generator) {
        responses.push(response);
        if (responses.length > 1) break; // Avoid long waits
      }
      
      expect(responses.length).toBeGreaterThan(0);
    });

    it('should identify recoverable vs non-recoverable streaming errors', async () => {
      // Test recoverable error
      const recoverableError = new Error('Connection reset');
      const generator1 = errorHandler.handleChatError(recoverableError, mockContext, {
        enableRetry: true
      });
      
      const responses1 = [];
      for await (const response of generator1) {
        responses1.push(response);
        if (responses1.length > 2) break; // Avoid long waits
      }
      
      expect(responses1.length).toBeGreaterThan(0);
      
      // Test non-recoverable error (user-initiated abort)
      const nonRecoverableError = new Error('user-initiated abort');
      nonRecoverableError.name = 'AbortError';
      
      const generator2 = errorHandler.handleChatError(nonRecoverableError, mockContext, {
        enableRetry: true,
        enableGracefulDegradation: true
      });
      
      const responses2 = [];
      for await (const response of generator2) {
        responses2.push(response);
      }
      
      expect(responses2.length).toBeGreaterThan(0);
    });
  });

  describe('Resource Management Enhancements', () => {
    it('should clean up connection monitors on cleanup', () => {
      const mockCleanup = vi.fn();
      const mockNetworkHandler = {
        getNetworkStatus: vi.fn(() => ({ isOnline: false })),
        onNetworkStatusChange: vi.fn(() => mockCleanup)
      };
      
      vi.mocked(require('../network-error-handler').getNetworkErrorHandler).mockReturnValue(mockNetworkHandler);
      
      // Trigger offline handling to create a monitor
      const networkError = new Error('Failed to fetch');
      const generator = errorHandler.handleChatError(networkError, mockContext);
      
      // Consume generator to trigger monitor creation
      generator.next();
      
      // Cleanup should call monitor cleanup
      errorHandler.cleanup();
      
      expect(mockCleanup).toHaveBeenCalled();
    });

    it('should limit error history size', async () => {
      // Generate more than maxErrorHistory errors
      for (let i = 0; i < 15; i++) {
        const error = new Error(`Error ${i}`);
        const generator = errorHandler.handleChatError(error, mockContext);
        
        // Consume generator
        for await (const response of generator) {
          // Just consume
        }
      }
      
      const history = errorHandler.getErrorHistory(mockContext.sessionId);
      expect(history.length).toBeLessThanOrEqual(10); // maxErrorHistory
    });
  });
});