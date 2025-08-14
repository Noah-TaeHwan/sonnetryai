import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AutoSaveManager } from '../auto-save';
import { documentService } from '../database';
import { OfflineStorageManager } from '../offline-storage';

// Mock dependencies
vi.mock('../database', () => ({
  documentService: {
    updateDocument: vi.fn(),
    getDocument: vi.fn()
  }
}));

vi.mock('../offline-storage', () => ({
  OfflineStorageManager: {
    saveOffline: vi.fn(),
    removeOfflineDocument: vi.fn(),
    getOfflineDocument: vi.fn()
  }
}));

// Mock navigator.onLine
Object.defineProperty(navigator, 'onLine', {
  writable: true,
  value: true
});

describe('AutoSaveManager', () => {
  let autoSaveManager: AutoSaveManager;
  const mockDocumentId = 'doc-123';
  const mockProjectId = 'proj-456';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    
    // Reset navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });

    autoSaveManager = new AutoSaveManager(mockDocumentId, mockProjectId, {
      debounceMs: 1000,
      maxRetries: 2,
      retryDelayMs: 2000,
      enableOfflineMode: true
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    autoSaveManager.destroy();
  });

  describe('Content Change Handling', () => {
    it('should debounce content changes', async () => {
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);
      mockUpdateDocument.mockResolvedValue({ id: mockDocumentId } as any);

      // Trigger multiple rapid changes
      autoSaveManager.handleContentChange('content 1');
      autoSaveManager.handleContentChange('content 2');
      autoSaveManager.handleContentChange('content 3');

      // Should not save immediately
      expect(mockUpdateDocument).not.toHaveBeenCalled();

      // Fast-forward past debounce time
      vi.advanceTimersByTime(1000);
      await vi.runAllTimersAsync();

      // Should save only once with the latest content
      expect(mockUpdateDocument).toHaveBeenCalledTimes(1);
      expect(mockUpdateDocument).toHaveBeenCalledWith(mockDocumentId, {
        content: 'content 3',
        updated_at: expect.any(String)
      });
    });

    it('should not save if content has not changed', () => {
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);
      
      // Set initial content
      autoSaveManager.handleContentChange('initial content');
      vi.advanceTimersByTime(1000);
      
      // Try to save same content again
      autoSaveManager.handleContentChange('initial content');
      vi.advanceTimersByTime(1000);

      // Should not trigger save for unchanged content
      expect(mockUpdateDocument).not.toHaveBeenCalled();
    });
  });

  describe('Online Save', () => {
    it('should save successfully when online', async () => {
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);
      mockUpdateDocument.mockResolvedValue({ id: mockDocumentId } as any);

      const saveStateListener = vi.fn();
      autoSaveManager.subscribe(saveStateListener);

      autoSaveManager.handleContentChange('test content');
      vi.advanceTimersByTime(1000);
      await vi.runAllTimersAsync();

      expect(mockUpdateDocument).toHaveBeenCalledWith(mockDocumentId, {
        content: 'test content',
        updated_at: expect.any(String)
      });

      // Check save state updates
      expect(saveStateListener).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'saving'
        })
      );

      expect(saveStateListener).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'saved',
          pendingChanges: false
        })
      );
    });

    it('should handle save errors with retry', async () => {
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);
      mockUpdateDocument.mockRejectedValue(new Error('Network error'));

      const saveStateListener = vi.fn();
      autoSaveManager.subscribe(saveStateListener);

      autoSaveManager.handleContentChange('test content');
      vi.advanceTimersByTime(1000);
      await vi.runAllTimersAsync();

      // Should attempt retry
      expect(mockUpdateDocument).toHaveBeenCalledTimes(1);
      
      // Fast-forward retry delay
      vi.advanceTimersByTime(2000);
      await vi.runAllTimersAsync();

      // Should retry
      expect(mockUpdateDocument).toHaveBeenCalledTimes(2);
    });
  });

  describe('Offline Mode', () => {
    beforeEach(() => {
      // Simulate offline
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });
    });

    it('should save offline when connection is lost', async () => {
      const mockSaveOffline = vi.mocked(OfflineStorageManager.saveOffline);
      
      const saveStateListener = vi.fn();
      autoSaveManager.subscribe(saveStateListener);

      autoSaveManager.handleContentChange('offline content');
      vi.advanceTimersByTime(1000);
      await vi.runAllTimersAsync();

      expect(mockSaveOffline).toHaveBeenCalledWith(
        mockDocumentId,
        mockProjectId,
        'offline content',
        expect.any(Number)
      );

      expect(saveStateListener).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'offline',
          pendingChanges: false
        })
      );
    });

    it('should sync offline changes when connection is restored', async () => {
      const mockGetOfflineDocument = vi.mocked(OfflineStorageManager.getOfflineDocument);
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);
      const mockRemoveOfflineDocument = vi.mocked(OfflineStorageManager.removeOfflineDocument);

      mockGetOfflineDocument.mockReturnValue({
        id: mockDocumentId,
        projectId: mockProjectId,
        content: 'offline content',
        lastModified: new Date().toISOString(),
        version: 1
      });

      mockUpdateDocument.mockResolvedValue({ id: mockDocumentId } as any);

      // Simulate connection restored
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });

      // Trigger online event
      window.dispatchEvent(new Event('online'));
      await vi.runAllTimersAsync();

      expect(mockUpdateDocument).toHaveBeenCalledWith(mockDocumentId, {
        content: 'offline content',
        updated_at: expect.any(String)
      });

      expect(mockRemoveOfflineDocument).toHaveBeenCalledWith(mockDocumentId);
    });
  });

  describe('Conflict Resolution', () => {
    it('should detect conflicts based on timestamps', async () => {
      const mockGetDocument = vi.mocked(documentService.getDocument);
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);

      // Mock server document that was updated after our last save
      const futureDate = new Date(Date.now() + 60000); // 1 minute in future
      mockGetDocument.mockResolvedValue({
        id: mockDocumentId,
        content: 'server content',
        updated_at: futureDate.toISOString()
      } as any);

      mockUpdateDocument.mockResolvedValue({ id: mockDocumentId } as any);

      // Set a last saved time in the past
      autoSaveManager['saveState'].lastSaved = new Date(Date.now() - 60000);

      autoSaveManager.handleContentChange('local content that is much longer than server content');
      vi.advanceTimersByTime(1000);
      await vi.runAllTimersAsync();

      // Should still save local content (prefer local for longer content)
      expect(mockUpdateDocument).toHaveBeenCalledWith(mockDocumentId, {
        content: 'local content that is much longer than server content',
        updated_at: expect.any(String)
      });
    });
  });

  describe('Force Save', () => {
    it('should save immediately when force save is called', async () => {
      const mockUpdateDocument = vi.mocked(documentService.updateDocument);
      mockUpdateDocument.mockResolvedValue({ id: mockDocumentId } as any);

      autoSaveManager.handleContentChange('force save content');
      
      // Call force save before debounce timer
      const result = await autoSaveManager.forceSave();

      expect(result).toBe(true);
      expect(mockUpdateDocument).toHaveBeenCalledWith(mockDocumentId, {
        content: 'force save content',
        updated_at: expect.any(String)
      });
    });
  });

  describe('State Management', () => {
    it('should track unsaved changes correctly', () => {
      expect(autoSaveManager.hasUnsavedChanges()).toBe(false);

      autoSaveManager.handleContentChange('new content');
      expect(autoSaveManager.hasUnsavedChanges()).toBe(true);
    });

    it('should notify subscribers of state changes', () => {
      const listener = vi.fn();
      const unsubscribe = autoSaveManager.subscribe(listener);

      autoSaveManager.handleContentChange('test content');

      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          pendingChanges: true
        })
      );

      unsubscribe();
      
      // Should not call listener after unsubscribe
      listener.mockClear();
      autoSaveManager.handleContentChange('more content');
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('Cleanup', () => {
    it('should clean up timers and listeners on destroy', () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
      
      autoSaveManager.handleContentChange('content');
      autoSaveManager.destroy();

      expect(clearTimeoutSpy).toHaveBeenCalled();
    });
  });
});