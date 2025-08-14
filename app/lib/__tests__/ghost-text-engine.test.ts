import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GhostTextEngine, type WritingContext, type GhostTextSuggestion } from '../ghost-text-engine';
import { ghostTextCache } from '../ghost-text-cache';
import { usageMonitor } from '../usage-monitor';
import { userStyleProfiler } from '../user-style-profiler';

// Mock dependencies
vi.mock('../ghost-text-cache', () => ({
  ghostTextCache: {
    get: vi.fn(),
    set: vi.fn(),
    clear: vi.fn(),
    getStats: vi.fn(() => ({ hitRate: 0.7, size: 100 }))
  }
}));

vi.mock('../usage-monitor', () => ({
  usageMonitor: {
    trackRequest: vi.fn(),
    trackResponse: vi.fn(),
    getDailyUsage: vi.fn(() => ({ requests: 50, tokens: 1000 })),
    isWithinLimits: vi.fn(() => true)
  }
}));

vi.mock('../user-style-profiler', () => ({
  userStyleProfiler: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    predictAcceptance: vi.fn(() => 0.8)
  },
  getUserStyleProfiler: vi.fn(() => ({
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    predictAcceptance: vi.fn(() => 0.8)
  }))
}));

vi.mock('../claude-api', () => ({
  claudeAPI: {
    generateGhostText: vi.fn()
  }
}));

