import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIResponseQualityManager, type ResponseQualitySettings } from '../ai-response-quality-manager';
import type { ChatContext } from '../ai-chat-service';

// Mock Supabase
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn(() => ({ select: vi.fn(() => ({ single: vi.fn() })) })),
      select: vi.fn(() => ({ eq: vi.fn(() => ({ single: vi.fn() })) })),
      upsert: vi.fn()
    }))
  }
}));

describe('AIResponseQualityManager', () => {
  let mockContext: ChatContext;
  let mockSettings: ResponseQualitySettings;

  beforeEach(() => {
    mockContext = {
      projectId: 'test-project',
      activeCharacters: [
        {
          id: 'char1',
          name: '김철수',
          role: 'protagonist',
          description: '주인공',
          traits: ['용감한', '성실한'],
          dialogue_style: '정중한 말투'
        }
      ],
      sceneType: 'dialogue'
    } as ChatContext;

    mockSettings = {
      length: 'detailed',
      creativity: 'balanced',
      genre: 'fantasy',
      userPreferences: {
        formalityLevel: 'professional',
        includeExamples: true,
        includeExplanations: true,
        preferActionableAdvice: true
      }
    };
  });

  describe('buildKoreanWritingPrompt', () => {
    it('should build Korean writing prompt with proper characteristics', () => {
      const prompt = AIResponseQualityManager.buildKoreanWritingPrompt();
      
      expect(prompt).toContain('한국어 창작 전문가');
      expect(prompt).toContain('높임법과 존댓말');
      expect(prompt).toContain('한국 문화와 정서');
      expect(prompt).toContain('웹소설과 전통 문학');
      expect(prompt).toContain('의성어, 의태어');
    });
  });

  describe('buildGenrePrompt', () => {
    it('should build fantasy genre prompt', () => {
      const prompt = AIResponseQualityManager.buildGenrePrompt('fantasy');
      
      expect(prompt).toContain('판타지 장르 특성');
      expect(prompt).toContain('마법 시스템');
      expect(prompt).toContain('세계관 설정');
      expect(prompt).toContain('캐릭터의 능력과 한계');
    });

    it('should build romance genre prompt', () => {
      const prompt = AIResponseQualityManager.buildGenrePrompt('romance');
      
      expect(prompt).toContain('로맨스 장르 특성');
      expect(prompt).toContain('감정 발전의 자연스러움');
      expect(prompt).toContain('로맨틱한 긴장감');
      expect(prompt).toContain('감정 이입');
    });

    it('should fallback to general for unknown genre', () => {
      const prompt = AIResponseQualityManager.buildGenrePrompt('unknown' as any);
      
      expect(prompt).toContain('일반적인 창작 특성');
      expect(prompt).toContain('독자의 흥미와 몰입도');
    });
  });

  describe('buildLengthPrompt', () => {
    it('should build brief length prompt', () => {
      const prompt = AIResponseQualityManager.buildLengthPrompt('brief');
      
      expect(prompt).toContain('간단명료 (100-200자)');
      expect(prompt).toContain('핵심 포인트만 간결하게');
      expect(prompt).toContain('즉시 실행 가능한 조언');
    });

    it('should build detailed length prompt', () => {
      const prompt = AIResponseQualityManager.buildLengthPrompt('detailed');
      
      expect(prompt).toContain('상세 설명 (300-600자)');
      expect(prompt).toContain('구체적인 예시와 설명');
      expect(prompt).toContain('단계별 실행 방안');
    });

    it('should build comprehensive length prompt', () => {
      const prompt = AIResponseQualityManager.buildLengthPrompt('comprehensive');
      
      expect(prompt).toContain('매우 상세 (600자 이상)');
      expect(prompt).toContain('포괄적이고 심층적인 분석');
      expect(prompt).toContain('다양한 관점과 대안');
    });
  });

  describe('buildCreativityPrompt', () => {
    it('should build conservative creativity prompt', () => {
      const prompt = AIResponseQualityManager.buildCreativityPrompt('conservative');
      
      expect(prompt).toContain('보수적 접근');
      expect(prompt).toContain('검증된 방법');
      expect(prompt).toContain('안전하고 확실한 조언');
      expect(prompt).toContain('위험 요소 최소화');
    });

    it('should build balanced creativity prompt', () => {
      const prompt = AIResponseQualityManager.buildCreativityPrompt('balanced');
      
      expect(prompt).toContain('균형잡힌 접근');
      expect(prompt).toContain('전통적 방법과 새로운 아이디어');
      expect(prompt).toContain('적절한 도전과 안정성');
    });

    it('should build creative creativity prompt', () => {
      const prompt = AIResponseQualityManager.buildCreativityPrompt('creative');
      
      expect(prompt).toContain('창의적 접근');
      expect(prompt).toContain('혁신적이고 독창적');
      expect(prompt).toContain('기존 관습에서 벗어난');
      expect(prompt).toContain('예상을 뒤엎는');
    });
  });

  describe('buildQualityPrompt', () => {
    it('should build comprehensive quality prompt', () => {
      const prompt = AIResponseQualityManager.buildQualityPrompt(
        mockSettings,
        mockContext,
        'writing_help'
      );
      
      // Should include Korean writing characteristics
      expect(prompt).toContain('한국어 창작 전문가');
      
      // Should include genre specialization
      expect(prompt).toContain('판타지 장르 특성');
      
      // Should include length settings
      expect(prompt).toContain('상세 설명 (300-600자)');
      
      // Should include creativity level
      expect(prompt).toContain('균형잡힌 접근');
      
      // Should include user preferences
      expect(prompt).toContain('전문적이고 정중한 톤');
      expect(prompt).toContain('구체적인 예시와 샘플 텍스트 포함');
      
      // Should include mode-specific instructions
      expect(prompt).toContain('글쓰기 지원 모드 특별 지침');
      expect(prompt).toContain('선택된 텍스트가 있다면');
    });

    it('should handle different modes correctly', () => {
      const brainstormingPrompt = AIResponseQualityManager.buildQualityPrompt(
        mockSettings,
        mockContext,
        'brainstorming'
      );
      
      expect(brainstormingPrompt).toContain('브레인스토밍 모드 특별 지침');
      expect(brainstormingPrompt).toContain('다양한 아이디어 옵션 제시');
      
      const researchPrompt = AIResponseQualityManager.buildQualityPrompt(
        mockSettings,
        mockContext,
        'research'
      );
      
      expect(researchPrompt).toContain('연구 모드 특별 지침');
      expect(researchPrompt).toContain('설정의 논리적 일관성 검증');
    });
  });

  describe('getDefaultSettings', () => {
    it('should return proper default settings', () => {
      const defaults = AIResponseQualityManager.getDefaultSettings();
      
      expect(defaults.length).toBe('detailed');
      expect(defaults.creativity).toBe('balanced');
      expect(defaults.genre).toBe('general');
      expect(defaults.userPreferences?.formalityLevel).toBe('professional');
      expect(defaults.userPreferences?.includeExamples).toBe(true);
      expect(defaults.userPreferences?.includeExplanations).toBe(true);
      expect(defaults.userPreferences?.preferActionableAdvice).toBe(true);
    });
  });

  describe('saveFeedback', () => {
    it('should save feedback data', async () => {
      const feedbackData = {
        messageId: 'msg-1',
        sessionId: 'session-1',
        rating: 'positive' as const,
        feedback: 'Great response!',
        timestamp: new Date(),
        context: {
          mode: 'writing_help',
          settings: mockSettings,
          messageLength: 150,
          responseTime: 800
        }
      };

      // Should not throw
      await expect(AIResponseQualityManager.saveFeedback(feedbackData)).resolves.toBeUndefined();
    });
  });

  describe('analyzeFeedbackTrends', () => {
    it('should analyze feedback trends', async () => {
      const trends = await AIResponseQualityManager.analyzeFeedbackTrends('session-1');
      
      expect(trends).toHaveProperty('positiveRate');
      expect(trends).toHaveProperty('commonIssues');
      expect(trends).toHaveProperty('recommendations');
      expect(Array.isArray(trends.commonIssues)).toBe(true);
      expect(Array.isArray(trends.recommendations)).toBe(true);
    });
  });
});