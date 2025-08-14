/**
 * React hook for advanced context management
 * Provides real-time context updates and document synchronization
 */

import { useEffect, useCallback, useRef } from 'react';
import { AIChatService } from '../lib/ai-chat-service';
import { advancedContextManager } from '../lib/advanced-context-manager';
import type { DocumentEditContext, ProjectContextSnapshot, ContextualMessage } from '../lib/advanced-context-manager';

export interface UseAdvancedContextOptions {
  sessionId: string;
  projectId: string;
  documentId?: string;
  debounceMs?: number;
  enableRealTimeSync?: boolean;
}

export interface AdvancedContextState {
  conversationHistory: ContextualMessage[];
  projectContext: ProjectContextSnapshot | null;
  documentContext: DocumentEditContext | null;
  totalTokens: number;
  isLoading: boolean;
  error: string | null;
}

export function useAdvancedContext(options: UseAdvancedContextOptions) {
  const {
    sessionId,
    projectId,
    documentId,
    debounceMs = 1000,
    enableRealTimeSync = true
  } = options;

  const contextRef = useRef<AdvancedContextState>({
    conversationHistory: [],
    projectContext: null,
    documentContext: null,
    totalTokens: 0,
    isLoading: false,
    error: null
  });

  const updateTimeoutRef = useRef<NodeJS.Timeout>();

  /**
   * Updates document context with debouncing
   */
  const updateDocumentContext = useCallback((
    content: string,
    cursorPosition: number,
    selectedText?: string
  ) => {
    if (!documentId || !enableRealTimeSync) return;

    // Clear existing timeout
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }

    // Set new debounced update
    updateTimeoutRef.current = setTimeout(() => {
      AIChatService.updateDocumentContext(
        sessionId,
        documentId,
        content,
        cursorPosition,
        selectedText,
        debounceMs
      );
    }, debounceMs);
  }, [sessionId, documentId, debounceMs, enableRealTimeSync]);

  /**
   * Gets current optimized context
   */
  const getOptimizedContext = useCallback(() => {
    return AIChatService.getOptimizedContext(sessionId, projectId);
  }, [sessionId, projectId]);

  /**
   * Refreshes project context
   */
  const refreshProjectContext = useCallback(async () => {
    try {
      contextRef.current = { ...contextRef.current, isLoading: true, error: null };
      await AIChatService.refreshProjectContext(projectId);
      contextRef.current = { ...contextRef.current, isLoading: false };
    } catch (error) {
      contextRef.current = {
        ...contextRef.current,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to refresh context'
      };
    }
  }, [projectId]);

  /**
   * Gets conversation history
   */
  const getConversationHistory = useCallback(() => {
    return advancedContextManager.getConversationHistory(sessionId);
  }, [sessionId]);

  /**
   * Gets project context snapshot
   */
  const getProjectContext = useCallback(() => {
    return advancedContextManager.getProjectContext(projectId);
  }, [projectId]);

  /**
   * Gets document context
   */
  const getDocumentContext = useCallback(() => {
    if (!documentId) return null;
    return advancedContextManager.getDocumentContext(sessionId, documentId);
  }, [sessionId, documentId]);

  /**
   * Gets memory usage statistics
   */
  const getMemoryStats = useCallback(() => {
    return advancedContextManager.getMemoryStats();
  }, []);

  /**
   * Handles editor content changes
   */
  const handleEditorChange = useCallback((
    content: string,
    cursorPosition: number,
    selectedText?: string
  ) => {
    updateDocumentContext(content, cursorPosition, selectedText);
  }, [updateDocumentContext]);

  /**
   * Handles editor selection changes
   */
  const handleSelectionChange = useCallback((
    content: string,
    cursorPosition: number,
    selectedText?: string
  ) => {
    // For selection changes, use a shorter debounce
    if (!documentId || !enableRealTimeSync) return;

    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }

    updateTimeoutRef.current = setTimeout(() => {
      AIChatService.updateDocumentContext(
        sessionId,
        documentId,
        content,
        cursorPosition,
        selectedText,
        200 // Shorter debounce for selections
      );
    }, 200);
  }, [sessionId, documentId, enableRealTimeSync]);

  /**
   * Handles project context changes (characters, locations, etc.)
   */
  const handleProjectChange = useCallback(async () => {
    await refreshProjectContext();
  }, [refreshProjectContext]);

  // Initialize context management on mount
  useEffect(() => {
    const initializeContext = async () => {
      try {
        contextRef.current = { ...contextRef.current, isLoading: true, error: null };
        
        // Initialize the advanced context manager
        await advancedContextManager.initializeSession(sessionId, projectId);
        
        contextRef.current = { ...contextRef.current, isLoading: false };
      } catch (error) {
        contextRef.current = {
          ...contextRef.current,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to initialize context'
        };
      }
    };

    initializeContext();

    // Cleanup on unmount
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      
      // Note: We don't cleanup the session here as it might be used by other components
      // The session cleanup should be handled by the parent component or route change
    };
  }, [sessionId, projectId]);

  // Update context state periodically
  useEffect(() => {
    if (!enableRealTimeSync) return;

    const updateContextState = () => {
      try {
        const optimizedContext = getOptimizedContext();
        contextRef.current = {
          ...contextRef.current,
          conversationHistory: optimizedContext.conversationHistory,
          projectContext: optimizedContext.projectContext,
          documentContext: optimizedContext.documentContext,
          totalTokens: optimizedContext.totalTokens
        };
      } catch (error) {
        console.warn('Failed to update context state:', error);
      }
    };

    // Update immediately
    updateContextState();

    // Set up periodic updates
    const interval = setInterval(updateContextState, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [getOptimizedContext, enableRealTimeSync]);

  return {
    // State
    context: contextRef.current,
    
    // Actions
    updateDocumentContext,
    refreshProjectContext,
    handleEditorChange,
    handleSelectionChange,
    handleProjectChange,
    
    // Getters
    getOptimizedContext,
    getConversationHistory,
    getProjectContext,
    getDocumentContext,
    getMemoryStats,
    
    // Utilities
    isLoading: contextRef.current.isLoading,
    error: contextRef.current.error
  };
}

/**
 * Hook for managing context cleanup
 */
export function useContextCleanup(sessionId: string) {
  useEffect(() => {
    return () => {
      // Cleanup context when component unmounts
      try {
        advancedContextManager.cleanupSession(sessionId);
      } catch (error) {
        console.warn('Failed to cleanup context:', error);
      }
    };
  }, [sessionId]);
}

/**
 * Hook for monitoring context performance
 */
export function useContextPerformance() {
  const getPerformanceMetrics = useCallback(() => {
    const memoryStats = advancedContextManager.getMemoryStats();
    
    return {
      memoryUsage: {
        cachedProjects: memoryStats.cachedProjects,
        totalMessages: memoryStats.totalMessages,
        documentContexts: memoryStats.documentContexts,
        pendingUpdates: memoryStats.pendingUpdates
      },
      recommendations: {
        shouldCleanup: memoryStats.totalMessages > 1000,
        shouldOptimize: memoryStats.pendingUpdates > 10,
        memoryPressure: memoryStats.cachedProjects > 5 ? 'high' : 'normal'
      }
    };
  }, []);

  return {
    getPerformanceMetrics
  };
}