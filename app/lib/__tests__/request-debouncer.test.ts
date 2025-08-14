import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RequestDebouncer, GhostTextDebouncer } from '../request-debouncer';

describe('RequestDebouncer', () => {
  let debouncer: RequestDebouncer<string, string>;
  let mockExecutor: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    mockExecutor = vi.fn();
    debouncer = new RequestDebouncer(
      mockExecutor,
      (input: string) => input, // Simple key generator
      {
        delayMs: 300,
        maxWaitMs: 1000,
        enableDeduplication: true,
        enableBatching: false
      }
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    debouncer.cancelAll();
  });

  describe('Basic Debouncing', () => {
    it('should debounce rapid requests', async () => {
      mockExecutor.mockResolvedValue('result');

      // Make multiple rapid requests
      const promise1 = debouncer.execute('test');
      const promise2 = debouncer.execute('test');
      const promise3 = debouncer.execute('test');

      // Should not execute immediately
      expect(mockExecutor).not.toHaveBeenCalled();

      // Fast-forward past debounce delay
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();

      // Should execute only once
      expect(mockExecutor).toHaveBeenCalledTimes(1);
      expect(mockExecutor).toHaveBeenCalledWith('test', expect.any(AbortSignal));

      // All promises should resolve to the same result
      const [result1, result2, result3] = await Promise.all([promise1, promise2, promise3]);
      expect(result1).toBe('result');
      expect(result2).toBe('result');
      expect(result3).toBe('result');
    });

    it('should handle different keys separately', async () => {
      mockExecutor.mockResolvedValue('result');

      const promise1 = debouncer.execute('key1');
      const promise2 = debouncer.execute('key2');

      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();

      // Should execute twice for different keys
      expect(mockExecutor).toHaveBeenCalledTimes(2);
      expect(mockExecutor).toHaveBeenCalledWith('key1', expect.any(AbortSignal));
      expect(mockExecutor).toHaveBeenCalledWith('key2', expect.any(AbortSignal));

      await Promise.all([promise1, promise2]);
    });

    it('should reset debounce timer on new requests', async () => {
      mockExecutor.mockResolvedValue('result');

      debouncer.execute('test');
      
      // Advance time partially
      vi.advanceTimersByTime(200);
      
      // Make another request (should reset timer)
      debouncer.execute('test');
      
      // Advance remaining time from first request
      vi.advanceTimersByTime(100);
      
      // Should not execute yet
      expect(mockExecutor).not.toHaveBeenCalled();
      
      // Advance full debounce time from second request
      vi.advanceTimersByTime(200);
      await vi.runAllTimersAsync();
      
      // Should execute once
      expect(mockExecutor).toHaveBeenCalledTimes(1);
    });
  });

  describe('Deduplication', () => {
    it('should deduplicate identical requests within maxWaitMs', async () => {
      mockExecutor.mockResolvedValue('result');

      const promise1 = debouncer.execute('test');
      
      // Fast-forward past debounce but within maxWait
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      
      // Make another identical request
      const promise2 = debouncer.execute('test');
      
      // Should return the same promise (deduplication)
      expect(promise1).toBe(promise2);
      
      // Should only execute once
      expect(mockExecutor).toHaveBeenCalledTimes(1);
    });

    it('should not deduplicate requests after maxWaitMs', async () => {
      mockExecutor.mockResolvedValue('result');

      const promise1 = debouncer.execute('test');
      
      // Fast-forward past maxWaitMs
      vi.advanceTimersByTime(1100);
      await vi.runAllTimersAsync();
      
      // Make another identical request
      const promise2 = debouncer.execute('test');
      
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      
      // Should be different promises
      expect(promise1).not.toBe(promise2);
      
      // Should execute twice
      expect(mockExecutor).toHaveBeenCalledTimes(2);
    });
  });

  describe('Error Handling', () => {
    it('should handle executor errors', async () => {
      const error = new Error('Execution failed');
      mockExecutor.mockRejectedValue(error);

      const promise = debouncer.execute('test');
      
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();

      await expect(promise).rejects.toThrow('Execution failed');
      expect(mockExecutor).toHaveBeenCalledTimes(1);
    });

    it('should handle abort signals', async () => {
      mockExecutor.mockImplementation((input, signal) => {
        return new Promise((resolve, reject) => {
          signal.addEventListener('abort', () => {
            reject(new Error('Aborted'));
          });
          setTimeout(() => resolve('result'), 1000);
        });
      });

      const promise = debouncer.execute('test');
      
      vi.advanceTimersByTime(300);
      
      // Cancel all requests
      debouncer.cancelAll();
      
      await expect(promise).rejects.toThrow();
    });
  });

  describe('Batching', () => {
    beforeEach(() => {
      debouncer = new RequestDebouncer(
        mockExecutor,
        (input: string) => input,
        {
          delayMs: 300,
          enableBatching: true,
          batchSize: 3,
          batchTimeoutMs: 100
        }
      );
    });

    it('should batch requests when batch size is reached', async () => {
      mockExecutor.mockResolvedValue('result');

      const promises = [
        debouncer.execute('test1'),
        debouncer.execute('test2'),
        debouncer.execute('test3')
      ];

      // Should execute immediately when batch is full
      await vi.runAllTimersAsync();

      expect(mockExecutor).toHaveBeenCalledTimes(3);
      await Promise.all(promises);
    });

    it('should batch requests when timeout is reached', async () => {
      mockExecutor.mockResolvedValue('result');

      const promises = [
        debouncer.execute('test1'),
        debouncer.execute('test2')
      ];

      // Advance batch timeout
      vi.advanceTimersByTime(100);
      await vi.runAllTimersAsync();

      expect(mockExecutor).toHaveBeenCalledTimes(2);
      await Promise.all(promises);
    });
  });

  describe('Statistics', () => {
    it('should provide accurate statistics', () => {
      debouncer.execute('test1');
      debouncer.execute('test2');

      const stats = debouncer.getStats();
      
      expect(stats.pendingRequests).toBe(0); // Not executed yet
      expect(stats.activeTimers).toBe(2);
      expect(stats.queuedBatchRequests).toBe(0);
    });
  });

  describe('Cleanup', () => {
    it('should cancel all pending requests', () => {
      const promise1 = debouncer.execute('test1');
      const promise2 = debouncer.execute('test2');

      debouncer.cancelAll();

      const stats = debouncer.getStats();
      expect(stats.pendingRequests).toBe(0);
      expect(stats.activeTimers).toBe(0);
      expect(stats.queuedBatchRequests).toBe(0);
    });
  });
});

