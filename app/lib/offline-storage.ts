/**
 * Offline Storage Manager
 * Handles data persistence when network is unavailable
 */

export interface OfflineQueueItem {
  id: string;
  type: 'create' | 'update' | 'delete';
  table: string;
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface SyncStatus {
  isOnline: boolean;
  lastSync: Date | null;
  pendingOperations: number;
  failedOperations: number;
  syncInProgress: boolean;
}

export class OfflineStorageManager {
  private readonly QUEUE_KEY = 'sonnetryai_offline_queue';
  private readonly SYNC_STATUS_KEY = 'sonnetryai_sync_status';
  private syncQueue: OfflineQueueItem[] = [];
  private syncInProgress = false;
  private retryTimer: NodeJS.Timeout | null = null;

  constructor() {
    // Only initialize in browser environment
    if (typeof window !== 'undefined') {
      this.loadQueue();
      this.setupNetworkListeners();
      this.setupPeriodicSync();
    }
  }

  /**
   * Setup network connectivity listeners
   */
  private setupNetworkListeners(): void {
    window.addEventListener('online', () => {
      console.log('Network connection restored');
      this.handleNetworkReconnection();
    });

    window.addEventListener('offline', () => {
      console.log('Network connection lost');
      this.handleNetworkDisconnection();
    });
  }

  /**
   * Setup periodic sync attempts
   */
  private setupPeriodicSync(): void {
    // Try to sync every 30 seconds when online
    setInterval(() => {
      if (navigator.onLine && this.syncQueue.length > 0) {
        this.syncPendingOperations();
      }
    }, 30000);
  }

  /**
   * Load sync queue from localStorage
   */
  private loadQueue(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      this.syncQueue = [];
      return;
    }

    try {
      const stored = localStorage.getItem(this.QUEUE_KEY);
      if (stored) {
        this.syncQueue = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load offline queue:', error);
      this.syncQueue = [];
    }
  }

  /**
   * Save sync queue to localStorage
   */
  private saveQueue(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(this.QUEUE_KEY, JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('Failed to save offline queue:', error);
    }
  }

  /**
   * Add operation to sync queue
   */
  queueOperation(
    type: 'create' | 'update' | 'delete',
    table: string,
    data: any,
    maxRetries: number = 3
  ): string {
    const operation: OfflineQueueItem = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      table,
      data,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries
    };

    this.syncQueue.push(operation);
    this.saveQueue();

    // Try immediate sync if online (only in browser)
    if (typeof window !== 'undefined' && navigator.onLine) {
      this.syncPendingOperations();
    }

    return operation.id;
  }

  /**
   * Remove operation from queue
   */
  private removeFromQueue(operationId: string): void {
    this.syncQueue = this.syncQueue.filter(op => op.id !== operationId);
    this.saveQueue();
  }

  /**
   * Handle network reconnection
   */
  private async handleNetworkReconnection(): Promise<void> {
    console.log('Attempting to sync pending operations...');
    
    // Show user notification
    this.showSyncNotification('인터넷 연결이 복구되었습니다. 데이터를 동기화합니다...', 'info');
    
    // Start sync process
    await this.syncPendingOperations();
  }

