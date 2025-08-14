/**
 * React Hook for Chat Real-time Synchronization
 * Provides real-time chat synchronization capabilities to React components
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { chatRealtimeSyncService, type ChatSyncState, type RealtimeChatEvent } from '~/lib/chat-realtime-sync';
import type { ChatMessage } from '~/lib/database.types';

export interface UseChatRealtimeSyncOptions {
  sessionId: string;
  userId: string;
  onMessageAdded?: (message: ChatMessage) => void;
  onMessageUpdated?: (message: ChatMessage) => void;
  onMessageDeleted?: (messageId: string) => void;
  onSessionUpdated?: (session: any) => void;
  onUserJoined?: (userId: string) => void;
  onUserLeft?: (userId: string) => void;
  onTypingStart?: (userId: string) => void;
  onTypingStop?: (userId: string) => void;
  onConflictResolved?: (message: ChatMessage) => void;
  enableTypingIndicator?: boolean;
  typingDebounceMs?: number;
}

export interface ChatRealtimeSyncState {
  isConnected: boolean;
  isOnline: boolean;
  syncState: ChatSyncState | null;
  offlineMessageCount: number;
  activeUsers: string[];
  typingUsers: Set<string>;
  lastSyncTime: Date | null;
  conflictCount: number;
}

export function useChatRealtimeSync(options: UseChatRealtimeSyncOptions) {
  const {
    sessionId,
    userId,
    onMessageAdded,
    onMessageUpdated,
    onMessageDeleted,
    onSessionUpdated,
    onUserJoined,
    onUserLeft,
    onTypingStart,
    onTypingStop,
    onConflictResolved,
    enableTypingIndicator = true,
    typingDebounceMs = 1000
  } = options;

  const [state, setState] = useState<ChatRealtimeSyncState>({
    isConnected: false,
    isOnline: navigator.onLine,
    syncState: null,
    offlineMessageCount: 0,
    activeUsers: [],
    typingUsers: new Set(),
    lastSyncTime: null,
    conflictCount: 0
  });

  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const isTypingRef = useRef(false);

  /**
   * Event handler for real-time events
   */
  const handleRealtimeEvent = useCallback((event: RealtimeChatEvent) => {
    switch (event.type) {
      case 'message_added':
        if (event.data.conflictResolved && onConflictResolved) {
          onConflictResolved(event.data);
        } else if (onMessageAdded) {
          onMessageAdded(event.data);
        }
        break;

      case 'message_updated':
        if (onMessageUpdated) {
          onMessageUpdated(event.data);
        }
        break;

      case 'message_deleted':
        if (onMessageDeleted) {
          onMessageDeleted(event.data.messageId);
        }
        break;

      case 'session_updated':
        if (onSessionUpdated) {
          onSessionUpdated(event.data);
        }
        break;

      case 'user_joined':
        if (onUserJoined && event.data.joinedUserId !== userId) {
          onUserJoined(event.data.joinedUserId);
        }
        break;

      case 'user_left':
        if (onUserLeft && event.data.leftUserId !== userId) {
          onUserLeft(event.data.leftUserId);
        }
        break;

      case 'typing_start':
        if (enableTypingIndicator && event.userId !== userId) {
          setState(prev => ({
            ...prev,
            typingUsers: new Set([...prev.typingUsers, event.userId])
          }));
          
          if (onTypingStart) {
            onTypingStart(event.userId);
          }
        }
        break;

      case 'typing_stop':
        if (enableTypingIndicator && event.userId !== userId) {
          setState(prev => {
            const newTypingUsers = new Set(prev.typingUsers);
            newTypingUsers.delete(event.userId);
            return {
              ...prev,
              typingUsers: newTypingUsers
            };
          });
          
          if (onTypingStop) {
            onTypingStop(event.userId);
          }
        }
        break;
    }
  }, [
    userId,
    onMessageAdded,
    onMessageUpdated,
    onMessageDeleted,
    onSessionUpdated,
    onUserJoined,
    onUserLeft,
    onTypingStart,
    onTypingStop,
    onConflictResolved,
    enableTypingIndicator
  ]);

  /**
   * Updates sync state
   */
  const updateSyncState = useCallback(() => {
    const syncState = chatRealtimeSyncService.getSyncState(sessionId);
    const offlineMessageCount = chatRealtimeSyncService.getOfflineMessageCount(sessionId);
    
    setState(prev => ({
      ...prev,
      syncState,
      offlineMessageCount,
      isConnected: syncState?.isConnected || false,
      activeUsers: syncState?.activeUsers || [],
      lastSyncTime: syncState?.lastSyncTime || null,
      conflictCount: syncState?.conflictCount || 0
    }));
  }, [sessionId]);

  /**
   * Sends a message with real-time sync
   */
  const sendMessage = useCallback(async (
    role: 'user' | 'assistant',
    content: string,
    context?: any,
    actions?: any,
    metadata?: any
  ): Promise<ChatMessage> => {
    return await chatRealtimeSyncService.sendMessageWithSync(
      sessionId,
      role,
      content,
      context,
      actions,
      metadata
    );
  }, [sessionId]);

  /**
   * Broadcasts typing status
   */
  const broadcastTyping = useCallback(async (isTyping: boolean) => {
    if (!enableTypingIndicator) return;
    
    await chatRealtimeSyncService.broadcastTyping(sessionId, isTyping);
    isTypingRef.current = isTyping;
  }, [sessionId, enableTypingIndicator]);

  /**
   * Handles typing with debouncing
   */
  const handleTyping = useCallback(() => {
    if (!enableTypingIndicator) return;

    // Start typing if not already
    if (!isTypingRef.current) {
      broadcastTyping(true);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        broadcastTyping(false);
      }
    }, typingDebounceMs);
  }, [broadcastTyping, typingDebounceMs, enableTypingIndicator]);

  /**
   * Stops typing immediately
   */
  const stopTyping = useCallback(() => {
    if (!enableTypingIndicator) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (isTypingRef.current) {
      broadcastTyping(false);
    }
  }, [broadcastTyping, enableTypingIndicator]);

  /**
   * Forces sync of offline messages
   */
  const forceSyncOfflineMessages = useCallback(async () => {
    await chatRealtimeSyncService.forceSyncOfflineMessages(sessionId);
    updateSyncState();
  }, [sessionId, updateSyncState]);

  /**
   * Clears offline messages
   */
  const clearOfflineMessages = useCallback(() => {
    chatRealtimeSyncService.clearOfflineMessages(sessionId);
    updateSyncState();
  }, [sessionId, updateSyncState]);

  /**
   * Gets connection quality info
   */
  const getConnectionInfo = useCallback(() => {
    if (!('connection' in navigator)) {
      return { effectiveType: 'unknown', downlink: 0, rtt: 0 };
    }

    const connection = (navigator as any).connection;
    return {
      effectiveType: connection.effectiveType || 'unknown',
      downlink: connection.downlink || 0,
      rtt: connection.rtt || 0
    };
  }, []);

  // Subscribe to session on mount
  useEffect(() => {
    let mounted = true;

    const subscribe = async () => {
      try {
        await chatRealtimeSyncService.subscribeToSession(
          sessionId,
          userId,
          handleRealtimeEvent
        );
        
        if (mounted) {
          updateSyncState();
        }
      } catch (error) {
        console.error('Failed to subscribe to chat session:', error);
      }
    };

    subscribe();

    return () => {
      mounted = false;
      chatRealtimeSyncService.unsubscribeFromSession(sessionId);
    };
  }, [sessionId, userId, handleRealtimeEvent, updateSyncState]);

  // Update sync state periodically
  useEffect(() => {
    const interval = setInterval(updateSyncState, 5000); // Update every 5 seconds
    return () => clearInterval(interval);
  }, [updateSyncState]);

  // Handle online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setState(prev => ({ ...prev, isOnline: true }));
      updateSyncState();
    };

    const handleOffline = () => {
      setState(prev => ({ ...prev, isOnline: false }));
      updateSyncState();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [updateSyncState]);

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    // State
    ...state,
    
    // Actions
    sendMessage,
    handleTyping,
    stopTyping,
    forceSyncOfflineMessages,
    clearOfflineMessages,
    
    // Utilities
    getConnectionInfo,
    
    // Computed values
    hasOfflineMessages: state.offlineMessageCount > 0,
    isSlowConnection: getConnectionInfo().effectiveType === 'slow-2g' || getConnectionInfo().effectiveType === '2g',
    typingUsersList: Array.from(state.typingUsers)
  };
}

