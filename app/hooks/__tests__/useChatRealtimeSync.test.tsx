/**
 * useChatRealtimeSync Hook Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useChatRealtimeSync } from '../useChatRealtimeSync';
import type { ChatMessage } from '~/lib/database.types';

// Mock the real-time sync service
const mockSyncService = {
  subscribeToSession: vi.fn(),
  unsubscribeFromSession: vi.fn(),
  sendMessageWithSync: vi.fn(),
  broadcastTyping: vi.fn(),
  getSyncState: vi.fn(),
  getOfflineMessageCount: vi.fn(),
  forceSyncOfflineMessages: vi.fn(),
  clearOfflineMessages: vi.fn()
};

vi.mock('~/lib/chat-realtime-sync', () => ({
  chatRealtimeSyncService: mockSyncService
}));

// Mock navigator
Object.defineProperty(window, 'navigator', {
  value: {
    onLine: true
  },
  writable: true
});

describe('useChatRealtimeSync', () => {
  const sessionId = 'test-session-id';
  const userId = 'test-user-id';

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    mockSyncService.getSyncState.mockReturnValue({
      sessionId,
      isConnected: true,
      lastSyncTime: new Date(),
      conflictCount: 0,
      pendingMessages: [],
      activeUsers: [userId]
    });
    
    mockSyncService.getOfflineMessageCount.mockReturnValue(0);
    mockSyncService.subscribeToSession.mockResolvedValue(undefined);
    mockSyncService.unsubscribeFromSession.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Basic Functionality', () => {
    it('should initialize with correct default state', async () => {
      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
        expect(result.current.isOnline).toBe(true);
        expect(result.current.offlineMessageCount).toBe(0);
        expect(result.current.typingUsers.size).toBe(0);
      });

      expect(mockSyncService.subscribeToSession).toHaveBeenCalledWith(
        sessionId,
        userId,
        expect.any(Function)
      );
    });

    it('should unsubscribe on unmount', async () => {
      const { unmount } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      unmount();

      expect(mockSyncService.unsubscribeFromSession).toHaveBeenCalledWith(sessionId);
    });

    it('should send messages through sync service', async () => {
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

      mockSyncService.sendMessageWithSync.mockResolvedValue(mockMessage);

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      let sentMessage: ChatMessage;
      await act(async () => {
        sentMessage = await result.current.sendMessage('user', 'Test message');
      });

      expect(mockSyncService.sendMessageWithSync).toHaveBeenCalledWith(
        sessionId,
        'user',
        'Test message',
        undefined,
        undefined,
        undefined
      );
      expect(sentMessage!).toEqual(mockMessage);
    });
  });

  describe('Event Handling', () => {
    it('should handle message added events', async () => {
      const onMessageAdded = vi.fn();
      let eventHandler: (event: any) => void;

      mockSyncService.subscribeToSession.mockImplementation((_, __, handler) => {
        eventHandler = handler;
        return Promise.resolve();
      });

      renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId,
          onMessageAdded
        })
      );

      await waitFor(() => {
        expect(mockSyncService.subscribeToSession).toHaveBeenCalled();
      });

      const mockMessage: ChatMessage = {
        id: 'new-message-id',
        session_id: sessionId,
        role: 'assistant',
        content: 'New message',
        context: {},
        actions: [],
        metadata: {},
        search_vector: null,
        created_at: new Date().toISOString()
      };

      act(() => {
        eventHandler!({
          type: 'message_added',
          sessionId,
          userId: 'other-user',
          data: mockMessage,
          timestamp: new Date()
        });
      });

      expect(onMessageAdded).toHaveBeenCalledWith(mockMessage);
    });

    it('should handle typing events', async () => {
      const onTypingStart = vi.fn();
      const onTypingStop = vi.fn();
      let eventHandler: (event: any) => void;

      mockSyncService.subscribeToSession.mockImplementation((_, __, handler) => {
        eventHandler = handler;
        return Promise.resolve();
      });

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId,
          onTypingStart,
          onTypingStop,
          enableTypingIndicator: true
        })
      );

      await waitFor(() => {
        expect(mockSyncService.subscribeToSession).toHaveBeenCalled();
      });

      // Simulate typing start
      act(() => {
        eventHandler!({
          type: 'typing_start',
          sessionId,
          userId: 'other-user',
          data: {},
          timestamp: new Date()
        });
      });

      expect(onTypingStart).toHaveBeenCalledWith('other-user');
      expect(result.current.typingUsers.has('other-user')).toBe(true);

      // Simulate typing stop
      act(() => {
        eventHandler!({
          type: 'typing_stop',
          sessionId,
          userId: 'other-user',
          data: {},
          timestamp: new Date()
        });
      });

      expect(onTypingStop).toHaveBeenCalledWith('other-user');
      expect(result.current.typingUsers.has('other-user')).toBe(false);
    });

    it('should ignore own typing events', async () => {
      const onTypingStart = vi.fn();
      let eventHandler: (event: any) => void;

      mockSyncService.subscribeToSession.mockImplementation((_, __, handler) => {
        eventHandler = handler;
        return Promise.resolve();
      });

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId,
          onTypingStart,
          enableTypingIndicator: true
        })
      );

      await waitFor(() => {
        expect(mockSyncService.subscribeToSession).toHaveBeenCalled();
      });

      // Simulate own typing event
      act(() => {
        eventHandler!({
          type: 'typing_start',
          sessionId,
          userId, // Same as current user
          data: {},
          timestamp: new Date()
        });
      });

      expect(onTypingStart).not.toHaveBeenCalled();
      expect(result.current.typingUsers.size).toBe(0);
    });
  });

  describe('Typing Indicator', () => {
    it('should handle typing with debouncing', async () => {
      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId,
          enableTypingIndicator: true,
          typingDebounceMs: 100
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      // Start typing
      act(() => {
        result.current.handleTyping();
      });

      expect(mockSyncService.broadcastTyping).toHaveBeenCalledWith(sessionId, true);

      // Should debounce subsequent calls
      act(() => {
        result.current.handleTyping();
      });

      // Wait for debounce timeout
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 150));
      });

      expect(mockSyncService.broadcastTyping).toHaveBeenCalledWith(sessionId, false);
    });

    it('should stop typing immediately', async () => {
      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId,
          enableTypingIndicator: true
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      // Start typing
      act(() => {
        result.current.handleTyping();
      });

      // Stop typing
      act(() => {
        result.current.stopTyping();
      });

      expect(mockSyncService.broadcastTyping).toHaveBeenCalledWith(sessionId, false);
    });

    it('should disable typing indicator when option is false', async () => {
      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId,
          enableTypingIndicator: false
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        result.current.handleTyping();
      });

      expect(mockSyncService.broadcastTyping).not.toHaveBeenCalled();
    });
  });

  describe('Offline Message Management', () => {
    it('should track offline message count', async () => {
      mockSyncService.getOfflineMessageCount.mockReturnValue(3);

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        expect(result.current.offlineMessageCount).toBe(3);
        expect(result.current.hasOfflineMessages).toBe(true);
      });
    });

    it('should force sync offline messages', async () => {
      mockSyncService.forceSyncOfflineMessages.mockResolvedValue(undefined);

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      await act(async () => {
        await result.current.forceSyncOfflineMessages();
      });

      expect(mockSyncService.forceSyncOfflineMessages).toHaveBeenCalledWith(sessionId);
    });

    it('should clear offline messages', async () => {
      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        result.current.clearOfflineMessages();
      });

      expect(mockSyncService.clearOfflineMessages).toHaveBeenCalledWith(sessionId);
    });
  });

  describe('Connection Quality', () => {
    it('should detect slow connection', async () => {
      // Mock slow connection
      Object.defineProperty(window.navigator, 'connection', {
        value: {
          effectiveType: 'slow-2g'
        },
        writable: true
      });

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        expect(result.current.isSlowConnection).toBe(true);
      });
    });

    it('should provide connection info', async () => {
      // Mock connection info
      Object.defineProperty(window.navigator, 'connection', {
        value: {
          effectiveType: '4g',
          downlink: 10,
          rtt: 50
        },
        writable: true
      });

      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      await waitFor(() => {
        const connectionInfo = result.current.getConnectionInfo();
        expect(connectionInfo.effectiveType).toBe('4g');
        expect(connectionInfo.downlink).toBe(10);
        expect(connectionInfo.rtt).toBe(50);
      });
    });
  });

  describe('Online/Offline State', () => {
    it('should track online state', async () => {
      const { result } = renderHook(() =>
        useChatRealtimeSync({
          sessionId,
          userId
        })
      );

      expect(result.current.isOnline).toBe(true);

      // Simulate going offline
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        writable: true
      });

      act(() => {
        window.dispatchEvent(new Event('offline'));
      });

      await waitFor(() => {
        expect(result.current.isOnline).toBe(false);
      });

      // Simulate going back online
      Object.defineProperty(window.navigator, 'onLine', {
        value: true,
        writable: true
      });

      act(() => {
        window.dispatchEvent(new Event('online'));
      });

      await waitFor(() => {
        expect(result.current.isOnline).toBe(true);
      });
    });
  });
});