/**
 * Chat Real-time Synchronization Service
 * Handles real-time collaboration and synchronization for chat sessions
 */

import { supabase } from './supabase';
import type { ChatSession, ChatMessage } from './database.types';
import { chatMemoryManager } from './chat-memory-manager';

export interface ChatSyncState {
  sessionId: string;
  isConnected: boolean;
  lastSyncTime: Date;
  conflictCount: number;
  pendingMessages: ChatMessage[];
  activeUsers: string[];
}

export interface ChatConflictResolution {
  type: 'merge' | 'overwrite' | 'manual';
  strategy: 'timestamp' | 'user_priority' | 'content_length';
  resolvedMessage?: ChatMessage;
  conflictedMessages: ChatMessage[];
}

export interface OfflineMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  context?: any;
  actions?: any;
  metadata?: any;
  timestamp: Date;
  synced: boolean;
  retryCount: number;
}

export interface RealtimeChatEvent {
  type: 'message_added' | 'message_updated' | 'message_deleted' | 'session_updated' | 'user_joined' | 'user_left' | 'typing_start' | 'typing_stop';
  sessionId: string;
  userId: string;
  data: any;
  timestamp: Date;
}

export class ChatRealtimeSyncService {
  private subscriptions = new Map<string, any>();
  private syncStates = new Map<string, ChatSyncState>();
  private offlineMessages = new Map<string, OfflineMessage[]>();
  private eventListeners = new Map<string, Set<(event: RealtimeChatEvent) => void>>();
  private reconnectTimers = new Map<string, NodeJS.Timeout>();
  private isOnline = navigator.onLine;
  private currentUserId: string | null = null;

  constructor() {
    this.setupNetworkListeners();
  }

