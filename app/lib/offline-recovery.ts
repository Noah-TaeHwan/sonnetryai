/**
 * Offline detection and recovery system
 * Handles offline state, data preservation, and sync when back online
 */

import { getNetworkErrorHandler } from './network-error-handler';

interface OfflineData {
  id: string;
  type: 'document' | 'project' | 'settings' | 'chat';
  data: any;
  timestamp: number;
  action: 'create' | 'update' | 'delete';
  synced: boolean;
}

interface SyncResult {
  success: boolean;
  error?: string;
  syncedCount: number;
  failedCount: number;
}

class OfflineRecoveryManager {
  private storageKey = 'offline-data';
  private maxOfflineData = 1000;
  private syncInProgress = false;
  private syncListeners: ((result: SyncResult) => void)[] = [];

  constructor() {
    this.initializeOfflineHandling();
  }

  private initializeOfflineHandling() {
    const networkHandler = getNetworkErrorHandler();
    
    // Listen for network status changes
    networkHandler.onNetworkStatusChange((status) => {
      if (status.isOnline && !this.syncInProgress) {
        this.syncOfflineData();
      }
    });

    // Periodic sync attempt (every 30 seconds when online)
    setInterval(() => {
      if (networkHandler.getNetworkStatus().isOnline && !this.syncInProgress) {
        this.syncOfflineData();
      }
    }, 30000);
  }

  // Store data for offline use
  storeOfflineData(data: Omit<OfflineData, 'timestamp' | 'synced'>) {
    try {
      const offlineData: OfflineData = {
        ...data,
        timestamp: Date.now(),
        synced: false
      };

      const stored = this.getStoredData();
      stored.push(offlineData);

      // Remove old data if exceeding limit
      if (stored.length > this.maxOfflineData) {
        stored.splice(0, stored.length - this.maxOfflineData);
      }

      localStorage.setItem(this.storageKey, JSON.stringify(stored));
      
      console.debug('Stored offline data:', data.type, data.id);
    } catch (error) {
      console.error('Failed to store offline data:', error);
    }
  }

