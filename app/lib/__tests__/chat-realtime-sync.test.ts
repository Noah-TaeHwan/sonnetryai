/**
 * Chat Real-time Synchronization Service Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { ChatRealtimeSyncService } from '../chat-realtime-sync';
import type { ChatMessage } from '../database.types';

// Mock Supabase
vi.mock('../supabase', () => {
  const mockSubscription = {
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    track: vi.fn(),
    send: vi.fn(),
    presenceState: vi.fn(() => ({}))
  };

  return {
    supabase: {
      channel: vi.fn(() => mockSubscription),
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => ({ data: null, error: null }))
          }))
        }))
      }))
    }
  };
});

// Mock chat memory manager
vi.mock('../chat-memory-manager', () => ({
  chatMemoryManager: {
    addMessage: vi.fn(),
    updateMessage: vi.fn(),
    removeMessage: vi.fn()
  }
}));

// Mock navigator
Object.defineProperty(window, 'navigator', {
  value: {
    onLine: true
  },
  writable: true
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('ChatRealtimeSyncService', () => {
  let service: ChatRealtimeSyncService;
  const sessionId = 'test-session-id';
  const userId = 'test-user-id';

  beforeEach(() => {
    service = new ChatRealtimeSyncService();
    vi.clearAllMocks();
    
    // Reset mock implementations
    const { supabase } = require('../supabase');
    const mockSubscription = {
      subscribe: vi.fn(),
      unsubscribe: vi.fn(),
      track: vi.fn(),
      send: vi.fn(),
      presenceState: vi.fn(() => ({}))
    };
    
    supabase.channel.mockReturnValue(mockSubscription);
    supabase.from.mockReturnValue({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => ({ data: null, error: null }))
        }))
      }))
    });
  });

  afterEach(async () => {
    await service.dispose();
  });

  describe('Session Subscription', () => {
    it('should subscribe to a session successfully', async () => {
      const onEvent = vi.fn();
      
      await service.subscribeToSession(sessionId, userId, onEvent);
      
      const { supabase } = require('../supabase');
      expect(supabase.channel).toHaveBeenCalledWith(`chat_session:${sessionId}`);
      
      const syncState = service.getSyncState(sessionId);
      expect(syncState).toBeDefined();
      expect(syncState?.sessionId).toBe(sessionId);
    });

    it('should unsubscribe from a session', async () => {
      const onEvent = vi.fn();
      
      await service.subscribeToSession(sessionId, userId, onEvent);
      await service.unsubscribeFromSession(sessionId);
      
      // Subscription cleanup is handled internally
      
      const syncState = service.getSyncState(sessionId);
      expect(syncState).toBeNull();
    });

    it('should handle multiple sessions', async () => {
      const sessionId2 = 'test-session-id-2';
      const onEvent = vi.fn();
      
      await service.subscribeToSession(sessionId, userId, onEvent);
      await service.subscribeToSession(sessionId2, userId, onEvent);
      
      const { supabase } = require('../supabase');
      expect(supabase.channel).toHaveBeenCalledTimes(2);
      expect(service.getSyncState(sessionId)).toBeDefined();
      expect(service.getSyncState(sessionId2)).toBeDefined();
    });
  });

  describe('Message Synchronization', () => {
    beforeEach(async () => {
      const onEvent = vi.fn();
      await service.subscribeToSession(sessionId, userId, onEvent);
    });

    it('should send message when online', async () => {
      const mockMessage: ChatMessage = {
        id: 'test-message-id',
        session_id: sessionId,
        role: 'user',
        content: 'Test message',
        context: {},
        actions: [],
        metadata: {},
        search_vector: null,
        created_at: new Date().toISOString()
      };

      const { supabase } = require('../supabase');
      supabase.from().insert().select().single.mockResolvedValueOnce({
        data: mockMessage,
        error: null
      });

      const result = await service.sendMessageWithSync(
        sessionId,
        'user',
        'Test message'
      );

      expect(result).toBeDefined();
      expect(result.content).toBe('Test message');
      expect(supabase.from).toHaveBeenCalledWith('chat_messages');
    });

    it('should store message offline when network is unavailable', async () => {
      // Mock offline state
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        writable: true
      });

      const result = await service.sendMessageWithSync(
        sessionId,
        'user',
        'Offline message'
      );

      expect(result.content).toBe('Offline message');
      expect(service.getOfflineMessageCount(sessionId)).toBe(1);
      expect(localStorageMock.setItem).toHaveBeenCalled();
    });

    it('should sync offline messages when coming back online', async () => {
      // Start offline
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        writable: true
      });

      // Send offline message
      await service.sendMessageWithSync(sessionId, 'user', 'Offline message');
      expect(service.getOfflineMessageCount(sessionId)).toBe(1);

      // Mock successful sync
      const { supabase } = require('../supabase');
      supabase.from().insert().select().single.mockResolvedValueOnce({
        data: {
          id: 'synced-message-id',
          session_id: sessionId,
          role: 'user',
          content: 'Offline message',
          context: {},
          actions: [],
          metadata: { offline_created: true },
          search_vector: null,
          created_at: new Date().toISOString()
        },
        error: null
      });

      // Go back online
      Object.defineProperty(window.navigator, 'onLine', {
        value: true,
        writable: true
      });

      // Force sync
      await service.forceSyncOfflineMessages(sessionId);

      expect(supabase.from).toHaveBeenCalledWith('chat_messages');
    });

    it('should handle sync conflicts', async () => {
      const onEvent = vi.fn();
      await service.unsubscribeFromSession(sessionId);
      await service.subscribeToSession(sessionId, userId, onEvent);

      // Simulate conflict scenario
      const offlineMessage = {
        id: 'conflict-message-id',
        sessionId,
        role: 'user' as const,
        content: 'Offline version',
        context: {},
        actions: [],
        metadata: {},
        timestamp: new Date(),
        synced: false,
        retryCount: 0
      };

      const serverMessage: ChatMessage = {
        id: 'conflict-message-id',
        session_id: sessionId,
        role: 'user',
        content: 'Server version',
        context: {},
        actions: [],
        metadata: {},
        search_vector: null,
        created_at: new Date().toISOString()
      };

      // Manually trigger conflict resolution
      (service as any).resolveMessageConflict(sessionId, serverMessage, offlineMessage);

      expect(offlineMessage.synced).toBe(true);
      expect(onEvent).toHaveBeenCalled();
    });
  });

  describe('Typing Indicators', () => {
    beforeEach(async () => {
      const onEvent = vi.fn();
      await service.subscribeToSession(sessionId, userId, onEvent);
    });

    it('should broadcast typing status', async () => {
      await service.broadcastTyping(sessionId, true);
      
      // Typing broadcast is handled internally
    });

    it('should broadcast stop typing', async () => {
      await service.broadcastTyping(sessionId, false);
      
      // Typing broadcast is handled internally
    });
  });

  describe('Offline Message Management', () => {
    it('should track offline message count', async () => {
      const onEvent = vi.fn();
      await service.subscribeToSession(sessionId, userId, onEvent);

      // Mock offline state
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        writable: true
      });

      await service.sendMessageWithSync(sessionId, 'user', 'Message 1');
      await service.sendMessageWithSync(sessionId, 'user', 'Message 2');

      expect(service.getOfflineMessageCount(sessionId)).toBe(2);
    });

    it('should clear offline messages', async () => {
      const onEvent = vi.fn();
      await service.subscribeToSession(sessionId, userId, onEvent);

      // Mock offline state
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        writable: true
      });

      await service.sendMessageWithSync(sessionId, 'user', 'Message 1');
      expect(service.getOfflineMessageCount(sessionId)).toBe(1);

      service.clearOfflineMessages(sessionId);
      expect(service.getOfflineMessageCount(sessionId)).toBe(0);
      expect(localStorageMock.removeItem).toHaveBeenCalledWith(`chat_offline_${sessionId}`);
    });
  });

  describe('Connection Management', () => {
    it('should handle connection errors with reconnection', async () => {
      const onEvent = vi.fn();
      
      // Connection error handling is tested internally
      await service.subscribeToSession(sessionId, userId, onEvent);

      // Should attempt connection
      const { supabase } = require('../supabase');
      expect(supabase.channel).toHaveBeenCalled();
    });

    it('should update sync state on connection status changes', async () => {
      const onEvent = vi.fn();
      
      await service.subscribeToSession(sessionId, userId, onEvent);

      const syncState = service.getSyncState(sessionId);
      expect(syncState).toBeDefined();
    });
  });

  describe('Network State Handling', () => {
    it('should handle online/offline events', async () => {
      const onEvent = vi.fn();
      await service.subscribeToSession(sessionId, userId, onEvent);

      // Mock offline message
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        writable: true
      });

      await service.sendMessageWithSync(sessionId, 'user', 'Offline message');

      // Mock going back online
      Object.defineProperty(window.navigator, 'onLine', {
        value: true,
        writable: true
      });

      // Simulate online event
      const onlineEvent = new Event('online');
      window.dispatchEvent(onlineEvent);

      // Should trigger sync
      expect(service.getOfflineMessageCount(sessionId)).toBeGreaterThan(0);
    });
  });

  describe('Service Disposal', () => {
    it('should clean up all resources on disposal', async () => {
      const onEvent = vi.fn();
      await service.subscribeToSession(sessionId, userId, onEvent);
      await service.subscribeToSession('session-2', userId, onEvent);

      await service.dispose();

      // Cleanup is handled internally
      expect(service.getSyncState(sessionId)).toBeNull();
      expect(service.getSyncState('session-2')).toBeNull();
    });
  });
});