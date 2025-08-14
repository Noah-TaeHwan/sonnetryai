/**
 * Enhanced Auto-Save Hook
 * Provides auto-save functionality with undo/redo, word count, and status tracking
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { dataService } from './data-service-adapter';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'offline' | 'pending';

export interface SaveState {
  status: SaveStatus;
  lastSaved?: Date;
  error?: string;
  pendingChanges: boolean;
  wordCount: number;
  characterCount: number;
}

export interface HistoryEntry {
  content: string;
  timestamp: number;
  cursorPosition: number;
}

export interface AutoSaveOptions {
  debounceMs?: number;
  maxRetries?: number;
  enableOfflineMode?: boolean;
  maxHistorySize?: number;
}

export function useEnhancedAutoSave(
  documentId: string,
  projectId: string,
  initialContent: string = '',
  options: AutoSaveOptions = {}
) {
  const {
    debounceMs = 2000,
    maxRetries = 3,
    enableOfflineMode = true,
    maxHistorySize = 50
  } = options;

  // State
  const [content, setContent] = useState(initialContent);
  const [saveState, setSaveState] = useState<SaveState>({
    status: 'saved',
    pendingChanges: false,
    wordCount: countWords(initialContent),
    characterCount: initialContent.length
  });

  // History for undo/redo
  const [history, setHistory] = useState<HistoryEntry[]>([
    { content: initialContent, timestamp: Date.now(), cursorPosition: 0 }
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Refs
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const retryCount = useRef(0);
  const lastSavedContent = useRef(initialContent);

  // Word count utility
  function countWords(text: string): number {
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
  }

  // Update save state
  const updateSaveState = useCallback((updates: Partial<SaveState>) => {
    setSaveState(prev => ({ ...prev, ...updates }));
  }, []);

  // Add to history
  const addToHistory = useCallback((newContent: string, cursorPosition: number = 0) => {
    setHistory(prev => {
      const newEntry: HistoryEntry = {
        content: newContent,
        timestamp: Date.now(),
        cursorPosition
      };

      // Remove entries after current index (when adding new entry after undo)
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newEntry);

      // Limit history size
      if (newHistory.length > maxHistorySize) {
        newHistory.shift();
        return newHistory;
      }

      return newHistory;
    });

    setHistoryIndex(prev => Math.min(prev + 1, maxHistorySize - 1));
  }, [historyIndex, maxHistorySize]);

  // Save to database
  const saveToDatabase = useCallback(async (contentToSave: string) => {
    try {
      updateSaveState({ status: 'saving' });
      
      await dataService.updateDocument(documentId, {
        content: contentToSave
      });

      lastSavedContent.current = contentToSave;
      retryCount.current = 0;
      
      updateSaveState({
        status: 'saved',
        lastSaved: new Date(),
        pendingChanges: false,
        error: undefined
      });

    } catch (error) {
      console.error('Auto-save failed:', error);
      
      if (retryCount.current < maxRetries) {
        retryCount.current++;
        updateSaveState({ 
          status: 'error',
          error: `Save failed, retrying... (${retryCount.current}/${maxRetries})`
        });
        
        // Retry after delay
        setTimeout(() => saveToDatabase(contentToSave), 2000 * retryCount.current);
      } else {
        updateSaveState({
          status: 'error',
          error: 'Save failed after multiple attempts',
          pendingChanges: true
        });
      }
    }
  }, [documentId, maxRetries, updateSaveState]);

  // Handle content change
  const handleContentChange = useCallback((newContent: string, cursorPosition?: number) => {
    setContent(newContent);
    
    // Update word and character counts
    const wordCount = countWords(newContent);
    const characterCount = newContent.length;
    
    updateSaveState({
      wordCount,
      characterCount,
      pendingChanges: newContent !== lastSavedContent.current,
      status: newContent !== lastSavedContent.current ? 'pending' : 'saved'
    });

    // Add to history if content actually changed
    if (newContent !== history[historyIndex]?.content) {
      addToHistory(newContent, cursorPosition || 0);
    }

    // Debounced auto-save
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      if (newContent !== lastSavedContent.current) {
        saveToDatabase(newContent);
      }
    }, debounceMs);
  }, [history, historyIndex, addToHistory, saveToDatabase, debounceMs, updateSaveState]);

  // Force save
  const forceSave = useCallback(async () => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    if (content !== lastSavedContent.current) {
      await saveToDatabase(content);
    }
  }, [content, saveToDatabase]);

  // Undo
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const entry = history[newIndex];
      
      if (entry) {
        setContent(entry.content);
        setHistoryIndex(newIndex);
        
        updateSaveState({
          wordCount: countWords(entry.content),
          characterCount: entry.content.length,
          pendingChanges: entry.content !== lastSavedContent.current
        });

        return {
          content: entry.content,
          cursorPosition: entry.cursorPosition
        };
      }
    }
    return null;
  }, [history, historyIndex, updateSaveState]);

  // Redo
  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const entry = history[newIndex];
      
      if (entry) {
        setContent(entry.content);
        setHistoryIndex(newIndex);
        
        updateSaveState({
          wordCount: countWords(entry.content),
          characterCount: entry.content.length,
          pendingChanges: entry.content !== lastSavedContent.current
        });

        return {
          content: entry.content,
          cursorPosition: entry.cursorPosition
        };
      }
    }
    return null;
  }, [history, historyIndex, updateSaveState]);

  // Check if undo/redo is available
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  // Keyboard shortcut handler
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 's':
          e.preventDefault();
          forceSave();
          break;
        case 'z':
          if (e.shiftKey) {
            e.preventDefault();
            redo();
          } else {
            e.preventDefault();
            undo();
          }
          break;
        case 'y':
          e.preventDefault();
          redo();
          break;
      }
    }
  }, [forceSave, undo, redo]);

  // Set up keyboard shortcuts
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  // Auto-save on page unload
  useEffect(() => {
    // Only add event listeners in browser environment
    if (typeof window === 'undefined') return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveState.pendingChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        forceSave(); // Attempt to save
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveState.pendingChanges, forceSave]);

  // Network status monitoring
  useEffect(() => {
    // Only add event listeners in browser environment
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      if (saveState.pendingChanges) {
        saveToDatabase(content);
      }
    };

    const handleOffline = () => {
      updateSaveState({ status: 'offline' });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [content, saveState.pendingChanges, saveToDatabase, updateSaveState]);

  return {
    content,
    saveState,
    handleContentChange,
    forceSave,
    undo,
    redo,
    canUndo,
    canRedo,
    
    // Statistics
    wordCount: saveState.wordCount,
    characterCount: saveState.characterCount,
    
    // History info
    historySize: history.length,
    historyIndex,
    
    // Utility functions
    getSaveStatusText: () => {
      switch (saveState.status) {
        case 'saved':
          return saveState.lastSaved 
            ? `Saved at ${saveState.lastSaved.toLocaleTimeString()}`
            : 'Saved';
        case 'saving':
          return 'Saving...';
        case 'pending':
          return 'Unsaved changes';
        case 'error':
          return saveState.error || 'Save error';
        case 'offline':
          return 'Offline - changes saved locally';
        default:
          return '';
      }
    },
    
    getSaveStatusColor: () => {
      switch (saveState.status) {
        case 'saved':
          return 'text-green-500';
        case 'saving':
          return 'text-blue-500';
        case 'pending':
          return 'text-yellow-500';
        case 'error':
          return 'text-red-500';
        case 'offline':
          return 'text-orange-500';
        default:
          return 'text-gray-500';
      }
    }
  };
}