/**
 * Hook for managing multiple chat sessions
 */
export function useMultiChatRealtimeSync(
  sessions: Array<{ sessionId: string; userId: string }>,
  options: Omit<UseChatRealtimeSyncOptions, 'sessionId' | 'userId'> = {}
) {
  const [sessionStates, setSessionStates] = useState<Map<string, ChatRealtimeSyncState>>(new Map());

  // Create individual hooks for each session
  const sessionHooks = sessions.map(({ sessionId, userId }) => ({
    sessionId,
    hook: useChatRealtimeSync({
      sessionId,
      userId,
      ...options,
      onMessageAdded: (message) => {
        options.onMessageAdded?.(message);
        updateSessionState(sessionId);
      },
      onMessageUpdated: (message) => {
        options.onMessageUpdated?.(message);
        updateSessionState(sessionId);
      },
      onMessageDeleted: (messageId) => {
        options.onMessageDeleted?.(messageId);
        updateSessionState(sessionId);
      }
    })
  }));

  const updateSessionState = useCallback((sessionId: string) => {
    const hook = sessionHooks.find(h => h.sessionId === sessionId)?.hook;
    if (hook) {
      setSessionStates(prev => new Map(prev.set(sessionId, {
        isConnected: hook.isConnected,
        isOnline: hook.isOnline,
        syncState: hook.syncState,
        offlineMessageCount: hook.offlineMessageCount,
        activeUsers: hook.activeUsers,
        typingUsers: hook.typingUsers,
        lastSyncTime: hook.lastSyncTime,
        conflictCount: hook.conflictCount
      })));
    }
  }, [sessionHooks]);

  // Update all session states
  useEffect(() => {
    sessions.forEach(({ sessionId }) => updateSessionState(sessionId));
  }, [sessions, updateSessionState]);

  return {
    sessionStates,
    sessionHooks: sessionHooks.reduce((acc, { sessionId, hook }) => {
      acc[sessionId] = hook;
      return acc;
    }, {} as Record<string, ReturnType<typeof useChatRealtimeSync>>),
    
    // Aggregate stats
    totalOfflineMessages: Array.from(sessionStates.values()).reduce(
      (sum, state) => sum + state.offlineMessageCount, 0
    ),
    connectedSessions: Array.from(sessionStates.values()).filter(
      state => state.isConnected
    ).length,
    totalConflicts: Array.from(sessionStates.values()).reduce(
      (sum, state) => sum + state.conflictCount, 0
    )
  };
}