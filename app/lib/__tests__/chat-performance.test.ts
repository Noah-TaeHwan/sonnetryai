import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ChatMemoryManager, ChatPerformanceMonitor } from '../chat-memory-manager';
import { chatSessionManager } from '../chat-session-manager';
import type { ChatMessageWithActions } from '../ai-chat-service';

// Mock Supabase
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            then: vi.fn()
          }))
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn()
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn()
      })),
      delete: vi.fn(() => ({
        eq: vi.fn()
      }))
    }))
  }
}));

// Mock AI Chat Service
vi.mock('../ai-chat-service', () => ({
  AIChatService: {
    getChatMessages: vi.fn(),
    createChatSession: vi.fn(),
    deleteSession: vi.fn(),
    clearSession: vi.fn()
  }
}));

describe('ChatMemoryManager', () => {
  let memoryManager: ChatMemoryManager;
  
  beforeEach(() => {
    memoryManager = new ChatMemoryManager({
      maxLoadedMessages: 50,
      maxMemoryUsageMB: 10,
      cleanupThreshold: 0.8,
      chunkSize: 10
    });
  });

  afterEach(() => {
    memoryManager.dispose();
  });

  it('should load messages with chunking', async () => {
    const messages: ChatMessageWithActions[] = Array.from({ length: 100 }, (_, i) => ({
      id: `msg-${i}`,
      session_id: 'session-1',
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `Message ${i}`.repeat(10), // Make messages longer
      context: {},
      actions: [],
      metadata: {},
      created_at: new Date().toISOString()
    }));

    const loadedMessages = await memoryManager.loadMessages('session-1', messages, 2);
    
    expect(loadedMessages).toHaveLength(20); // 2 chunks * 10 messages per chunk
    expect(loadedMessages[0].content).toContain('Message 80'); // Should load last 20 messages
  });

  it('should estimate memory usage correctly', async () => {
    const messages: ChatMessageWithActions[] = Array.from({ length: 10 }, (_, i) => ({
      id: `msg-${i}`,
      session_id: 'session-1',
      role: 'user',
      content: 'A'.repeat(1000), // 1KB per message
      context: {},
      actions: [],
      metadata: {},
      created_at: new Date().toISOString()
    }));

    await memoryManager.loadMessages('session-1', messages, 1);
    const stats = memoryManager.getMemoryStats('session-1');
    
    expect(stats).toBeTruthy();
    expect(stats!.estimatedMemoryUsage).toBeGreaterThan(0);
    expect(stats!.loadedMessages).toBe(10);
  });

  it('should trim messages when memory limit is exceeded', async () => {
    const messages: ChatMessageWithActions[] = Array.from({ length: 100 }, (_, i) => ({
      id: `msg-${i}`,
      session_id: 'session-1',
      role: 'user',
      content: 'A'.repeat(10000), // 10KB per message to trigger memory limit
      context: {},
      actions: [],
      metadata: {},
      created_at: new Date().toISOString()
    }));

    await memoryManager.loadMessages('session-1', messages, 10); // Try to load 100 messages
    
    // Should be limited by maxLoadedMessages (50) or chunk size * chunks
    const loadedMessages = memoryManager.getLoadedMessages('session-1');
    expect(loadedMessages.length).toBeLessThanOrEqual(50); // maxLoadedMessages limit
  });

  it('should add new messages correctly', async () => {
    const initialMessages: ChatMessageWithActions[] = Array.from({ length: 5 }, (_, i) => ({
      id: `msg-${i}`,
      session_id: 'session-1',
      role: 'user',
      content: `Message ${i}`,
      context: {},
      actions: [],
      metadata: {},
      created_at: new Date().toISOString()
    }));

    await memoryManager.loadMessages('session-1', initialMessages, 1);
    
    const newMessage: ChatMessageWithActions = {
      id: 'msg-new',
      session_id: 'session-1',
      role: 'assistant',
      content: 'New message',
      context: {},
      actions: [],
      metadata: {},
      created_at: new Date().toISOString()
    };

    memoryManager.addMessage('session-1', newMessage);
    
    const loadedMessages = memoryManager.getLoadedMessages('session-1');
    expect(loadedMessages).toHaveLength(6);
    expect(loadedMessages[loadedMessages.length - 1].id).toBe('msg-new');
  });

  it('should perform global cleanup when memory usage is high', async () => {
    // Create multiple sessions with high memory usage
    const sessions = ['session-1', 'session-2', 'session-3'];
    
    for (const sessionId of sessions) {
      const messages: ChatMessageWithActions[] = Array.from({ length: 50 }, (_, i) => ({
        id: `${sessionId}-msg-${i}`,
        session_id: sessionId,
        role: 'user',
        content: 'A'.repeat(5000), // 5KB per message
        context: {},
        actions: [],
        metadata: {},
        created_at: new Date().toISOString()
      }));

      await memoryManager.loadMessages(sessionId, messages, 5);
    }

    const initialUsage = memoryManager.getTotalMemoryUsage();
    memoryManager.performGlobalCleanup();
    const finalUsage = memoryManager.getTotalMemoryUsage();

    expect(finalUsage).toBeLessThanOrEqual(initialUsage);
  });
});

