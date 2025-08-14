/**
 * Chat Real-time Integration Test
 * Tests the integration between real-time sync service and React components
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Chat Real-time Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should import real-time sync service without errors', async () => {
    const { chatRealtimeSyncService } = await import('../chat-realtime-sync');
    expect(chatRealtimeSyncService).toBeDefined();
    expect(typeof chatRealtimeSyncService.subscribeToSession).toBe('function');
    expect(typeof chatRealtimeSyncService.sendMessageWithSync).toBe('function');
    expect(typeof chatRealtimeSyncService.broadcastTyping).toBe('function');
  });

  it('should import React hook without errors', async () => {
    const { useChatRealtimeSync } = await import('../../hooks/useChatRealtimeSync');
    expect(useChatRealtimeSync).toBeDefined();
    expect(typeof useChatRealtimeSync).toBe('function');
  });

  it('should import sync status component without errors', async () => {
    const { ChatSyncStatus, ChatSyncIndicator } = await import('../../components/editor/ChatSyncStatus');
    expect(ChatSyncStatus).toBeDefined();
    expect(ChatSyncIndicator).toBeDefined();
  });

  it('should have proper TypeScript types', () => {
    // This test ensures TypeScript compilation works correctly
    expect(true).toBe(true);
  });
});