  /**
   * Handle network disconnection
   */
  private handleNetworkDisconnection(): void {
    console.log('Network disconnected, switching to offline mode');
    
    // Show user notification
    this.showSyncNotification('오프라인 모드로 전환되었습니다. 작업 내용은 안전하게 저장됩니다.', 'warning');
    
    // Cancel any ongoing sync
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  /**
   * Sync all pending operations
   */
  async syncPendingOperations(): Promise<void> {
    if (this.syncInProgress || this.syncQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;
    console.log(`Syncing ${this.syncQueue.length} pending operations...`);

    const successfulSyncs: string[] = [];
    const failedSyncs: OfflineQueueItem[] = [];

    for (const operation of this.syncQueue) {
      try {
        await this.syncSingleOperation(operation);
        successfulSyncs.push(operation.id);
        console.log(`Successfully synced operation: ${operation.id}`);
      } catch (error) {
        console.error(`Failed to sync operation ${operation.id}:`, error);
        
        operation.retryCount++;
        if (operation.retryCount >= operation.maxRetries) {
          console.error(`Operation ${operation.id} exceeded max retries, removing from queue`);
          successfulSyncs.push(operation.id); // Remove from queue
        } else {
          failedSyncs.push(operation);
        }
      }
    }

    // Remove successful operations from queue
    successfulSyncs.forEach(id => this.removeFromQueue(id));

    // Update sync status
    this.updateSyncStatus();

    this.syncInProgress = false;

    // Show completion notification
    if (successfulSyncs.length > 0) {
      this.showSyncNotification(
        `${successfulSyncs.length}개의 작업이 성공적으로 동기화되었습니다.`,
        'success'
      );
    }

    if (failedSyncs.length > 0) {
      this.showSyncNotification(
        `${failedSyncs.length}개의 작업 동기화에 실패했습니다. 다시 시도합니다.`,
        'warning'
      );
      
      // Schedule retry
      this.scheduleRetry();
    }
  }

  /**
   * Sync a single operation
   */
  private async syncSingleOperation(operation: OfflineQueueItem): Promise<void> {
    // This would normally sync with Supabase, but for now we'll simulate
    // In a real implementation, this would call the appropriate Supabase methods
    
    switch (operation.table) {
      case 'projects':
        await this.syncProject(operation);
        break;
      case 'documents':
        await this.syncDocument(operation);
        break;
      case 'characters':
        await this.syncCharacter(operation);
        break;
      case 'locations':
        await this.syncLocation(operation);
        break;
      default:
        throw new Error(`Unknown table: ${operation.table}`);
    }
  }

  /**
   * Sync project operation
   */
  private async syncProject(operation: OfflineQueueItem): Promise<void> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // In real implementation, this would call Supabase
    console.log(`Syncing project ${operation.type}:`, operation.data);
    
    // For now, just simulate success
    // Real implementation would be:
    // const { supabase } = await import('./supabase');
    // switch (operation.type) {
    //   case 'create':
    //     await supabase.from('projects').insert(operation.data);
    //     break;
    //   case 'update':
    //     await supabase.from('projects').update(operation.data).eq('id', operation.data.id);
    //     break;
    //   case 'delete':
    //     await supabase.from('projects').delete().eq('id', operation.data.id);
    //     break;
    // }
  }

  /**
   * Sync document operation
   */
  private async syncDocument(operation: OfflineQueueItem): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 100));
    console.log(`Syncing document ${operation.type}:`, operation.data);
  }

  /**
   * Sync character operation
   */
  private async syncCharacter(operation: OfflineQueueItem): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 100));
    console.log(`Syncing character ${operation.type}:`, operation.data);
  }

  /**
   * Sync location operation
   */
  private async syncLocation(operation: OfflineQueueItem): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 100));
    console.log(`Syncing location ${operation.type}:`, operation.data);
  }

  /**
   * Schedule retry for failed operations
   */
  private scheduleRetry(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
    }

    // Exponential backoff: 1min, 2min, 4min, etc.
    const retryDelay = Math.min(60000 * Math.pow(2, this.getMaxRetryCount()), 300000); // Max 5 minutes
    
    this.retryTimer = setTimeout(() => {
      if (navigator.onLine) {
        this.syncPendingOperations();
      }
    }, retryDelay);
  }

  /**
   * Get maximum retry count from current queue
   */
  private getMaxRetryCount(): number {
    return Math.max(...this.syncQueue.map(op => op.retryCount), 0);
  }

  /**
   * Update sync status
   */
  private updateSyncStatus(): void {
    const status: SyncStatus = {
      isOnline: navigator.onLine,
      lastSync: this.syncQueue.length === 0 ? new Date() : null,
      pendingOperations: this.syncQueue.length,
      failedOperations: this.syncQueue.filter(op => op.retryCount > 0).length,
      syncInProgress: this.syncInProgress
    };

    try {
      localStorage.setItem(this.SYNC_STATUS_KEY, JSON.stringify(status));
    } catch (error) {
      console.error('Failed to save sync status:', error);
    }

    // Dispatch event for UI updates
    window.dispatchEvent(new CustomEvent('sync-status-changed', { detail: status }));
  }

  /**
   * Get current sync status
   */
  getSyncStatus(): SyncStatus {
    try {
      const stored = localStorage.getItem(this.SYNC_STATUS_KEY);
      if (stored) {
        const status = JSON.parse(stored);
        return {
          ...status,
          lastSync: status.lastSync ? new Date(status.lastSync) : null,
          isOnline: navigator.onLine, // Always use current online status
          syncInProgress: this.syncInProgress // Always use current sync status
        };
      }
    } catch (error) {
      console.error('Failed to load sync status:', error);
    }

    return {
      isOnline: navigator.onLine,
      lastSync: null,
      pendingOperations: this.syncQueue.length,
      failedOperations: 0,
      syncInProgress: this.syncInProgress
    };
  }

  /**
   * Force sync now (if online)
   */
  async forcSync(): Promise<void> {
    if (!navigator.onLine) {
      throw new Error('Cannot sync while offline');
    }

    await this.syncPendingOperations();
  }

  /**
   * Clear all pending operations (use with caution)
   */
  clearQueue(): void {
    this.syncQueue = [];
    this.saveQueue();
    this.updateSyncStatus();
  }

  /**
   * Get pending operations count
   */
  getPendingCount(): number {
    return this.syncQueue.length;
  }

  /**
   * Get pending operations for display
   */
  getPendingOperations(): OfflineQueueItem[] {
    return [...this.syncQueue];
  }

  /**
   * Show sync notification to user
   */
  private showSyncNotification(message: string, type: 'info' | 'success' | 'warning' | 'error'): void {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 max-w-sm transition-all duration-300 ${
      type === 'success' ? 'bg-green-500 text-white' :
      type === 'warning' ? 'bg-yellow-500 text-black' :
      type === 'error' ? 'bg-red-500 text-white' :
      'bg-blue-500 text-white'
    }`;

    // Add icon based on type
    const icon = type === 'success' ? '✅' :
                type === 'warning' ? '⚠️' :
                type === 'error' ? '❌' :
                'ℹ️';

    notification.innerHTML = `
      <div class="flex items-center space-x-2">
        <span class="text-lg">${icon}</span>
        <span class="text-sm">${message}</span>
      </div>
    `;

    document.body.appendChild(notification);

    // Auto-remove after delay
    const delay = type === 'error' ? 8000 : 4000;
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
          notification.parentNode?.removeChild(notification);
        }, 300);
      }
    }, delay);
  }

  /**
   * Check if operation exists in queue
   */
  hasOperation(table: string, dataId: string): boolean {
    return this.syncQueue.some(op => 
      op.table === table && 
      (op.data.id === dataId || op.data === dataId)
    );
  }

  /**
   * Update existing operation in queue
   */
  updateQueuedOperation(table: string, dataId: string, newData: any): boolean {
    const operationIndex = this.syncQueue.findIndex(op => 
      op.table === table && 
      (op.data.id === dataId || op.data === dataId)
    );

    if (operationIndex >= 0) {
      this.syncQueue[operationIndex].data = newData;
      this.syncQueue[operationIndex].timestamp = Date.now();
      this.saveQueue();
      return true;
    }

    return false;
  }

  /**
   * Get storage usage for offline data
   */
  getStorageUsage(): {
    queueSize: number;
    queueSizeBytes: number;
    estimatedSyncTime: number;
  } {
    const queueData = JSON.stringify(this.syncQueue);
    const queueSizeBytes = new Blob([queueData]).size;
    
    // Estimate sync time (100ms per operation + network overhead)
    const estimatedSyncTime = this.syncQueue.length * 200;

    return {
      queueSize: this.syncQueue.length,
      queueSizeBytes,
      estimatedSyncTime
    };
  }

  /**
   * Cleanup old failed operations
   */
  cleanupOldOperations(maxAge: number = 7 * 24 * 60 * 60 * 1000): void {
    const cutoffTime = Date.now() - maxAge;
    const initialCount = this.syncQueue.length;
    
    this.syncQueue = this.syncQueue.filter(op => 
      op.timestamp > cutoffTime || op.retryCount < op.maxRetries
    );

    if (this.syncQueue.length < initialCount) {
      console.log(`Cleaned up ${initialCount - this.syncQueue.length} old operations`);
      this.saveQueue();
      this.updateSyncStatus();
    }
  }

  /**
   * Destroy the offline storage manager
   */
  destroy(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    window.removeEventListener('online', this.handleNetworkReconnection);
    window.removeEventListener('offline', this.handleNetworkDisconnection);
  }

  // Static methods for document-specific offline storage
  private static readonly OFFLINE_DOCS_KEY = 'sonnetryai_offline_docs';

  /**
   * Save document content offline
   */
  static saveOffline(documentId: string, projectId: string, content: string): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }

    try {
      const offlineDocs = this.getOfflineDocuments();
      offlineDocs[documentId] = {
        documentId,
        projectId,
        content,
        lastModified: new Date().toISOString(),
        syncStatus: 'pending'
      };

      localStorage.setItem(this.OFFLINE_DOCS_KEY, JSON.stringify(offlineDocs));
      console.log('📱 [OFFLINE_STORAGE] Document saved offline:', documentId);
    } catch (error) {
      console.error('❌ [OFFLINE_STORAGE] Failed to save offline document:', error);
    }
  }

  /**
   * Get offline document
   */
  static getOfflineDocument(documentId: string): { documentId: string; projectId: string; content: string; lastModified: string; syncStatus: string } | null {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const offlineDocs = this.getOfflineDocuments();
      return offlineDocs[documentId] || null;
    } catch (error) {
      console.error('❌ [OFFLINE_STORAGE] Failed to get offline document:', error);
      return null;
    }
  }

  /**
   * Remove offline document
   */
  static removeOfflineDocument(documentId: string): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }

    try {
      const offlineDocs = this.getOfflineDocuments();
      if (offlineDocs[documentId]) {
        delete offlineDocs[documentId];
        localStorage.setItem(this.OFFLINE_DOCS_KEY, JSON.stringify(offlineDocs));
        console.log('🗑️ [OFFLINE_STORAGE] Offline document removed:', documentId);
      }
    } catch (error) {
      console.error('❌ [OFFLINE_STORAGE] Failed to remove offline document:', error);
    }
  }

  /**
   * Get all offline documents
   */
  private static getOfflineDocuments(): Record<string, any> {
    try {
      const stored = localStorage.getItem(this.OFFLINE_DOCS_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('❌ [OFFLINE_STORAGE] Failed to load offline documents:', error);
      return {};
    }
  }

  /**
   * Get all offline document IDs
   */
  static getAllOfflineDocuments(): string[] {
    return Object.keys(this.getOfflineDocuments());
  }

  /**
   * Clear all offline documents
   */
  static clearAllOfflineDocuments(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.removeItem(this.OFFLINE_DOCS_KEY);
      console.log('🧹 [OFFLINE_STORAGE] All offline documents cleared');
    } catch (error) {
      console.error('❌ [OFFLINE_STORAGE] Failed to clear offline documents:', error);
    }
  }
}

// Global instance
export const offlineStorageManager = new OfflineStorageManager();