describe('ChatPerformanceMonitor', () => {
  beforeEach(() => {
    // Clear metrics
    ChatPerformanceMonitor['metrics'] = {
      renderTime: [],
      scrollTime: [],
      memoryUsage: [],
      messageCount: []
    };
  });

  it('should record and calculate average render time', () => {
    ChatPerformanceMonitor.recordRenderTime(100);
    ChatPerformanceMonitor.recordRenderTime(200);
    ChatPerformanceMonitor.recordRenderTime(150);

    const average = ChatPerformanceMonitor.getAverageRenderTime();
    expect(average).toBe(150);
  });

  it('should record and calculate average scroll time', () => {
    ChatPerformanceMonitor.recordScrollTime(50);
    ChatPerformanceMonitor.recordScrollTime(30);
    ChatPerformanceMonitor.recordScrollTime(40);

    const average = ChatPerformanceMonitor.getAverageScrollTime();
    expect(average).toBe(40);
  });

  it('should record memory usage', () => {
    ChatPerformanceMonitor.recordMemoryUsage(25.5);
    ChatPerformanceMonitor.recordMemoryUsage(30.2);

    const current = ChatPerformanceMonitor.getCurrentMemoryUsage();
    expect(current).toBe(30.2);
  });

  it('should generate performance report', () => {
    ChatPerformanceMonitor.recordRenderTime(80);
    ChatPerformanceMonitor.recordScrollTime(40);
    ChatPerformanceMonitor.recordMemoryUsage(45);
    ChatPerformanceMonitor.recordMessageCount(25);

    const report = ChatPerformanceMonitor.getPerformanceReport();
    
    expect(report.averageRenderTime).toBe(80);
    expect(report.averageScrollTime).toBe(40);
    expect(report.currentMemoryUsage).toBe(45);
    expect(report.messageCount).toBe(25);
    expect(report.isPerformanceGood).toBe(true); // All metrics are within good thresholds
  });

  it('should detect poor performance', () => {
    ChatPerformanceMonitor.recordRenderTime(150); // > 100ms threshold
    ChatPerformanceMonitor.recordScrollTime(60);  // > 50ms threshold
    ChatPerformanceMonitor.recordMemoryUsage(120); // > 100MB threshold

    const report = ChatPerformanceMonitor.getPerformanceReport();
    expect(report.isPerformanceGood).toBe(false);
  });

  it('should limit metrics array size', () => {
    // Record more than 100 metrics
    for (let i = 0; i < 150; i++) {
      ChatPerformanceMonitor.recordRenderTime(i);
    }

    const metrics = ChatPerformanceMonitor['metrics'].renderTime;
    expect(metrics.length).toBe(100); // Should be capped at 100
    expect(metrics[0]).toBe(50); // First 50 should be removed
  });
});

describe('ChatSessionManager', () => {
  let sessionManager: typeof chatSessionManager;

  beforeEach(() => {
    sessionManager = chatSessionManager;
  });

  afterEach(() => {
    sessionManager.dispose();
  });

  it('should handle session transitions', async () => {
    const transitionStates: any[] = [];
    const unsubscribe = sessionManager.onTransitionStateChange((state) => {
      transitionStates.push({ ...state });
    });

    // Mock the loadMessages method
    vi.spyOn(sessionManager as any, 'loadMessagesWithProgress').mockImplementation(
      async (sessionId: string, onProgress: (progress: number) => void) => {
        onProgress(0);
        await new Promise(resolve => setTimeout(resolve, 50));
        onProgress(50);
        await new Promise(resolve => setTimeout(resolve, 50));
        onProgress(100);
        return [];
      }
    );

    const messages = await sessionManager.switchSession('session-1', 'session-2');

    expect(messages).toEqual([]);
    expect(transitionStates.length).toBeGreaterThan(0);
    expect(transitionStates[0].isTransitioning).toBe(true);
    expect(transitionStates[transitionStates.length - 1].isTransitioning).toBe(false);

    unsubscribe();
  });

  it('should cancel transitions', async () => {
    const transitionPromise = sessionManager.switchSession('session-1', 'session-2');
    
    // Cancel immediately
    sessionManager.cancelTransition();

    await expect(transitionPromise).rejects.toThrow('Transition cancelled');
  });

  it('should detect slow devices', () => {
    // Mock navigator properties
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      value: 1,
      configurable: true
    });

    Object.defineProperty(navigator, 'deviceMemory', {
      value: 1,
      configurable: true
    });

    const animation = sessionManager.getRecommendedAnimation();
    expect(animation.type).toBe('fade');
    expect(animation.duration).toBe(150);
  });

  it('should recommend appropriate animations for fast devices', () => {
    // Mock navigator properties for fast device
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      value: 8,
      configurable: true
    });

    Object.defineProperty(navigator, 'deviceMemory', {
      value: 8,
      configurable: true
    });

    const animation = sessionManager.getRecommendedAnimation();
    expect(animation.type).toBe('slide');
    expect(animation.duration).toBe(300);
  });
});