  /**
   * Sets up network connectivity listeners
   */
  private setupNetworkListeners(): void {
    // Only run in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    window.addEventListener('online', () => {
      this.isOnline = true;
      this.handleOnlineStateChange(true);
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.handleOnlineStateChange(false);
    });

    // Detect connection quality changes
    if ('connection' in navigator) {
      (navigator as any).connection.addEventListener('change', () => {
        this.handleConnectionQualityChange();
      });
    }
  }

  /**
   * Subscribes to real-time updates for a chat session
   */
  async subscribeToSession(
    sessionId: string, 
    userId: string,
    onEvent: (event: RealtimeChatEvent) => void
  ): Promise<void> {
    this.currentUserId = userId;

    // Initialize sync state
    this.syncStates.set(sessionId, {
      sessionId,
      isConnected: false,
      lastSyncTime: new Date(),
      conflictCount: 0,
      pendingMessages: [],
      activeUsers: [userId]
    });

    // Add event listener
    if (!this.eventListeners.has(sessionId)) {
      this.eventListeners.set(sessionId, new Set());
    }
    this.eventListeners.get(sessionId)!.add(onEvent);

    // Create Supabase real-time subscription
    const subscription = supabase
      .channel(`chat_session:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => this.handleMessageInsert(sessionId, payload)
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_messages',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => this.handleMessageUpdate(sessionId, payload)
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'chat_messages',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => this.handleMessageDelete(sessionId, payload)
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_sessions',
          filter: `id=eq.${sessionId}`
        },
        (payload) => this.handleSessionUpdate(sessionId, payload)
      )
      .on(
        'presence',
        { event: 'sync' },
        () => this.handlePresenceSync(sessionId)
      )
      .on(
        'presence',
        { event: 'join' },
        ({ key, newPresences }) => this.handleUserJoin(sessionId, key, newPresences)
      )
      .on(
        'presence',
        { event: 'leave' },
        ({ key, leftPresences }) => this.handleUserLeave(sessionId, key, leftPresences)
      )
      .on(
        'broadcast',
        { event: 'typing' },
        (payload) => this.handleTypingEvent(sessionId, payload)
      )
      .subscribe((status) => {
        const syncState = this.syncStates.get(sessionId);
        if (syncState) {
          syncState.isConnected = status === 'SUBSCRIBED';
          this.syncStates.set(sessionId, syncState);
        }

        if (status === 'SUBSCRIBED') {
          // Track user presence
          subscription.track({
            user_id: userId,
            online_at: new Date().toISOString()
          });

          // Sync any offline messages
          this.syncOfflineMessages(sessionId);
        } else if (status === 'CHANNEL_ERROR') {
          // Handle connection errors with exponential backoff
          this.scheduleReconnect(sessionId, userId, onEvent);
        }
      });

    this.subscriptions.set(sessionId, subscription);
  }

  /**
   * Unsubscribes from a chat session
   */
  async unsubscribeFromSession(sessionId: string): Promise<void> {
    const subscription = this.subscriptions.get(sessionId);
    if (subscription) {
      await subscription.unsubscribe();
      this.subscriptions.delete(sessionId);
    }

    // Clear sync state
    this.syncStates.delete(sessionId);
    this.eventListeners.delete(sessionId);
    
    // Clear reconnect timer
    const timer = this.reconnectTimers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.reconnectTimers.delete(sessionId);
    }
  }

  /**
   * Sends a message with offline support
   */
  async sendMessageWithSync(
    sessionId: string,
    role: 'user' | 'assistant',
    content: string,
    context?: any,
    actions?: any,
    metadata?: any
  ): Promise<ChatMessage> {
    const messageId = crypto.randomUUID();
    const timestamp = new Date();

    const message: ChatMessage = {
      id: messageId,
      session_id: sessionId,
      role,
      content,
      context: context || {},
      actions: actions || [],
      metadata: metadata || {},
      search_vector: null,
      created_at: timestamp.toISOString()
    };

    if (this.isOnline) {
      try {
        // Try to save to database immediately
        const { data, error } = await supabase
          .from('chat_messages')
          .insert(message)
          .select()
          .single();

        if (error) throw error;

        // Update memory manager
        chatMemoryManager.addMessage(sessionId, data);

        return data;
      } catch (error) {
        console.warn('Failed to save message online, storing offline:', error);
        // Fall back to offline storage
        this.storeOfflineMessage(sessionId, message);
        return message;
      }
    } else {
      // Store offline
      this.storeOfflineMessage(sessionId, message);
      return message;
    }
  }

  /**
   * Stores a message for offline synchronization
   */
  private storeOfflineMessage(sessionId: string, message: ChatMessage): void {
    const offlineMessage: OfflineMessage = {
      ...message,
      timestamp: new Date(),
      synced: false,
      retryCount: 0
    };

    if (!this.offlineMessages.has(sessionId)) {
      this.offlineMessages.set(sessionId, []);
    }

    this.offlineMessages.get(sessionId)!.push(offlineMessage);

    // Store in localStorage as backup
    try {
      const stored = localStorage.getItem(`chat_offline_${sessionId}`) || '[]';
      const messages = JSON.parse(stored);
      messages.push(offlineMessage);
      localStorage.setItem(`chat_offline_${sessionId}`, JSON.stringify(messages));
    } catch (error) {
      console.warn('Failed to store offline message in localStorage:', error);
    }
  }

  /**
   * Synchronizes offline messages when coming back online
   */
  private async syncOfflineMessages(sessionId: string): Promise<void> {
    const offlineMessages = this.offlineMessages.get(sessionId) || [];
    
    // Also load from localStorage
    try {
      const stored = localStorage.getItem(`chat_offline_${sessionId}`);
      if (stored) {
        const storedMessages: OfflineMessage[] = JSON.parse(stored);
        offlineMessages.push(...storedMessages.filter(m => !m.synced));
      }
    } catch (error) {
      console.warn('Failed to load offline messages from localStorage:', error);
    }

    if (offlineMessages.length === 0) return;

    console.log(`Syncing ${offlineMessages.length} offline messages for session ${sessionId}`);

    const syncPromises = offlineMessages
      .filter(msg => !msg.synced)
      .map(async (offlineMsg) => {
        try {
          const { data, error } = await supabase
            .from('chat_messages')
            .insert({
              id: offlineMsg.id,
              session_id: offlineMsg.sessionId,
              role: offlineMsg.role,
              content: offlineMsg.content,
              context: offlineMsg.context,
              actions: offlineMsg.actions,
              metadata: {
                ...offlineMsg.metadata,
                offline_created: true,
                sync_timestamp: new Date().toISOString()
              }
            })
            .select()
            .single();

          if (error) {
            // Handle conflicts (message might already exist)
            if (error.code === '23505') { // Unique constraint violation
              console.log(`Message ${offlineMsg.id} already exists, marking as synced`);
              offlineMsg.synced = true;
              return;
            }
            throw error;
          }

          offlineMsg.synced = true;
          
          // Update memory manager
          chatMemoryManager.addMessage(sessionId, data);

          // Emit sync event
          this.emitEvent(sessionId, {
            type: 'message_added',
            sessionId,
            userId: this.currentUserId || '',
            data: data,
            timestamp: new Date()
          });

        } catch (error) {
          console.error(`Failed to sync offline message ${offlineMsg.id}:`, error);
          offlineMsg.retryCount++;
          
          // Give up after 3 retries
          if (offlineMsg.retryCount >= 3) {
            console.error(`Giving up on syncing message ${offlineMsg.id} after 3 retries`);
            offlineMsg.synced = true; // Mark as synced to avoid infinite retries
          }
        }
      });

    await Promise.allSettled(syncPromises);

    // Clean up synced messages
    const remainingMessages = offlineMessages.filter(msg => !msg.synced);
    this.offlineMessages.set(sessionId, remainingMessages);

    // Update localStorage
    try {
      if (remainingMessages.length === 0) {
        localStorage.removeItem(`chat_offline_${sessionId}`);
      } else {
        localStorage.setItem(`chat_offline_${sessionId}`, JSON.stringify(remainingMessages));
      }
    } catch (error) {
      console.warn('Failed to update localStorage after sync:', error);
    }
  }

  /**
   * Handles message insert events from real-time subscription
   */
  private handleMessageInsert(sessionId: string, payload: any): void {
    const message = payload.new as ChatMessage;
    
    // Check for conflicts with offline messages
    const offlineMessages = this.offlineMessages.get(sessionId) || [];
    const conflictingMessage = offlineMessages.find(m => m.id === message.id);
    
    if (conflictingMessage) {
      // Resolve conflict
      this.resolveMessageConflict(sessionId, message, conflictingMessage);
    } else {
      // Add to memory manager
      chatMemoryManager.addMessage(sessionId, message);
      
      // Emit event
      this.emitEvent(sessionId, {
        type: 'message_added',
        sessionId,
        userId: this.currentUserId || '',
        data: message,
        timestamp: new Date()
      });
    }
  }

  /**
   * Handles message update events
   */
  private handleMessageUpdate(sessionId: string, payload: any): void {
    const message = payload.new as ChatMessage;
    
    // Update memory manager
    chatMemoryManager.updateMessage(sessionId, message);
    
    // Emit event
    this.emitEvent(sessionId, {
      type: 'message_updated',
      sessionId,
      userId: this.currentUserId || '',
      data: message,
      timestamp: new Date()
    });
  }

  /**
   * Handles message delete events
   */
  private handleMessageDelete(sessionId: string, payload: any): void {
    const messageId = payload.old.id;
    
    // Remove from memory manager
    chatMemoryManager.removeMessage(sessionId, messageId);
    
    // Emit event
    this.emitEvent(sessionId, {
      type: 'message_deleted',
      sessionId,
      userId: this.currentUserId || '',
      data: { messageId },
      timestamp: new Date()
    });
  }

  /**
   * Handles session update events
   */
  private handleSessionUpdate(sessionId: string, payload: any): void {
    const session = payload.new as ChatSession;
    
    // Emit event
    this.emitEvent(sessionId, {
      type: 'session_updated',
      sessionId,
      userId: this.currentUserId || '',
      data: session,
      timestamp: new Date()
    });
  }

  /**
   * Handles presence sync events
   */
  private handlePresenceSync(sessionId: string): void {
    const subscription = this.subscriptions.get(sessionId);
    if (!subscription) return;

    const presenceState = subscription.presenceState();
    const activeUsers = Object.keys(presenceState).map(key => 
      presenceState[key][0]?.user_id
    ).filter(Boolean);

    const syncState = this.syncStates.get(sessionId);
    if (syncState) {
      syncState.activeUsers = activeUsers;
      this.syncStates.set(sessionId, syncState);
    }
  }

  /**
   * Handles user join events
   */
  private handleUserJoin(sessionId: string, key: string, newPresences: any[]): void {
    const userId = newPresences[0]?.user_id;
    if (!userId) return;

    this.emitEvent(sessionId, {
      type: 'user_joined',
      sessionId,
      userId,
      data: { joinedUserId: userId },
      timestamp: new Date()
    });
  }

  /**
   * Handles user leave events
   */
  private handleUserLeave(sessionId: string, key: string, leftPresences: any[]): void {
    const userId = leftPresences[0]?.user_id;
    if (!userId) return;

    this.emitEvent(sessionId, {
      type: 'user_left',
      sessionId,
      userId,
      data: { leftUserId: userId },
      timestamp: new Date()
    });
  }

  /**
   * Handles typing events
   */
  private handleTypingEvent(sessionId: string, payload: any): void {
    this.emitEvent(sessionId, {
      type: payload.event === 'typing_start' ? 'typing_start' : 'typing_stop',
      sessionId,
      userId: payload.user_id,
      data: payload,
      timestamp: new Date()
    });
  }

  /**
   * Broadcasts typing status
   */
  async broadcastTyping(sessionId: string, isTyping: boolean): Promise<void> {
    const subscription = this.subscriptions.get(sessionId);
    if (!subscription || !this.currentUserId) return;

    await subscription.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        event: isTyping ? 'typing_start' : 'typing_stop',
        user_id: this.currentUserId,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Resolves message conflicts
   */
  private resolveMessageConflict(
    sessionId: string, 
    serverMessage: ChatMessage, 
    offlineMessage: OfflineMessage
  ): void {
    const syncState = this.syncStates.get(sessionId);
    if (syncState) {
      syncState.conflictCount++;
      this.syncStates.set(sessionId, syncState);
    }

    // Simple conflict resolution: server wins
    // In a more sophisticated implementation, you might:
    // 1. Compare timestamps
    // 2. Merge content if possible
    // 3. Ask user to resolve manually
    
    console.log(`Resolving conflict for message ${serverMessage.id}`);
    
    // Mark offline message as synced to avoid duplicate
    offlineMessage.synced = true;
    
    // Use server version
    chatMemoryManager.addMessage(sessionId, serverMessage);
    
    // Emit conflict resolution event
    this.emitEvent(sessionId, {
      type: 'message_added',
      sessionId,
      userId: this.currentUserId || '',
      data: {
        ...serverMessage,
        conflictResolved: true,
        originalOfflineContent: offlineMessage.content
      },
      timestamp: new Date()
    });
  }

  /**
   * Handles online/offline state changes
   */
  private handleOnlineStateChange(isOnline: boolean): void {
    if (isOnline) {
      console.log('Connection restored, syncing offline messages...');
      
      // Sync all sessions with offline messages
      for (const [sessionId] of this.offlineMessages) {
        this.syncOfflineMessages(sessionId);
      }
      
      // Reconnect all subscriptions
      for (const [sessionId] of this.subscriptions) {
        const subscription = this.subscriptions.get(sessionId);
        if (subscription && subscription.state !== 'joined') {
          subscription.subscribe();
        }
      }
    } else {
      console.log('Connection lost, entering offline mode...');
    }
  }

  /**
   * Handles connection quality changes
   */
  private handleConnectionQualityChange(): void {
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      const isSlowConnection = connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g';
      
      if (isSlowConnection) {
        console.log('Slow connection detected, optimizing sync behavior...');
        // Implement connection-aware optimizations
        // e.g., reduce sync frequency, batch operations
      }
    }
  }

  /**
   * Schedules reconnection with exponential backoff
   */
  private scheduleReconnect(
    sessionId: string, 
    userId: string, 
    onEvent: (event: RealtimeChatEvent) => void,
    attempt: number = 1
  ): void {
    const delay = Math.min(1000 * Math.pow(2, attempt - 1), 30000); // Max 30 seconds
    
    console.log(`Scheduling reconnect for session ${sessionId} in ${delay}ms (attempt ${attempt})`);
    
    const timer = setTimeout(async () => {
      try {
        await this.unsubscribeFromSession(sessionId);
        await this.subscribeToSession(sessionId, userId, onEvent);
        console.log(`Successfully reconnected to session ${sessionId}`);
      } catch (error) {
        console.error(`Reconnect attempt ${attempt} failed for session ${sessionId}:`, error);
        
        if (attempt < 5) { // Max 5 attempts
          this.scheduleReconnect(sessionId, userId, onEvent, attempt + 1);
        } else {
          console.error(`Giving up on reconnecting to session ${sessionId} after 5 attempts`);
        }
      }
    }, delay);
    
    this.reconnectTimers.set(sessionId, timer);
  }

  /**
   * Emits an event to all listeners
   */
  private emitEvent(sessionId: string, event: RealtimeChatEvent): void {
    const listeners = this.eventListeners.get(sessionId);
    if (!listeners) return;

    for (const listener of listeners) {
      try {
        listener(event);
      } catch (error) {
        console.error('Error in event listener:', error);
      }
    }
  }

  /**
   * Gets sync state for a session
   */
  getSyncState(sessionId: string): ChatSyncState | null {
    return this.syncStates.get(sessionId) || null;
  }

  /**
   * Gets offline message count for a session
   */
  getOfflineMessageCount(sessionId: string): number {
    return this.offlineMessages.get(sessionId)?.length || 0;
  }

  /**
   * Forces sync of offline messages
   */
  async forceSyncOfflineMessages(sessionId: string): Promise<void> {
    await this.syncOfflineMessages(sessionId);
  }

  /**
   * Clears all offline messages for a session
   */
  clearOfflineMessages(sessionId: string): void {
    this.offlineMessages.delete(sessionId);
    try {
      localStorage.removeItem(`chat_offline_${sessionId}`);
    } catch (error) {
      console.warn('Failed to clear offline messages from localStorage:', error);
    }
  }

  /**
   * Disposes of the service
   */
  async dispose(): Promise<void> {
    // Unsubscribe from all sessions
    const unsubscribePromises = Array.from(this.subscriptions.keys()).map(
      sessionId => this.unsubscribeFromSession(sessionId)
    );
    
    await Promise.allSettled(unsubscribePromises);
    
    // Clear all timers
    for (const timer of this.reconnectTimers.values()) {
      clearTimeout(timer);
    }
    
    // Clear all data
    this.subscriptions.clear();
    this.syncStates.clear();
    this.offlineMessages.clear();
    this.eventListeners.clear();
    this.reconnectTimers.clear();
  }
}

// Export singleton instance
export const chatRealtimeSyncService = new ChatRealtimeSyncService();