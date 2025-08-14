/**
 * Chat Session Manager
 * Handles session transitions, loading states, and smooth animations
 */

import type { ChatSession, ChatMessageWithActions } from './database.types';
import { AIChatService } from './ai-chat-service';
import { chatMemoryManager } from './chat-memory-manager';

export interface SessionTransitionState {
  isTransitioning: boolean;
  fromSessionId?: string;
  toSessionId?: string;
  progress: number; // 0-100
  stage: 'preparing' | 'loading' | 'rendering' | 'complete';
  error?: string;
}

export interface LoadingAnimation {
  type: 'fade' | 'slide' | 'scale';
  duration: number;
  easing: string;
}

export class ChatSessionManager {
  private transitionState: SessionTransitionState = {
    isTransitioning: false,
    progress: 0,
    stage: 'complete'
  };

  private transitionCallbacks = new Set<(state: SessionTransitionState) => void>();
  private abortController?: AbortController;

  /**
   * Subscribes to transition state changes
   */
  onTransitionStateChange(callback: (state: SessionTransitionState) => void): () => void {
    this.transitionCallbacks.add(callback);
    return () => this.transitionCallbacks.delete(callback);
  }

  /**
   * Gets current transition state
   */
  getTransitionState(): SessionTransitionState {
    return { ...this.transitionState };
  }

