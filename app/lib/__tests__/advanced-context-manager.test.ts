/**
 * Tests for Advanced Context Manager
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { AdvancedContextManager } from '../advanced-context-manager';
import type { 
  ProjectContextSnapshot, 
  ContextualMessage, 
  DocumentEditContext,
  ChatMessageWithActions 
} from '../advanced-context-manager';

// Mock Supabase
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ 
            data: mockProject, 
            error: null 
          })),
          order: vi.fn(() => ({
            limit: vi.fn(() => Promise.resolve({ 
              data: mockMessages, 
              error: null 
            }))
          }))
        }))
      }))
    })),
    channel: vi.fn(() => ({
      on: vi.fn(() => ({
        on: vi.fn(() => ({
          on: vi.fn(() => ({
            on: vi.fn(() => ({
              subscribe: vi.fn()
            }))
          }))
        }))
      }))
    })),
    removeChannel: vi.fn()
  }
}));

const mockProject = {
  id: 'project-1',
  title: 'Test Project',
  genre: 'fantasy',
  project_type: 'novel',
  current_word_count: 5000,
  target_word_count: 50000,
  description: 'A test project'
};

const mockCharacters = [
  {
    id: 'char-1',
    name: 'Alice',
    role: 'protagonist',
    description: 'Main character',
    traits: ['brave', 'curious'],
    dialogue_style: 'direct'
  }
];

const mockLocations = [
  {
    id: 'loc-1',
    name: 'Forest',
    description: 'Dark forest',
    location_type: 'outdoor'
  }
];

const mockDocuments = [
  {
    id: 'doc-1',
    title: 'Chapter 1',
    document_type: 'chapter',
    word_count: 1000
  }
];

const mockMessages = [
  {
    id: 'msg-1',
    session_id: 'session-1',
    role: 'user',
    content: 'Hello, can you help me with my story?',
    context: { projectId: 'project-1' },
    actions: [],
    metadata: {},
    created_at: new Date().toISOString()
  },
  {
    id: 'msg-2',
    session_id: 'session-1',
    role: 'assistant',
    content: 'Of course! I\'d be happy to help with your story.',
    context: { projectId: 'project-1' },
    actions: [],
    metadata: {},
    created_at: new Date().toISOString()
  }
];

describe('AdvancedContextManager', () => {
  let contextManager: AdvancedContextManager;

  beforeEach(() => {
    contextManager = AdvancedContextManager.getInstance();
    vi.clearAllMocks();
  });

  afterEach(() => {
    contextManager.dispose();
  });

  describe('Session Initialization', () => {
    it('should initialize session with project context', async () => {
      // Mock the supabase responses
      const mockSupabase = await import('../supabase');
      (mockSupabase.supabase.from as Mock).mockImplementation((table: string) => {
        const mockChain = {
          select: vi.fn(() => mockChain),
          eq: vi.fn(() => mockChain),
          order: vi.fn(() => mockChain),
          limit: vi.fn(() => mockChain),
          single: vi.fn(() => {
            if (table === 'projects') {
              return Promise.resolve({ data: mockProject, error: null });
            }
            return Promise.resolve({ data: [], error: null });
          })
        };
        
        // For messages table
        if (table === 'chat_messages') {
          mockChain.limit = vi.fn(() => Promise.resolve({ data: mockMessages, error: null }));
        }
        
        // For other tables
        mockChain.eq = vi.fn(() => {
          if (table === 'characters') {
            return Promise.resolve({ data: mockCharacters, error: null });
          }
          if (table === 'locations') {
            return Promise.resolve({ data: mockLocations, error: null });
          }
          if (table === 'documents') {
            return { 
              order: vi.fn(() => Promise.resolve({ data: mockDocuments, error: null }))
            };
          }
          return Promise.resolve({ data: [], error: null });
        });
        
        return mockChain;
      });

      await contextManager.initializeSession('session-1', 'project-1');

      const projectContext = contextManager.getProjectContext('project-1');
      expect(projectContext).toBeTruthy();
      expect(projectContext?.project.title).toBe('Test Project');
    });

    it('should load conversation history with token optimization', async () => {
      const mockSupabase = await import('../supabase');
      (mockSupabase.supabase.from as Mock).mockImplementation(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => Promise.resolve({ data: mockMessages, error: null }))
            }))
          }))
        }))
      }));

      await contextManager.initializeSession('session-1', 'project-1');

      const history = contextManager.getConversationHistory('session-1');
      expect(history).toHaveLength(2);
      expect(history[0].content).toBe('Hello, can you help me with my story?');
    });
  });

  describe('Document Context Management', () => {
    beforeEach(async () => {
      await contextManager.initializeSession('session-1', 'project-1');
    });

    it('should update document context with debouncing', (done) => {
      const content = 'This is a test document content.';
      const cursorPosition = 10;
      const selectedText = 'test';

      contextManager.updateDocumentContext(
        'session-1',
        'doc-1',
        content,
        cursorPosition,
        selectedText,
        100 // Short debounce for testing
      );

      // Check that context is not immediately available
      let docContext = contextManager.getDocumentContext('session-1', 'doc-1');
      expect(docContext).toBeNull();

      // Wait for debounce
      setTimeout(() => {
        docContext = contextManager.getDocumentContext('session-1', 'doc-1');
        expect(docContext).toBeTruthy();
        expect(docContext?.content).toBe(content);
        expect(docContext?.cursorPosition).toBe(cursorPosition);
        expect(docContext?.selectedText).toBe(selectedText);
        done();
      }, 150);
    });

    it('should cancel previous debounced updates', (done) => {
      const content1 = 'First content';
      const content2 = 'Second content';

      // First update
      contextManager.updateDocumentContext('session-1', 'doc-1', content1, 0, undefined, 100);
      
      // Second update should cancel the first
      setTimeout(() => {
        contextManager.updateDocumentContext('session-1', 'doc-1', content2, 0, undefined, 100);
      }, 50);

      // Check final result
      setTimeout(() => {
        const docContext = contextManager.getDocumentContext('session-1', 'doc-1');
        expect(docContext?.content).toBe(content2);
        done();
      }, 200);
    });
  });

  describe('Context Optimization', () => {
    beforeEach(async () => {
      await contextManager.initializeSession('session-1', 'project-1');
    });

    it('should optimize context for token limits', () => {
      // Add some messages to history
      const longMessage: ChatMessageWithActions = {
        id: 'msg-long',
        session_id: 'session-1',
        role: 'user',
        content: 'This is a very long message that should be compressed or truncated when optimizing for token limits. '.repeat(20),
        context: {},
        actions: [],
        metadata: {},
        created_at: new Date().toISOString()
      };

      contextManager.addMessageToHistory('session-1', longMessage, {});

      const optimizedContext = contextManager.getOptimizedContext('session-1', 'project-1', {
        maxContextTokens: 1000,
        maxHistoryMessages: 5,
        prioritizeRecentMessages: true
      });

      expect(optimizedContext.totalTokens).toBeLessThanOrEqual(1000);
      expect(optimizedContext.conversationHistory.length).toBeLessThanOrEqual(5);
    });

    it('should prioritize recent messages when optimizing', () => {
      // Add multiple messages
      for (let i = 0; i < 15; i++) {
        const message: ChatMessageWithActions = {
          id: `msg-${i}`,
          session_id: 'session-1',
          role: i % 2 === 0 ? 'user' : 'assistant',
          content: `Message ${i}`,
          context: {},
          actions: [],
          metadata: {},
          created_at: new Date(Date.now() + i * 1000).toISOString()
        };
        contextManager.addMessageToHistory('session-1', message, {});
      }

      const optimizedContext = contextManager.getOptimizedContext('session-1', 'project-1', {
        maxHistoryMessages: 5,
        prioritizeRecentMessages: true
      });

      expect(optimizedContext.conversationHistory.length).toBeLessThanOrEqual(5);
      
      // Check that the most recent messages are included
      const lastMessage = optimizedContext.conversationHistory[optimizedContext.conversationHistory.length - 1];
      expect(lastMessage.content).toContain('Message 14');
    });
  });

  describe('Memory Management', () => {
    beforeEach(async () => {
      await contextManager.initializeSession('session-1', 'project-1');
    });

    it('should provide memory usage statistics', () => {
      const stats = contextManager.getMemoryStats();
      
      expect(stats).toHaveProperty('cachedProjects');
      expect(stats).toHaveProperty('totalMessages');
      expect(stats).toHaveProperty('documentContexts');
      expect(stats).toHaveProperty('pendingUpdates');
      
      expect(typeof stats.cachedProjects).toBe('number');
      expect(typeof stats.totalMessages).toBe('number');
    });

    it('should cleanup session resources', () => {
      // Add some data
      contextManager.updateDocumentContext('session-1', 'doc-1', 'content', 0);
      
      const message: ChatMessageWithActions = {
        id: 'msg-cleanup',
        session_id: 'session-1',
        role: 'user',
        content: 'Test message',
        context: {},
        actions: [],
        metadata: {},
        created_at: new Date().toISOString()
      };
      contextManager.addMessageToHistory('session-1', message, {});

      // Verify data exists
      expect(contextManager.getConversationHistory('session-1').length).toBeGreaterThan(0);

      // Cleanup
      contextManager.cleanupSession('session-1');

      // Verify cleanup
      expect(contextManager.getConversationHistory('session-1').length).toBe(0);
    });
  });

  describe('Token Estimation', () => {
    it('should estimate tokens correctly', () => {
      const contextManager = AdvancedContextManager.getInstance();
      
      // Access private method through type assertion for testing
      const estimateTokens = (contextManager as any).estimateTokens;
      
      expect(estimateTokens('Hello world')).toBeGreaterThan(0);
      expect(estimateTokens('A longer text with more words')).toBeGreaterThan(estimateTokens('Short'));
      expect(estimateTokens('')).toBe(0);
    });

    it('should count words correctly', () => {
      const contextManager = AdvancedContextManager.getInstance();
      
      // Access private method through type assertion for testing
      const countWords = (contextManager as any).countWords;
      
      expect(countWords('Hello world')).toBe(2);
      expect(countWords('One two three four five')).toBe(5);
      expect(countWords('')).toBe(0);
      expect(countWords('   ')).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      const mockSupabase = await import('../supabase');
      (mockSupabase.supabase.from as Mock).mockImplementation(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ 
              data: null, 
              error: { message: 'Database error' } 
            }))
          }))
        }))
      }));

      await expect(contextManager.initializeSession('session-1', 'project-1'))
        .rejects.toThrow('Failed to load project');
    });

    it('should handle missing project gracefully', async () => {
      const mockSupabase = await import('../supabase');
      (mockSupabase.supabase.from as Mock).mockImplementation(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ 
              data: null, 
              error: null 
            }))
          }))
        }))
      }));

      const projectContext = contextManager.getProjectContext('nonexistent-project');
      expect(projectContext).toBeNull();
    });
  });
});