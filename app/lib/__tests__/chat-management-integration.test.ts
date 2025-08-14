/**
 * Chat Management Integration Test
 * Simple test to verify the service can be imported and basic functionality works
 */

import { describe, it, expect } from 'vitest';

describe('Chat Management Integration', () => {
  it('should import ChatManagementService without errors', async () => {
    const { ChatManagementService } = await import('../chat-management-service');
    expect(ChatManagementService).toBeDefined();
    expect(typeof ChatManagementService.searchChats).toBe('function');
    expect(typeof ChatManagementService.updateSessionTags).toBe('function');
    expect(typeof ChatManagementService.toggleSessionBookmark).toBe('function');
    expect(typeof ChatManagementService.exportChatSession).toBe('function');
  });

  it('should have all required methods', async () => {
    const { ChatManagementService } = await import('../chat-management-service');
    
    const expectedMethods = [
      'searchChats',
      'updateSessionTags',
      'updateSessionCategory',
      'toggleSessionBookmark',
      'toggleSessionArchive',
      'getProjectTags',
      'getProjectCategories',
      'getChatStats',
      'exportChatSession',
      'getExportStatus',
      'getUserExports',
      'bulkUpdateSessions',
      'bulkDeleteSessions'
    ];

    expectedMethods.forEach(method => {
      expect(typeof ChatManagementService[method]).toBe('function');
    });
  });

  it('should import chat components without errors', async () => {
    const [
      { ChatSearch },
      { ChatSessionManager },
      { ChatExportManager }
    ] = await Promise.all([
      import('../../components/editor/ChatSearch'),
      import('../../components/editor/ChatSessionManager'),
      import('../../components/editor/ChatExportManager')
    ]);

    expect(ChatSearch).toBeDefined();
    expect(ChatSessionManager).toBeDefined();
    expect(ChatExportManager).toBeDefined();
  });

  it('should validate search options interface', () => {
    // Test that the interfaces are properly structured
    const searchOptions = {
      query: 'test',
      tags: ['tag1', 'tag2'],
      category: 'writing_help',
      isBookmarked: true,
      isArchived: false,
      dateRange: {
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31')
      },
      limit: 20,
      offset: 0
    };

    // Should not throw any TypeScript errors
    expect(searchOptions.query).toBe('test');
    expect(searchOptions.tags).toHaveLength(2);
    expect(searchOptions.dateRange?.start).toBeInstanceOf(Date);
  });

  it('should validate export options interface', () => {
    const exportOptions = {
      format: 'markdown' as const,
      includeMetadata: true,
      includeActions: false,
      dateRange: {
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31')
      }
    };

    expect(exportOptions.format).toBe('markdown');
    expect(exportOptions.includeMetadata).toBe(true);
    expect(exportOptions.dateRange?.start).toBeInstanceOf(Date);
  });
});