  /**
   * Switches to a different session with smooth transition
   */
  async switchSession(
    fromSessionId: string | null,
    toSessionId: string,
    animation: LoadingAnimation = { type: 'fade', duration: 300, easing: 'ease-in-out' }
  ): Promise<ChatMessageWithActions[]> {
    // Cancel any ongoing transition
    if (this.abortController) {
      this.abortController.abort();
    }
    
    this.abortController = new AbortController();
    
    try {
      // Start transition
      this.updateTransitionState({
        isTransitioning: true,
        fromSessionId: fromSessionId || undefined,
        toSessionId,
        progress: 0,
        stage: 'preparing'
      });

      // Stage 1: Preparing (0-20%)
      await this.delay(50);
      this.updateTransitionState({ progress: 10, stage: 'preparing' });
      
      // Check if we need to cleanup memory
      if (fromSessionId && chatMemoryManager.getTotalMemoryUsage() > 30) {
        chatMemoryManager.performGlobalCleanup();
      }
      
      this.updateTransitionState({ progress: 20, stage: 'loading' });

      // Stage 2: Loading messages (20-70%)
      const messages = await this.loadMessagesWithProgress(toSessionId, (progress) => {
        this.updateTransitionState({ 
          progress: 20 + (progress * 0.5), // 20% to 70%
          stage: 'loading' 
        });
      });

      if (this.abortController.signal.aborted) {
        throw new Error('Transition cancelled');
      }

      // Stage 3: Rendering (70-90%)
      this.updateTransitionState({ progress: 70, stage: 'rendering' });
      
      // Simulate rendering time
      await this.delay(animation.duration * 0.3);
      this.updateTransitionState({ progress: 85, stage: 'rendering' });
      
      await this.delay(animation.duration * 0.2);
      this.updateTransitionState({ progress: 90, stage: 'rendering' });

      // Stage 4: Complete (90-100%)
      await this.delay(50);
      this.updateTransitionState({ 
        progress: 100, 
        stage: 'complete',
        isTransitioning: false 
      });

      return messages;

    } catch (error) {
      if (error instanceof Error && error.message === 'Transition cancelled') {
        // Handle cancellation gracefully
        this.updateTransitionState({
          isTransitioning: false,
          progress: 0,
          stage: 'complete'
        });
        throw error;
      }

      // Handle other errors
      this.updateTransitionState({
        isTransitioning: false,
        progress: 0,
        stage: 'complete',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;

    } finally {
      this.abortController = undefined;
    }
  }

  /**
   * Creates a new session with loading animation
   */
  async createSession(
    projectId: string,
    userId: string,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research',
    title?: string
  ): Promise<ChatSession> {
    this.updateTransitionState({
      isTransitioning: true,
      progress: 0,
      stage: 'preparing'
    });

    try {
      // Simulate creation process
      this.updateTransitionState({ progress: 30, stage: 'loading' });
      
      const session = await AIChatService.createChatSession(projectId, userId, mode, title);
      
      this.updateTransitionState({ progress: 80, stage: 'rendering' });
      await this.delay(200);
      
      this.updateTransitionState({ 
        progress: 100, 
        stage: 'complete',
        isTransitioning: false 
      });

      return session;

    } catch (error) {
      this.updateTransitionState({
        isTransitioning: false,
        progress: 0,
        stage: 'complete',
        error: error instanceof Error ? error.message : 'Failed to create session'
      });
      throw error;
    }
  }

  /**
   * Deletes a session with confirmation animation
   */
  async deleteSession(sessionId: string): Promise<void> {
    this.updateTransitionState({
      isTransitioning: true,
      progress: 0,
      stage: 'preparing'
    });

    try {
      // Clear from memory manager first
      chatMemoryManager.clearSession(sessionId);
      this.updateTransitionState({ progress: 30, stage: 'loading' });
      
      // Delete from database
      await AIChatService.deleteSession(sessionId);
      this.updateTransitionState({ progress: 80, stage: 'rendering' });
      
      await this.delay(150);
      this.updateTransitionState({ 
        progress: 100, 
        stage: 'complete',
        isTransitioning: false 
      });

    } catch (error) {
      this.updateTransitionState({
        isTransitioning: false,
        progress: 0,
        stage: 'complete',
        error: error instanceof Error ? error.message : 'Failed to delete session'
      });
      throw error;
    }
  }

  /**
   * Clears a session with animation
   */
  async clearSession(sessionId: string): Promise<void> {
    this.updateTransitionState({
      isTransitioning: true,
      progress: 0,
      stage: 'preparing'
    });

    try {
      // Clear from memory manager
      chatMemoryManager.clearSession(sessionId);
      this.updateTransitionState({ progress: 40, stage: 'loading' });
      
      // Clear from database
      await AIChatService.clearSession(sessionId);
      this.updateTransitionState({ progress: 80, stage: 'rendering' });
      
      await this.delay(100);
      this.updateTransitionState({ 
        progress: 100, 
        stage: 'complete',
        isTransitioning: false 
      });

    } catch (error) {
      this.updateTransitionState({
        isTransitioning: false,
        progress: 0,
        stage: 'complete',
        error: error instanceof Error ? error.message : 'Failed to clear session'
      });
      throw error;
    }
  }

  /**
   * Cancels current transition
   */
  cancelTransition(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  /**
   * Loads messages with progress reporting
   */
  private async loadMessagesWithProgress(
    sessionId: string,
    onProgress: (progress: number) => void
  ): Promise<ChatMessageWithActions[]> {
    onProgress(0);
    
    // Check if messages are already in memory
    const cachedMessages = chatMemoryManager.getLoadedMessages(sessionId);
    if (cachedMessages.length > 0) {
      onProgress(100);
      return cachedMessages;
    }

    // Load from database
    onProgress(20);
    const allMessages = await AIChatService.getChatMessages(sessionId);
    onProgress(60);
    
    // Process with memory manager
    const loadedMessages = await chatMemoryManager.loadMessages(sessionId, allMessages, 1);
    onProgress(100);
    
    return loadedMessages;
  }

  /**
   * Updates transition state and notifies callbacks
   */
  private updateTransitionState(updates: Partial<SessionTransitionState>): void {
    this.transitionState = { ...this.transitionState, ...updates };
    
    // Notify all callbacks
    for (const callback of this.transitionCallbacks) {
      try {
        callback(this.transitionState);
      } catch (error) {
        console.error('Error in transition callback:', error);
      }
    }
  }

  /**
   * Utility delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Gets recommended animation based on performance
   */
  getRecommendedAnimation(): LoadingAnimation {
    // Check if we're on a slower device
    const isSlowDevice = this.isSlowDevice();
    
    if (isSlowDevice) {
      return { type: 'fade', duration: 150, easing: 'ease-out' };
    } else {
      return { type: 'slide', duration: 300, easing: 'ease-in-out' };
    }
  }

  /**
   * Detects if we're on a slower device
   */
  private isSlowDevice(): boolean {
    // Check various performance indicators
    const hardwareConcurrency = navigator.hardwareConcurrency || 1;
    const deviceMemory = (navigator as any).deviceMemory || 1;
    
    // Consider device slow if:
    // - Less than 2 CPU cores
    // - Less than 2GB RAM
    // - High memory usage
    const isSlowCPU = hardwareConcurrency < 2;
    const isLowMemory = deviceMemory < 2;
    const isHighMemoryUsage = chatMemoryManager.getTotalMemoryUsage() > 50;
    
    return isSlowCPU || isLowMemory || isHighMemoryUsage;
  }

  /**
   * Preloads a session for faster switching
   */
  async preloadSession(sessionId: string): Promise<void> {
    try {
      // Load messages in background
      const messages = await AIChatService.getChatMessages(sessionId);
      
      // Store in memory manager with minimal chunk
      await chatMemoryManager.loadMessages(sessionId, messages, 1);
      
    } catch (error) {
      console.warn('Failed to preload session:', error);
    }
  }

  /**
   * Disposes of the session manager
   */
  dispose(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
    
    this.transitionCallbacks.clear();
    this.transitionState = {
      isTransitioning: false,
      progress: 0,
      stage: 'complete'
    };
  }
}

// Export singleton instance
export const chatSessionManager = new ChatSessionManager();