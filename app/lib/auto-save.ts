import { useState, useEffect } from 'react';
import { documentService } from './database';
import { OfflineStorageManager } from './offline-storage';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'offline';

export interface AutoSaveOptions {
  debounceMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
  enableOfflineMode?: boolean;
}

export interface SaveState {
  status: SaveStatus;
  lastSaved?: Date;
  error?: string;
  pendingChanges: boolean;
  version: number;
}

export interface ConflictResolution {
  type: 'local' | 'remote' | 'merge';
  resolvedContent?: string;
}

export class AutoSaveManager {
  private documentId: string;
  private projectId: string;
  private options: Required<AutoSaveOptions>;
  private saveState: SaveState;
  private debounceTimer: NodeJS.Timeout | null = null;
  private retryTimer: NodeJS.Timeout | null = null;
  private currentRetries = 0;
  private isOnline = navigator.onLine;
  private listeners: Set<(state: SaveState) => void> = new Set();
  private lastSavedContent = '';
  private currentContent = '';

  constructor(
    documentId: string,
    projectId: string,
    options: AutoSaveOptions = {}
  ) {
    this.documentId = documentId;
    this.projectId = projectId;
    this.options = {
      debounceMs: 2000,
      maxRetries: 3,
      retryDelayMs: 5000,
      enableOfflineMode: true,
      ...options
    };

    this.saveState = {
      status: 'saved',
      pendingChanges: false,
      version: 1
    };

    this.setupOnlineStatusListener();
  }