  // Get stored offline data
  getStoredData(): OfflineData[] {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to retrieve offline data:', error);
      return [];
    }
  }

  // Get unsynced data
  getUnsyncedData(): OfflineData[] {
    return this.getStoredData().filter(item => !item.synced);
  }

  // Mark data as synced
  markAsSynced(id: string) {
    try {
      const stored = this.getStoredData();
      const item = stored.find(item => item.id === id);
      if (item) {
        item.synced = true;
        localStorage.setItem(this.storageKey, JSON.stringify(stored));
      }
    } catch (error) {
      console.error('Failed to mark data as synced:', error);
    }
  }

  // Remove synced data (cleanup)
  cleanupSyncedData() {
    try {
      const stored = this.getStoredData();
      const unsynced = stored.filter(item => !item.synced);
      localStorage.setItem(this.storageKey, JSON.stringify(unsynced));
    } catch (error) {
      console.error('Failed to cleanup synced data:', error);
    }
  }

  // Sync offline data when back online
  async syncOfflineData(): Promise<SyncResult> {
    if (this.syncInProgress) {
      return { success: false, error: 'Sync already in progress', syncedCount: 0, failedCount: 0 };
    }

    this.syncInProgress = true;
    const unsyncedData = this.getUnsyncedData();
    
    if (unsyncedData.length === 0) {
      this.syncInProgress = false;
      return { success: true, syncedCount: 0, failedCount: 0 };
    }

    console.log(`Starting sync of ${unsyncedData.length} offline items`);

    let syncedCount = 0;
    let failedCount = 0;
    const networkHandler = getNetworkErrorHandler();

    // Group data by type for efficient syncing
    const groupedData = this.groupDataByType(unsyncedData);

    try {
      for (const [type, items] of Object.entries(groupedData)) {
        for (const item of items) {
          try {
            await this.syncSingleItem(item, networkHandler);
            this.markAsSynced(item.id);
            syncedCount++;
            
            // Small delay to prevent overwhelming the server
            await this.delay(100);
          } catch (error) {
            console.error(`Failed to sync ${type} item ${item.id}:`, error);
            failedCount++;
          }
        }
      }

      // Cleanup synced data
      this.cleanupSyncedData();

      const result: SyncResult = {
        success: failedCount === 0,
        syncedCount,
        failedCount
      };

      console.log(`Sync completed: ${syncedCount} synced, ${failedCount} failed`);
      this.notifySyncListeners(result);

      return result;

    } catch (error) {
      console.error('Sync process failed:', error);
      const result: SyncResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        syncedCount,
        failedCount: unsyncedData.length - syncedCount
      };
      
      this.notifySyncListeners(result);
      return result;
    } finally {
      this.syncInProgress = false;
    }
  }

  // Group data by type for efficient processing
  private groupDataByType(data: OfflineData[]): Record<string, OfflineData[]> {
    return data.reduce((groups, item) => {
      if (!groups[item.type]) {
        groups[item.type] = [];
      }
      groups[item.type].push(item);
      return groups;
    }, {} as Record<string, OfflineData[]>);
  }

  // Sync a single item
  private async syncSingleItem(item: OfflineData, networkHandler: any) {
    const { type, data, action } = item;

    switch (type) {
      case 'document':
        await this.syncDocument(data, action, networkHandler);
        break;
      case 'project':
        await this.syncProject(data, action, networkHandler);
        break;
      case 'settings':
        await this.syncSettings(data, action, networkHandler);
        break;
      case 'chat':
        await this.syncChat(data, action, networkHandler);
        break;
      default:
        throw new Error(`Unknown data type: ${type}`);
    }
  }

  // Sync document data
  private async syncDocument(data: any, action: string, networkHandler: any) {
    const url = `/api/documents/${data.id}`;
    
    switch (action) {
      case 'create':
        await networkHandler.fetchWithRetry(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        break;
      case 'update':
        await networkHandler.fetchWithRetry(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        break;
      case 'delete':
        await networkHandler.fetchWithRetry(url, {
          method: 'DELETE'
        });
        break;
    }
  }

  // Sync project data
  private async syncProject(data: any, action: string, networkHandler: any) {
    const url = `/api/projects/${data.id}`;
    
    switch (action) {
      case 'create':
        await networkHandler.fetchWithRetry(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        break;
      case 'update':
        await networkHandler.fetchWithRetry(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        break;
      case 'delete':
        await networkHandler.fetchWithRetry(url, {
          method: 'DELETE'
        });
        break;
    }
  }

  // Sync settings data
  private async syncSettings(data: any, action: string, networkHandler: any) {
    const url = '/api/user/settings';
    
    if (action === 'update') {
      await networkHandler.fetchWithRetry(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    }
  }

  // Sync chat data
  private async syncChat(data: any, action: string, networkHandler: any) {
    const url = `/api/chat/sessions/${data.sessionId}/messages`;
    
    if (action === 'create') {
      await networkHandler.fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    }
  }

  // Subscribe to sync events
  onSync(listener: (result: SyncResult) => void): () => void {
    this.syncListeners.push(listener);
    
    return () => {
      const index = this.syncListeners.indexOf(listener);
      if (index > -1) {
        this.syncListeners.splice(index, 1);
      }
    };
  }

  // Notify sync listeners
  private notifySyncListeners(result: SyncResult) {
    this.syncListeners.forEach(listener => {
      try {
        listener(result);
      } catch (error) {
        console.error('Error in sync listener:', error);
      }
    });
  }

  // Get sync status
  getSyncStatus() {
    const unsyncedData = this.getUnsyncedData();
    return {
      hasUnsyncedData: unsyncedData.length > 0,
      unsyncedCount: unsyncedData.length,
      syncInProgress: this.syncInProgress,
      lastSyncAttempt: this.getLastSyncAttempt()
    };
  }

  // Get last sync attempt timestamp
  private getLastSyncAttempt(): number | null {
    try {
      const timestamp = localStorage.getItem('last-sync-attempt');
      return timestamp ? parseInt(timestamp, 10) : null;
    } catch {
      return null;
    }
  }

  // Update last sync attempt
  private updateLastSyncAttempt() {
    try {
      localStorage.setItem('last-sync-attempt', Date.now().toString());
    } catch (error) {
      console.warn('Failed to update last sync attempt:', error);
    }
  }

  // Force sync
  async forceSync(): Promise<SyncResult> {
    this.updateLastSyncAttempt();
    return this.syncOfflineData();
  }

  // Clear all offline data
  clearOfflineData() {
    try {
      localStorage.removeItem(this.storageKey);
      localStorage.removeItem('last-sync-attempt');
    } catch (error) {
      console.error('Failed to clear offline data:', error);
    }
  }

  // Utility method
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton instance
let offlineRecoveryManager: OfflineRecoveryManager | null = null;

export function getOfflineRecoveryManager(): OfflineRecoveryManager {
  if (!offlineRecoveryManager) {
    offlineRecoveryManager = new OfflineRecoveryManager();
  }
  return offlineRecoveryManager;
}

// React hook for offline recovery
import { useState, useEffect } from 'react';

export function useOfflineRecovery() {
  const manager = getOfflineRecoveryManager();
  const [syncStatus, setSyncStatus] = useState(manager.getSyncStatus());

  useEffect(() => {
    const updateStatus = () => setSyncStatus(manager.getSyncStatus());
    
    // Update status periodically
    const interval = setInterval(updateStatus, 5000);
    
    // Listen for sync events
    const unsubscribe = manager.onSync(() => {
      updateStatus();
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [manager]);

  return {
    syncStatus,
    storeOfflineData: (data: Omit<OfflineData, 'timestamp' | 'synced'>) => 
      manager.storeOfflineData(data),
    forceSync: () => manager.forceSync(),
    clearOfflineData: () => manager.clearOfflineData(),
    getUnsyncedData: () => manager.getUnsyncedData()
  };
}

// Work preservation utilities
export class WorkPreservationManager {
  private preservationKey = 'preserved-work';
  private autoSaveInterval = 30000; // 30 seconds
  private autoSaveTimer: NodeJS.Timeout | null = null;

  // Start auto-preservation
  startAutoPreservation(getData: () => any) {
    this.stopAutoPreservation();
    
    this.autoSaveTimer = setInterval(() => {
      try {
        const data = getData();
        this.preserveWork(data);
      } catch (error) {
        console.error('Auto-preservation failed:', error);
      }
    }, this.autoSaveInterval);
  }

  // Stop auto-preservation
  stopAutoPreservation() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  // Preserve work data
  preserveWork(data: any) {
    try {
      const preservedWork = {
        data,
        timestamp: Date.now(),
        url: window.location.href
      };
      
      localStorage.setItem(this.preservationKey, JSON.stringify(preservedWork));
    } catch (error) {
      console.error('Failed to preserve work:', error);
    }
  }

  // Get preserved work
  getPreservedWork(): { data: any; timestamp: number; url: string } | null {
    try {
      const preserved = localStorage.getItem(this.preservationKey);
      return preserved ? JSON.parse(preserved) : null;
    } catch (error) {
      console.error('Failed to retrieve preserved work:', error);
      return null;
    }
  }

  // Clear preserved work
  clearPreservedWork() {
    try {
      localStorage.removeItem(this.preservationKey);
    } catch (error) {
      console.error('Failed to clear preserved work:', error);
    }
  }

  // Check if there's preserved work
  hasPreservedWork(): boolean {
    const preserved = this.getPreservedWork();
    return preserved !== null && Date.now() - preserved.timestamp < 24 * 60 * 60 * 1000; // 24 hours
  }
}

export { OfflineRecoveryManager, type OfflineData, type SyncResult };