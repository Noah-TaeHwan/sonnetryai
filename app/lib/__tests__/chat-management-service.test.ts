/**
 * Chat Management Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock Supabase before importing the service
const mockSupabase = {
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        order: vi.fn(() => ({
          range: vi.fn(() => Promise.resolve({ data: [], error: null }))
        })),
        not: vi.fn(() => Promise.resolve({ data: [], error: null })),
        overlaps: vi.fn(() => ({
          order: vi.fn(() => ({
            range: vi.fn(() => Promise.resolve({ data: [], error: null }))
          }))
        }))
      })),
      or: vi.fn(() => ({
        order: vi.fn(() => ({
          range: vi.fn(() => Promise.resolve({ data: [], error: null }))
        }))
      }))
    })),
    update: vi.fn(() => ({
      eq: vi.fn(() => Promise.resolve({ error: null }))
    })),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn(() => Promise.resolve({ 
          data: { 
            id: 'test-export-id',
            session_id: 'test-session-id',
            user_id: 'test-user-id',
            export_type: 'markdown',
            status: 'pending'
          }, 
          error: null 
        }))
      }))
    })),
    delete: vi.fn(() => ({
      eq: vi.fn(() => Promise.resolve({ error: null })),
      in: vi.fn(() => Promise.resolve({ error: null }))
    }))
  }))
};

vi.mock('../supabase', () => ({
  supabase: mockSupabase
}));

// Import after mocking
import { ChatManagementService } from '../chat-management-service';

describe('ChatManagementService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('searchChats', () => {
    it('should search chat sessions and messages', async () => {
      const mockSessions = [
        {
          id: 'session-1',
          title: 'Test Session',
          mode: 'general',
          tags: ['test'],
          is_bookmarked: false,
          is_archived: false
        }
      ];

      const mockMessages = [
        {
          id: 'message-1',
          content: 'Test message',
          role: 'user',
          chat_sessions: { title: 'Test Session' }
        }
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              or: vi.fn(() => ({
                order: vi.fn(() => ({
                  range: vi.fn(() => Promise.resolve({ 
                    data: mockSessions, 
                    error: null 
                  }))
                }))
              }))
            }))
          }))
        }))
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              or: vi.fn(() => ({
                order: vi.fn(() => ({
                  range: vi.fn(() => Promise.resolve({ 
                    data: mockMessages, 
                    error: null 
                  }))
                }))
              }))
            }))
          }))
        }))
      });

      const result = await ChatManagementService.searchChats(
        'project-id',
        'user-id',
        { query: 'test' }
      );

      expect(result.sessions).toHaveLength(1);
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0].session_title).toBe('Test Session');
    });

    it('should handle search errors gracefully', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              or: vi.fn(() => ({
                order: vi.fn(() => ({
                  range: vi.fn(() => Promise.resolve({ 
                    data: null, 
                    error: { message: 'Search failed' }
                  }))
                }))
              }))
            }))
          }))
        }))
      });

      await expect(
        ChatManagementService.searchChats('project-id', 'user-id', { query: 'test' })
      ).rejects.toThrow('Failed to search sessions: Search failed');
    });
  });

  describe('updateSessionTags', () => {
    it('should update session tags', async () => {
      await ChatManagementService.updateSessionTags('session-id', ['tag1', 'tag2']);

      expect(mockSupabase.from).toHaveBeenCalledWith('chat_sessions');
      expect(mockSupabase.from().update).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ['tag1', 'tag2']
        })
      );
    });

    it('should handle update errors', async () => {
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ 
            error: { message: 'Update failed' }
          }))
        }))
      });

      await expect(
        ChatManagementService.updateSessionTags('session-id', ['tag1'])
      ).rejects.toThrow('Failed to update session tags: Update failed');
    });
  });

  describe('toggleSessionBookmark', () => {
    it('should toggle session bookmark status', async () => {
      await ChatManagementService.toggleSessionBookmark('session-id', true);

      expect(mockSupabase.from).toHaveBeenCalledWith('chat_sessions');
      expect(mockSupabase.from().update).toHaveBeenCalledWith(
        expect.objectContaining({
          is_bookmarked: true
        })
      );
    });
  });

  describe('toggleSessionArchive', () => {
    it('should archive a session', async () => {
      await ChatManagementService.toggleSessionArchive('session-id', true);

      expect(mockSupabase.from().update).toHaveBeenCalledWith(
        expect.objectContaining({
          is_archived: true,
          archived_at: expect.any(String)
        })
      );
    });

    it('should unarchive a session', async () => {
      await ChatManagementService.toggleSessionArchive('session-id', false);

      expect(mockSupabase.from().update).toHaveBeenCalledWith(
        expect.objectContaining({
          is_archived: false,
          archived_at: null
        })
      );
    });
  });

  describe('getProjectTags', () => {
    it('should return unique tags from project sessions', async () => {
      const mockData = [
        { tags: ['tag1', 'tag2'] },
        { tags: ['tag2', 'tag3'] },
        { tags: ['tag1'] }
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              not: vi.fn(() => Promise.resolve({ 
                data: mockData, 
                error: null 
              }))
            }))
          }))
        }))
      });

      const tags = await ChatManagementService.getProjectTags('project-id', 'user-id');

      expect(tags).toEqual(['tag1', 'tag2', 'tag3']);
    });
  });

  describe('exportChatSession', () => {
    it('should create an export record', async () => {
      const result = await ChatManagementService.exportChatSession(
        'session-id',
        'user-id',
        { format: 'markdown' }
      );

      expect(result.id).toBe('test-export-id');
      expect(result.export_type).toBe('markdown');
      expect(result.status).toBe('pending');
    });

    it('should handle export creation errors', async () => {
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ 
              data: null, 
              error: { message: 'Export creation failed' }
            }))
          }))
        }))
      });

      await expect(
        ChatManagementService.exportChatSession(
          'session-id',
          'user-id',
          { format: 'markdown' }
        )
      ).rejects.toThrow('Failed to create export record: Export creation failed');
    });
  });

  describe('getChatStats', () => {
    it('should calculate chat statistics', async () => {
      const mockSessions = [
        { 
          category: 'writing_help', 
          tags: ['tag1', 'tag2'], 
          is_bookmarked: true, 
          is_archived: false,
          created_at: '2024-01-01T00:00:00Z'
        },
        { 
          category: 'brainstorming', 
          tags: ['tag1'], 
          is_bookmarked: false, 
          is_archived: true,
          created_at: '2024-01-02T00:00:00Z'
        }
      ];

      const mockMessages = [
        { created_at: '2024-01-01T00:00:00Z', chat_sessions: {} },
        { created_at: '2024-01-02T00:00:00Z', chat_sessions: {} }
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ 
              data: mockSessions, 
              error: null 
            }))
          }))
        }))
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ 
              data: mockMessages, 
              error: null 
            }))
          }))
        }))
      });

      const stats = await ChatManagementService.getChatStats('project-id', 'user-id');

      expect(stats.totalSessions).toBe(2);
      expect(stats.totalMessages).toBe(2);
      expect(stats.bookmarkedSessions).toBe(1);
      expect(stats.archivedSessions).toBe(1);
      expect(stats.sessionsByCategory).toEqual({
        writing_help: 1,
        brainstorming: 1
      });
      expect(stats.sessionsByTag).toEqual({
        tag1: 2,
        tag2: 1
      });
    });
  });

  describe('bulkUpdateSessions', () => {
    it('should update multiple sessions', async () => {
      await ChatManagementService.bulkUpdateSessions(
        ['session-1', 'session-2'],
        { is_bookmarked: true, tags: ['bulk-tag'] }
      );

      expect(mockSupabase.from().update).toHaveBeenCalledWith(
        expect.objectContaining({
          is_bookmarked: true,
          tags: ['bulk-tag']
        })
      );
    });
  });

  describe('bulkDeleteSessions', () => {
    it('should delete multiple sessions and their messages', async () => {
      await ChatManagementService.bulkDeleteSessions(['session-1', 'session-2']);

      // Should delete messages first
      expect(mockSupabase.from).toHaveBeenCalledWith('chat_messages');
      expect(mockSupabase.from().delete).toHaveBeenCalled();

      // Then delete sessions
      expect(mockSupabase.from).toHaveBeenCalledWith('chat_sessions');
      expect(mockSupabase.from().delete).toHaveBeenCalled();
    });
  });
});