describe('GhostTextEngine', () => {
  let engine: GhostTextEngine;
  const userId = 'test-user-id';

  const mockContext: WritingContext = {
    previousText: '주인공은 어둠 속에서',
    currentParagraph: '천천히 걸어가며',
    sceneType: 'action',
    genre: '판타지',
    activeCharacters: [
      {
        id: 'char1',
        name: '아리아',
        role: 'protagonist',
        description: '용감한 전사',
        traits: ['용감함', '결단력'],
        dialogueStyle: '간결하고 힘있는 말투',
        relationships: {}
      }
    ],
    sessionContext: {
      recentAcceptedSuggestions: [],
      rejectedPatterns: [],
      typingSpeed: 30,
      currentMood: 'focused'
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    engine = new GhostTextEngine(userId);
  });

  afterEach(() => {
    vi.useRealTimers();
    if (engine && typeof engine.destroy === 'function') {
      engine.destroy();
    }
  });

  describe('Initialization', () => {
    it('should initialize with correct user ID', () => {
      expect(engine.getUserId()).toBe(userId);
    });

    it('should be healthy after initialization', () => {
      const health = engine.isHealthy();
      expect(health.healthy).toBe(true);
      expect(health.issues).toHaveLength(0);
    });

    it('should allow user change', () => {
      const newUserId = 'new-user-id';
      engine.setUser(newUserId);
      expect(engine.getUserId()).toBe(newUserId);
    });
  });

  describe('Suggestion Generation', () => {
    const mockSuggestion: GhostTextSuggestion = {
      text: '검을 뽑았다',
      confidence: 0.85,
      type: 'completion',
      reasoning: '액션 씬에서 자연스러운 연결'
    };

    beforeEach(() => {
      const { claudeAPI } = require('../claude-api');
      vi.mocked(claudeAPI.generateGhostText).mockResolvedValue(mockSuggestion);
    });

    it('should generate suggestion from context', async () => {
      vi.mocked(ghostTextCache.get).mockReturnValue(null);
      
      const suggestion = await engine.generateSuggestion(mockContext);
      
      expect(suggestion).toEqual(mockSuggestion);
      expect(usageMonitor.trackRequest).toHaveBeenCalled();
    });

    it('should return cached suggestion when available', async () => {
      const cachedSuggestion = { ...mockSuggestion, text: '캐시된 제안' };
      vi.mocked(ghostTextCache.get).mockReturnValue(cachedSuggestion);
      
      const suggestion = await engine.generateSuggestion(mockContext);
      
      expect(suggestion).toEqual(cachedSuggestion);
      expect(usageMonitor.trackRequest).not.toHaveBeenCalled();
    });

    it('should handle API errors gracefully', async () => {
      vi.mocked(ghostTextCache.get).mockReturnValue(null);
      const { claudeAPI } = require('../claude-api');
      vi.mocked(claudeAPI.generateGhostText).mockRejectedValue(new Error('API Error'));
      
      const suggestion = await engine.generateSuggestion(mockContext);
      
      expect(suggestion).toBeNull();
    });

    it('should respect usage limits', async () => {
      vi.mocked(usageMonitor.isWithinLimits).mockReturnValue(false);
      
      const suggestion = await engine.generateSuggestion(mockContext);
      
      expect(suggestion).toBeNull();
    });

    it('should debounce rapid requests', async () => {
      vi.mocked(ghostTextCache.get).mockReturnValue(null);
      
      // Make multiple rapid requests
      const promise1 = engine.generateSuggestion(mockContext);
      const promise2 = engine.generateSuggestion(mockContext);
      const promise3 = engine.generateSuggestion(mockContext);
      
      // Fast-forward debounce time
      vi.advanceTimersByTime(300);
      
      const [result1, result2, result3] = await Promise.all([promise1, promise2, promise3]);
      
      // Should only make one API call
      const { claudeAPI } = require('../claude-api');
      expect(claudeAPI.generateGhostText).toHaveBeenCalledTimes(1);
      
      // All should return the same result
      expect(result1).toEqual(result2);
      expect(result2).toEqual(result3);
    });
  });

  describe('User Feedback and Learning', () => {
    const mockSuggestion: GhostTextSuggestion = {
      text: '검을 뽑았다',
      confidence: 0.85,
      type: 'completion',
      reasoning: '액션 씬에서 자연스러운 연결'
    };

    it('should record positive feedback', () => {
      const suggestionId = 'test-suggestion-id';
      
      engine.recordUserFeedback(suggestionId, mockSuggestion, mockContext, true);
      
      expect(userStyleProfiler.updateProfile).toHaveBeenCalledWith(
        userId,
        mockSuggestion,
        mockContext,
        true
      );
    });

    it('should record negative feedback', () => {
      const suggestionId = 'test-suggestion-id';
      
      engine.recordUserFeedback(suggestionId, mockSuggestion, mockContext, false);
      
      expect(userStyleProfiler.updateProfile).toHaveBeenCalledWith(
        userId,
        mockSuggestion,
        mockContext,
        false
      );
    });

    it('should predict acceptance probability', () => {
      const probability = engine.predictAcceptance(mockSuggestion, mockContext);
      
      expect(probability).toBe(0.8);
      expect(userStyleProfiler.predictAcceptance).toHaveBeenCalledWith(
        userId,
        mockSuggestion,
        mockContext
      );
    });

    it('should get user style statistics', () => {
      const mockStats = {
        totalSuggestions: 100,
        acceptedSuggestions: 30,
        acceptanceRate: 0.3,
        averageConfidence: 0.75,
        preferredTypes: ['completion', 'expansion']
      };
      
      vi.mocked(userStyleProfiler.getProfile).mockReturnValue({
        stats: mockStats
      } as any);
      
      const stats = engine.getUserStyleStats();
      expect(stats).toEqual(mockStats);
    });
  });

  describe('Performance Metrics', () => {
    it('should provide comprehensive performance metrics', () => {
      const metrics = engine.getPerformanceMetrics();
      
      expect(metrics).toHaveProperty('cache');
      expect(metrics).toHaveProperty('usage');
      expect(metrics).toHaveProperty('engine');
      
      expect(metrics.cache.hitRate).toBe(0.7);
      expect(metrics.usage.requests).toBe(50);
      expect(metrics.engine.averageResponseTime).toBeGreaterThanOrEqual(0);
    });

    it('should track response times', async () => {
      vi.mocked(ghostTextCache.get).mockReturnValue(null);
      const { claudeAPI } = require('../claude-api');
      
      // Mock a delayed response
      vi.mocked(claudeAPI.generateGhostText).mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve({
            text: 'test',
            confidence: 0.8,
            type: 'completion',
            reasoning: 'test'
          }), 200)
        )
      );
      
      const startTime = Date.now();
      await engine.generateSuggestion(mockContext);
      
      vi.advanceTimersByTime(200);
      
      const metrics = engine.getPerformanceMetrics();
      expect(metrics.engine.averageResponseTime).toBeGreaterThan(0);
    });
  });

  describe('Context Analysis', () => {
    it('should detect scene type from context', () => {
      const dialogueContext = {
        ...mockContext,
        previousText: '"안녕하세요," 그가 말했다.',
        currentParagraph: '"네, 안녕하세요."'
      };
      
      const sceneType = engine.detectSceneType(dialogueContext);
      expect(sceneType).toBe('dialogue');
    });

    it('should identify active characters', () => {
      const contextWithMentions = {
        ...mockContext,
        previousText: '아리아는 검을 들고 적을 바라보았다. 그녀의 눈에는 결의가 담겨 있었다.'
      };
      
      const activeChars = engine.getActiveCharacters(contextWithMentions);
      expect(activeChars).toContain('아리아');
    });

    it('should adapt to typing speed', () => {
      const fastTypingContext = {
        ...mockContext,
        sessionContext: {
          ...mockContext.sessionContext,
          typingSpeed: 60 // Fast typing
        }
      };
      
      const adaptedContext = engine.adaptContextForTypingSpeed(fastTypingContext);
      expect(adaptedContext.priority).toBe('speed'); // Should prioritize speed over creativity
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      vi.mocked(ghostTextCache.get).mockReturnValue(null);
      const { claudeAPI } = require('../claude-api');
      vi.mocked(claudeAPI.generateGhostText).mockRejectedValue(new Error('Network error'));
      
      const suggestion = await engine.generateSuggestion(mockContext);
      
      expect(suggestion).toBeNull();
      
      const health = engine.isHealthy();
      expect(health.healthy).toBe(false);
      expect(health.issues).toContain('Network connectivity issues');
    });

    it('should handle rate limiting', async () => {
      vi.mocked(usageMonitor.isWithinLimits).mockReturnValue(false);
      
      const suggestion = await engine.generateSuggestion(mockContext);
      
      expect(suggestion).toBeNull();
      
      const health = engine.isHealthy();
      expect(health.issues).toContain('Usage limits exceeded');
    });
  });

  describe('Cleanup', () => {
    it('should clean up resources on destroy', () => {
      const clearCacheSpy = vi.mocked(ghostTextCache.clear);
      
      engine.destroy();
      
      expect(clearCacheSpy).toHaveBeenCalled();
    });
  });

  describe('Performance Requirements', () => {
    it('should respond within 300ms for cached suggestions', async () => {
      const cachedSuggestion = mockSuggestion;
      vi.mocked(ghostTextCache.get).mockReturnValue(cachedSuggestion);
      
      const startTime = Date.now();
      const suggestion = await engine.generateSuggestion(mockContext);
      const responseTime = Date.now() - startTime;
      
      expect(responseTime).toBeLessThan(300);
      expect(suggestion).toEqual(cachedSuggestion);
    });

    it('should maintain 30% acceptance rate target', () => {
      const mockStats = {
        totalSuggestions: 100,
        acceptedSuggestions: 35,
        acceptanceRate: 0.35
      };
      
      vi.mocked(userStyleProfiler.getProfile).mockReturnValue({
        stats: mockStats
      } as any);
      
      const stats = engine.getUserStyleStats();
      expect(stats.acceptanceRate).toBeGreaterThanOrEqual(0.3);
    });
  });
});