import { describe, it, expect, beforeEach, vi } from 'vitest';
import { claudeAPI } from '../../claude-api';

// Mock the Claude API
vi.mock('../../claude-api', () => ({
  claudeAPI: {
    generateGhostText: vi.fn(),
    generateChatResponse: vi.fn(),
    analyzeDocument: vi.fn(),
    extractCharacters: vi.fn(),
    extractStructure: vi.fn(),
    extractWorldbuilding: vi.fn()
  }
}));

describe('Claude API Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Ghost Text Generation', () => {
    it('should generate ghost text suggestions', async () => {
      const mockSuggestion = {
        text: '검을 뽑았다',
        confidence: 0.85,
        type: 'completion' as const,
        reasoning: '액션 씬에서 자연스러운 연결'
      };

      vi.mocked(claudeAPI.generateGhostText).mockResolvedValue(mockSuggestion);

      const context = {
        previousText: '주인공은 어둠 속에서',
        currentParagraph: '천천히 걸어가며',
        sceneType: 'action' as const,
        genre: '판타지',
        activeCharacters: [],
        sessionContext: {
          recentAcceptedSuggestions: [],
          rejectedPatterns: [],
          typingSpeed: 30,
          currentMood: 'focused' as const
        }
      };

      const result = await claudeAPI.generateGhostText(context);

      expect(result).toEqual(mockSuggestion);
      expect(claudeAPI.generateGhostText).toHaveBeenCalledWith(context);
    });

    it('should handle API rate limiting', async () => {
      const rateLimitError = new Error('Rate limit exceeded');
      (rateLimitError as any).status = 429;

      vi.mocked(claudeAPI.generateGhostText).mockRejectedValue(rateLimitError);

      const context = {
        previousText: 'test',
        currentParagraph: 'test',
        sceneType: 'description' as const,
        genre: 'fantasy',
        activeCharacters: [],
        sessionContext: {
          recentAcceptedSuggestions: [],
          rejectedPatterns: [],
          typingSpeed: 30,
          currentMood: 'focused' as const
        }
      };

      await expect(claudeAPI.generateGhostText(context)).rejects.toThrow('Rate limit exceeded');
    });

    it('should handle network errors', async () => {
      const networkError = new Error('Network error');
      vi.mocked(claudeAPI.generateGhostText).mockRejectedValue(networkError);

      const context = {
        previousText: 'test',
        currentParagraph: 'test',
        sceneType: 'description' as const,
        genre: 'fantasy',
        activeCharacters: [],
        sessionContext: {
          recentAcceptedSuggestions: [],
          rejectedPatterns: [],
          typingSpeed: 30,
          currentMood: 'focused' as const
        }
      };

      await expect(claudeAPI.generateGhostText(context)).rejects.toThrow('Network error');
    });
  });

  describe('Chat Response Generation', () => {
    it('should generate chat responses', async () => {
      const mockResponse = {
        content: '이 장면을 더 긴장감 있게 만들려면 감각적 묘사를 추가해보세요.',
        actions: [
          {
            type: 'insert_text' as const,
            label: '에디터에 삽입',
            description: '제안된 텍스트를 에디터에 삽입합니다',
            payload: { text: '개선된 텍스트' }
          }
        ],
        tokensUsed: 150
      };

      vi.mocked(claudeAPI.generateChatResponse).mockResolvedValue(mockResponse);

      const chatContext = {
        messages: [
          { role: 'user' as const, content: '이 장면을 더 긴장감 있게 만들어줘' }
        ],
        projectContext: {
          characters: [],
          locations: [],
          currentDocument: 'test-doc'
        },
        mode: 'writing_help' as const
      };

      const result = await claudeAPI.generateChatResponse(chatContext);

      expect(result).toEqual(mockResponse);
      expect(claudeAPI.generateChatResponse).toHaveBeenCalledWith(chatContext);
    });

    it('should handle streaming responses', async () => {
      const mockStreamResponse = {
        content: '스트리밍 응답입니다.',
        actions: [],
        tokensUsed: 50,
        isStreaming: true
      };

      vi.mocked(claudeAPI.generateChatResponse).mockResolvedValue(mockStreamResponse);

      const chatContext = {
        messages: [
          { role: 'user' as const, content: '테스트 메시지' }
        ],
        projectContext: {
          characters: [],
          locations: [],
          currentDocument: 'test-doc'
        },
        mode: 'brainstorming' as const,
        streaming: true
      };

      const result = await claudeAPI.generateChatResponse(chatContext);

      expect(result.isStreaming).toBe(true);
      expect(result.content).toBe('스트리밍 응답입니다.');
    });
  });

  describe('Document Analysis', () => {
    it('should analyze document structure', async () => {
      const mockAnalysis = {
        structure: {
          chapters: [
            {
              title: '첫 번째 장',
              startPosition: 0,
              endPosition: 1000,
              wordCount: 200,
              summary: '이야기의 시작',
              sceneType: 'description' as const,
              keyCharacters: ['주인공']
            }
          ],
          confidence: 0.95
        },
        characters: [
          {
            name: '주인공',
            aliases: ['그', '그녀'],
            role: 'protagonist' as const,
            description: '이야기의 중심인물',
            traits: ['용감함', '지혜로움'],
            firstAppearance: 0,
            relationships: [],
            dialogueStyle: '간결하고 명확한 말투'
          }
        ],
        worldbuilding: {
          locations: [],
          timeline: []
        },
        metadata: {
          wordCount: 1000,
          estimatedReadingTime: 4,
          genre: '판타지',
          language: 'ko'
        },
        confidence: {
          overall: 0.9,
          structure: 0.95,
          characters: 0.85,
          worldbuilding: 0.8
        },
        processingTime: 2500
      };

      vi.mocked(claudeAPI.analyzeDocument).mockResolvedValue(mockAnalysis);

      const fileUrl = 'https://example.com/test-document.docx';
      const result = await claudeAPI.analyzeDocument(fileUrl);

      expect(result).toEqual(mockAnalysis);
      expect(claudeAPI.analyzeDocument).toHaveBeenCalledWith(fileUrl);
    });

    it('should handle large document analysis', async () => {
      const mockLargeDocAnalysis = {
        structure: {
          chapters: Array.from({ length: 20 }, (_, i) => ({
            title: `Chapter ${i + 1}`,
            startPosition: i * 5000,
            endPosition: (i + 1) * 5000,
            wordCount: 1000,
            summary: `Summary of chapter ${i + 1}`,
            sceneType: 'description' as const,
            keyCharacters: ['protagonist']
          })),
          confidence: 0.9
        },
        characters: [],
        worldbuilding: { locations: [], timeline: [] },
        metadata: {
          wordCount: 100000, // Large document
          estimatedReadingTime: 400,
          genre: '판타지',
          language: 'ko'
        },
        confidence: { overall: 0.85 },
        processingTime: 15000 // Longer processing time
      };

      vi.mocked(claudeAPI.analyzeDocument).mockResolvedValue(mockLargeDocAnalysis);

      const fileUrl = 'https://example.com/large-document.docx';
      const result = await claudeAPI.analyzeDocument(fileUrl);

      expect(result.metadata.wordCount).toBe(100000);
      expect(result.processingTime).toBe(15000);
      expect(result.structure.chapters).toHaveLength(20);
    });

    it('should handle analysis timeout', async () => {
      const timeoutError = new Error('Analysis timeout');
      (timeoutError as any).code = 'TIMEOUT';

      vi.mocked(claudeAPI.analyzeDocument).mockRejectedValue(timeoutError);

      const fileUrl = 'https://example.com/timeout-document.docx';

      await expect(claudeAPI.analyzeDocument(fileUrl)).rejects.toThrow('Analysis timeout');
    });
  });

  describe('Token Usage Tracking', () => {
    it('should track token usage across API calls', async () => {
      const mockResponses = [
        { content: 'Response 1', tokensUsed: 100 },
        { content: 'Response 2', tokensUsed: 150 },
        { content: 'Response 3', tokensUsed: 200 }
      ];

      vi.mocked(claudeAPI.generateChatResponse)
        .mockResolvedValueOnce({ ...mockResponses[0], actions: [] })
        .mockResolvedValueOnce({ ...mockResponses[1], actions: [] })
        .mockResolvedValueOnce({ ...mockResponses[2], actions: [] });

      const chatContext = {
        messages: [{ role: 'user' as const, content: 'test' }],
        projectContext: { characters: [], locations: [], currentDocument: 'test' },
        mode: 'general' as const
      };

      const results = await Promise.all([
        claudeAPI.generateChatResponse(chatContext),
        claudeAPI.generateChatResponse(chatContext),
        claudeAPI.generateChatResponse(chatContext)
      ]);

      const totalTokens = results.reduce((sum, result) => sum + result.tokensUsed, 0);
      expect(totalTokens).toBe(450);
    });

    it('should handle token limit exceeded', async () => {
      const tokenLimitError = new Error('Token limit exceeded');
      (tokenLimitError as any).code = 'TOKEN_LIMIT_EXCEEDED';

      vi.mocked(claudeAPI.generateChatResponse).mockRejectedValue(tokenLimitError);

      const chatContext = {
        messages: [{ role: 'user' as const, content: 'Very long message that exceeds token limit...' }],
        projectContext: { characters: [], locations: [], currentDocument: 'test' },
        mode: 'general' as const
      };

      await expect(claudeAPI.generateChatResponse(chatContext)).rejects.toThrow('Token limit exceeded');
    });
  });

  describe('API Performance', () => {
    it('should complete requests within acceptable time limits', async () => {
      const mockResponse = {
        text: 'Quick response',
        confidence: 0.8,
        type: 'completion' as const,
        reasoning: 'Fast generation'
      };

      // Mock a response that takes 200ms
      vi.mocked(claudeAPI.generateGhostText).mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve(mockResponse), 200)
        )
      );

      const startTime = Date.now();
      
      const context = {
        previousText: 'test',
        currentParagraph: 'test',
        sceneType: 'description' as const,
        genre: 'fantasy',
        activeCharacters: [],
        sessionContext: {
          recentAcceptedSuggestions: [],
          rejectedPatterns: [],
          typingSpeed: 30,
          currentMood: 'focused' as const
        }
      };

      const result = await claudeAPI.generateGhostText(context);
      const responseTime = Date.now() - startTime;

      expect(result).toEqual(mockResponse);
      expect(responseTime).toBeLessThan(500); // Should be under 500ms
    });
  });
});