describe('GhostTextDebouncer', () => {
  let ghostDebouncer: GhostTextDebouncer;
  let mockExecutor: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    mockExecutor = vi.fn();
    ghostDebouncer = new GhostTextDebouncer();
    ghostDebouncer.setExecutor(mockExecutor);
  });

  afterEach(() => {
    vi.useRealTimers();
    ghostDebouncer.cancelAll();
  });

  it('should generate consistent keys for similar contexts', () => {
    const context1 = {
      previousText: 'Hello world, this is a test',
      currentParagraph: 'New paragraph',
      sceneType: 'dialogue' as const,
      genre: 'fantasy',
      activeCharacters: [
        { id: 'char1', name: 'Alice', role: 'protagonist' as const }
      ]
    };

    const context2 = {
      previousText: 'Hello world, this is a test',
      currentParagraph: 'New paragraph',
      sceneType: 'dialogue' as const,
      genre: 'fantasy',
      activeCharacters: [
        { id: 'char1', name: 'Alice', role: 'protagonist' as const }
      ]
    };

    // Both contexts should generate the same key
    const promise1 = ghostDebouncer.execute(context1);
    const promise2 = ghostDebouncer.execute(context2);

    expect(promise1).toBe(promise2); // Should be deduplicated
  });

  it('should generate different keys for different contexts', () => {
    const context1 = {
      previousText: 'Hello world',
      currentParagraph: 'First paragraph',
      sceneType: 'dialogue' as const,
      genre: 'fantasy',
      activeCharacters: []
    };

    const context2 = {
      previousText: 'Hello world',
      currentParagraph: 'Second paragraph',
      sceneType: 'action' as const,
      genre: 'fantasy',
      activeCharacters: []
    };

    mockExecutor.mockResolvedValue({
      text: 'suggestion',
      confidence: 0.8,
      type: 'completion',
      reasoning: 'test'
    });

    const promise1 = ghostDebouncer.execute(context1);
    const promise2 = ghostDebouncer.execute(context2);

    expect(promise1).not.toBe(promise2); // Should be different requests

    vi.advanceTimersByTime(300);
    return Promise.all([promise1, promise2]).then(() => {
      expect(mockExecutor).toHaveBeenCalledTimes(2);
    });
  });

  it('should handle character order independence', () => {
    const context1 = {
      previousText: 'Hello',
      currentParagraph: 'Test',
      sceneType: 'dialogue' as const,
      genre: 'fantasy',
      activeCharacters: [
        { id: 'char1', name: 'Alice', role: 'protagonist' as const },
        { id: 'char2', name: 'Bob', role: 'supporting' as const }
      ]
    };

    const context2 = {
      previousText: 'Hello',
      currentParagraph: 'Test',
      sceneType: 'dialogue' as const,
      genre: 'fantasy',
      activeCharacters: [
        { id: 'char2', name: 'Bob', role: 'supporting' as const },
        { id: 'char1', name: 'Alice', role: 'protagonist' as const }
      ]
    };

    // Should generate the same key regardless of character order
    const promise1 = ghostDebouncer.execute(context1);
    const promise2 = ghostDebouncer.execute(context2);

    expect(promise1).toBe(promise2);
  });

  it('should use 300ms debounce delay', async () => {
    mockExecutor.mockResolvedValue({
      text: 'suggestion',
      confidence: 0.8,
      type: 'completion',
      reasoning: 'test'
    });

    const context = {
      previousText: 'Hello',
      currentParagraph: 'Test',
      sceneType: 'dialogue' as const,
      genre: 'fantasy',
      activeCharacters: []
    };

    ghostDebouncer.execute(context);

    // Should not execute before 300ms
    vi.advanceTimersByTime(299);
    expect(mockExecutor).not.toHaveBeenCalled();

    // Should execute after 300ms
    vi.advanceTimersByTime(1);
    await vi.runAllTimersAsync();
    expect(mockExecutor).toHaveBeenCalledTimes(1);
  });
});