  private setupOnlineStatusListener() {
    const handleOnline = () => {
      console.log('Connection restored - syncing offline changes');
      this.isOnline = true;
      this.syncOfflineChanges();
    };

    const handleOffline = () => {
      console.log('Connection lost - switching to offline mode');
      this.isOnline = false;
      this.updateSaveState({ status: 'offline' });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  // Subscribe to save state changes
  subscribe(listener: (state: SaveState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private updateSaveState(updates: Partial<SaveState>) {
    this.saveState = { ...this.saveState, ...updates };
    this.listeners.forEach(listener => listener(this.saveState));
  }

  // Main method to handle content changes
  handleContentChange(content: string) {
    this.currentContent = content;
    
    // Check if content actually changed
    if (content === this.lastSavedContent) {
      this.updateSaveState({ pendingChanges: false });
      return;
    }

    this.updateSaveState({ pendingChanges: true });

    // Clear existing debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Set new debounce timer
    this.debounceTimer = setTimeout(() => {
      this.performSave(content);
    }, this.options.debounceMs);
  }

  // Force immediate save (for manual save actions)
  async forceSave(): Promise<boolean> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    return this.performSave(this.currentContent);
  }

  private async performSave(content: string): Promise<boolean> {
    this.updateSaveState({ status: 'saving' });

    try {
      if (this.isOnline) {
        // Try online save first
        const success = await this.saveToServer(content);
        if (success) {
          this.lastSavedContent = content;
          this.currentRetries = 0;
          this.updateSaveState({
            status: 'saved',
            lastSaved: new Date(),
            pendingChanges: false,
            error: undefined,
            version: this.saveState.version + 1
          });

          // Remove from offline storage if it exists
          if (this.options.enableOfflineMode) {
            OfflineStorageManager.removeOfflineDocument(this.documentId);
          }

          return true;
        } else {
          throw new Error('Server save failed');
        }
      } else {
        // Save offline
        if (this.options.enableOfflineMode) {
          this.saveOffline(content);
          this.lastSavedContent = content;
          this.updateSaveState({
            status: 'offline',
            lastSaved: new Date(),
            pendingChanges: false,
            version: this.saveState.version + 1
          });
          return true;
        } else {
          throw new Error('Offline and no offline mode enabled');
        }
      }
    } catch (error) {
      console.error('Save failed:', error);
      this.handleSaveError(content, error as Error);
      return false;
    }
  }

  private async saveToServer(content: string): Promise<boolean> {
    try {
      // Check for conflicts before saving
      const currentDoc = await documentService.getDocument(this.documentId);
      if (currentDoc && this.hasConflict(currentDoc)) {
        const resolution = await this.resolveConflict(currentDoc, content);
        if (resolution.type === 'local') {
          content = content; // Use local content
        } else if (resolution.type === 'remote') {
          content = currentDoc.content || '';
          this.currentContent = content;
          this.lastSavedContent = content;
        } else if (resolution.type === 'merge' && resolution.resolvedContent) {
          content = resolution.resolvedContent;
          this.currentContent = content;
        }
      }

      const result = await documentService.updateDocument(this.documentId, {
        content,
        updated_at: new Date().toISOString()
      });

      return result !== null;
    } catch (error) {
      console.error('Server save error:', error);
      return false;
    }
  }

  private saveOffline(content: string) {
    OfflineStorageManager.saveOffline(
      this.documentId,
      this.projectId,
      content,
      this.saveState.version + 1
    );
  }

  private handleSaveError(content: string, error: Error) {
    this.currentRetries++;

    if (this.currentRetries <= this.options.maxRetries) {
      // Schedule retry
      this.retryTimer = setTimeout(() => {
        console.log(`Retrying save (attempt ${this.currentRetries}/${this.options.maxRetries})`);
        this.performSave(content);
      }, this.options.retryDelayMs);

      this.updateSaveState({
        status: 'saving',
        error: `Retrying... (${this.currentRetries}/${this.options.maxRetries})`
      });
    } else {
      // Max retries reached
      if (this.options.enableOfflineMode && !this.isOnline) {
        // Save offline as fallback
        this.saveOffline(content);
        this.updateSaveState({
          status: 'offline',
          lastSaved: new Date(),
          pendingChanges: false,
          error: 'Saved offline due to connection issues'
        });
      } else {
        this.updateSaveState({
          status: 'error',
          error: error.message,
          pendingChanges: true
        });
      }
      this.currentRetries = 0;
    }
  }

  private hasConflict(serverDoc: any): boolean {
    // Simple conflict detection based on version or timestamp
    const serverUpdated = new Date(serverDoc.updated_at);
    const lastSaved = this.saveState.lastSaved;
    
    if (!lastSaved) return false;
    
    // If server document was updated after our last save, there might be a conflict
    return serverUpdated > lastSaved;
  }

  private async resolveConflict(
    serverDoc: any, 
    localContent: string
  ): Promise<ConflictResolution> {
    // For MVP, we'll use a simple strategy:
    // 1. If local content is longer, prefer local
    // 2. If server content is longer, ask user
    // 3. Otherwise, prefer local (last writer wins)

    const serverContent = serverDoc.content || '';
    
    if (localContent.length > serverContent.length * 1.1) {
      // Local content is significantly longer, likely more recent
      return { type: 'local' };
    } else if (serverContent.length > localContent.length * 1.1) {
      // Server content is significantly longer, might be newer
      // In a real implementation, we'd show a conflict resolution UI
      console.warn('Conflict detected: server content is longer');
      return { type: 'remote' };
    } else {
      // Similar length, prefer local (last writer wins)
      return { type: 'local' };
    }
  }

  private async syncOfflineChanges() {
    if (!this.options.enableOfflineMode) return;

    const offlineDoc = OfflineStorageManager.getOfflineDocument(this.documentId);
    if (offlineDoc) {
      console.log('Syncing offline changes for document:', this.documentId);
      this.updateSaveState({ status: 'saving' });
      
      const success = await this.saveToServer(offlineDoc.content);
      if (success) {
        OfflineStorageManager.removeOfflineDocument(this.documentId);
        this.updateSaveState({
          status: 'saved',
          lastSaved: new Date(),
          pendingChanges: false
        });
      } else {
        this.updateSaveState({
          status: 'error',
          error: 'Failed to sync offline changes'
        });
      }
    }
  }

  // Get current save state
  getSaveState(): SaveState {
    return { ...this.saveState };
  }

  // Check if there are unsaved changes
  hasUnsavedChanges(): boolean {
    return this.saveState.pendingChanges;
  }

  // Cleanup method
  destroy() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
    }
    this.listeners.clear();
    
    window.removeEventListener('online', () => {});
    window.removeEventListener('offline', () => {});
  }
}

// Hook for using auto-save in React components
export function useAutoSave(
  documentId: string,
  projectId: string,
  options?: AutoSaveOptions
) {
  const [autoSaveManager] = useState(() => 
    new AutoSaveManager(documentId, projectId, options)
  );
  const [saveState, setSaveState] = useState<SaveState>(autoSaveManager.getSaveState());

  useEffect(() => {
    const unsubscribe = autoSaveManager.subscribe(setSaveState);
    return unsubscribe;
  }, [autoSaveManager]);

  useEffect(() => {
    return () => autoSaveManager.destroy();
  }, [autoSaveManager]);

  return {
    handleContentChange: (content: string) => autoSaveManager.handleContentChange(content),
    forceSave: () => autoSaveManager.forceSave(),
    saveState,
    hasUnsavedChanges: autoSaveManager.hasUnsavedChanges()
  };
}