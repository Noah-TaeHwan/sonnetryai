import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIChatService } from '../ai-chat-service';

// Mock Supabase
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({
            data: {
              id: 'test-session-id',
              project_id: 'test-project',
              user_id: 'test-user',
              title: 'Test Session',
              mode: 'general',
              context: {},
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            error: null
          }))
        }))
      })),
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => Promise.resolve({
            data: [],
            error: null
          }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({
          error: null
        }))
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({
          error: null
        }))
      }))
    }))
  }
}));

// Mock environment variables
vi.stubEnv('VITE_ANTHROPIC_API_KEY', 'test-api-key');

describe('AIChatService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createChatSession', () => {
    it('should create a new chat session', async () => {
      const session = await AIChatService.createChatSession(
        'test-project',
        'test-user',
        'general',
        'Test Session'
      );

      expect(session).toEqual({
        id: 'test-session-id',
        project_id: 'test-project',
        user_id: 'test-user',
        title: 'Test Session',
        mode: 'general',
        context: {},
        created_at: expect.any(String),
        updated_at: expect.any(String)
      });
    });
  });

  describe('buildContextualPrompt', () => {
    it('should generate actions for insertable content', () => {
      const content = '그는 천천히 문을 열었다. 방 안은 어둠에 싸여 있었다.';
      const context = {
        projectId: 'test-project',
        activeCharacters: [],
        selectedText: undefined
      };

      const actions = (AIChatService as any).generateActions(content, context);
      
      expect(actions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'regenerate',
            label: '다시 생성'
          }),
          expect.objectContaining({
            type: 'insert_text',
            label: '에디터에 삽입'
          })
        ])
      );
    });

    it('should generate replace action when selected text exists', () => {
      const content = '개선된 텍스트입니다.';
      const context = {
        projectId: 'test-project',
        activeCharacters: [],
        selectedText: '원본 텍스트'
      };

      const actions = (AIChatService as any).generateActions(content, context);
      
      expect(actions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'replace_selection',
            label: '선택 영역 대체'
          })
        ])
      );
    });
  });

  describe('isInsertableContent', () => {
    it('should identify narrative content as insertable', () => {
      const narrativeContent = '그는 말했다. "안녕하세요."';
      const result = (AIChatService as any).isInsertableContent(narrativeContent);
      expect(result).toBe(true);
    });

    it('should identify explanatory content as not insertable', () => {
      const explanatoryContent = '이 부분을 개선하려면 다음과 같이 수정하세요.';
      const result = (AIChatService as any).isInsertableContent(explanatoryContent);
      expect(result).toBe(false);
    });
  });

  describe('extractMentionedCharacters', () => {
    it('should extract character names from Korean text', () => {
      const content = '민수는 영희와 함께 학교에 갔다. 철수가 그들을 기다리고 있었다.';
      const characters = (AIChatService as any).extractMentionedCharacters(content);
      
      expect(characters).toEqual(expect.arrayContaining(['민수', '영희', '철수']));
    });

    it('should filter out common words', () => {
      const content = '사람이 여자와 남자를 보았다.';
      const characters = (AIChatService as any).extractMentionedCharacters(content);
      
      expect(characters).toEqual([]);
    });
  });

  describe('estimateTokens', () => {
    it('should estimate token count correctly', () => {
      const text = '안녕하세요. 이것은 테스트 텍스트입니다.';
      const tokens = (AIChatService as any).estimateTokens(text);
      
      // Korean text: roughly 4 characters per token
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThan(text.length);
    });
  });
});