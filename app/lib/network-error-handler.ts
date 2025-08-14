/**
 * Network error handling and retry logic
 * Provides automatic retry with exponential backoff and offline detection
 */

interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
  retryCondition?: (error: Error) => boolean;
  onRetry?: (attempt: number, error: Error) => void;
}

interface NetworkStatus {
  isOnline: boolean;
  connectionType?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

class NetworkErrorHandler {
  private networkStatus: NetworkStatus = { isOnline: navigator.onLine };
  private retryQueue: Map<string, RetryableRequest> = new Map();
  private statusListeners: ((status: NetworkStatus) => void)[] = [];

  constructor() {
    this.initializeNetworkMonitoring();
  }

  private initializeNetworkMonitoring() {
    // Only run in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    // Basic online/offline detection
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);

    // Enhanced network information (if available)
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      this.updateNetworkInfo(connection);
      
      connection.addEventListener('change', () => {
        this.updateNetworkInfo(connection);
      });
    }

    // Initial status
    this.updateNetworkStatus();
  }

  private handleOnline = () => {
    this.networkStatus.isOnline = true;
    this.updateNetworkStatus();
    this.processRetryQueue();
  };

  private handleOffline = () => {
    this.networkStatus.isOnline = false;
    this.updateNetworkStatus();
  };

  private updateNetworkInfo(connection: any) {
    this.networkStatus = {
      ...this.networkStatus,
      connectionType: connection.type,
      effectiveType: connection.effectiveType,
      downlink: connection.downlink,
      rtt: connection.rtt
    };
    this.updateNetworkStatus();
  }

  private updateNetworkStatus() {
    this.statusListeners.forEach(listener => {
      try {
        listener(this.networkStatus);
      } catch (error) {
        console.error('Error in network status listener:', error);
      }
    });
  }

  // Subscribe to network status changes
  onNetworkStatusChange(listener: (status: NetworkStatus) => void): () => void {
    this.statusListeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.statusListeners.indexOf(listener);
      if (index > -1) {
        this.statusListeners.splice(index, 1);
      }
    };
  }

  // Get current network status
  getNetworkStatus(): NetworkStatus {
    return { ...this.networkStatus };
  }

  // Check if error is retryable
  private isRetryableError(error: Error): boolean {
    // Network errors
    if (error.name === 'NetworkError' || error.message.includes('NetworkError')) {
      return true;
    }

    // Fetch errors
    if (error.message.includes('Failed to fetch')) {
      return true;
    }

    // Timeout errors
    if (error.name === 'TimeoutError' || error.message.includes('timeout')) {
      return true;
    }

    // HTTP status codes that should be retried
    if ('status' in error) {
      const status = (error as any).status;
      return status >= 500 || status === 408 || status === 429;
    }

    // Chunk loading errors
    if (error.name === 'ChunkLoadError' || error.message.includes('Loading chunk')) {
      return true;
    }

    return false;
  }

  // Retry with exponential backoff
  async retryWithBackoff<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    const {
      maxRetries = 3,
      baseDelay = 1000,
      maxDelay = 30000,
      backoffFactor = 2,
      retryCondition = this.isRetryableError.bind(this),
      onRetry
    } = options;

    let lastError: Error;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        // Don't retry if it's the last attempt or error is not retryable
        if (attempt === maxRetries || !retryCondition(lastError)) {
          throw lastError;
        }

        // Don't retry if offline (will be queued instead)
        if (!this.networkStatus.isOnline) {
          throw new Error('Network is offline');
        }

        // Calculate delay with exponential backoff
        const delay = Math.min(
          baseDelay * Math.pow(backoffFactor, attempt),
          maxDelay
        );

        // Add jitter to prevent thundering herd
        const jitteredDelay = delay + Math.random() * 1000;

        console.warn(`Retry attempt ${attempt + 1}/${maxRetries} after ${jitteredDelay}ms:`, lastError.message);
        
        if (onRetry) {
          onRetry(attempt + 1, lastError);
        }

        await this.delay(jitteredDelay);
      }
    }

    throw lastError!;
  }

  // Queue request for retry when back online
  queueForRetry<T>(
    id: string,
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const retryableRequest: RetryableRequest = {
        id,
        operation,
        options,
        resolve,
        reject,
        timestamp: Date.now()
      };

      this.retryQueue.set(id, retryableRequest);

      // If online, process immediately
      if (this.networkStatus.isOnline) {
        this.processRetryQueue();
      }
    });
  }

  // Process queued requests when back online
  private async processRetryQueue() {
    if (!this.networkStatus.isOnline || this.retryQueue.size === 0) {
      return;
    }

    console.log(`Processing ${this.retryQueue.size} queued requests`);

    const requests = Array.from(this.retryQueue.values());
    this.retryQueue.clear();

    // Process requests in parallel with concurrency limit
    const concurrencyLimit = 3;
    const chunks = this.chunkArray(requests, concurrencyLimit);

    for (const chunk of chunks) {
      await Promise.allSettled(
        chunk.map(async (request) => {
          try {
            const result = await this.retryWithBackoff(request.operation, request.options);
            request.resolve(result);
          } catch (error) {
            request.reject(error);
          }
        })
      );
    }
  }

  // Enhanced fetch with automatic retry
  async fetchWithRetry(
    url: string,
    options: RequestInit & { retryOptions?: RetryOptions } = {}
  ): Promise<Response> {
    const { retryOptions, ...fetchOptions } = options;

    const operation = async (): Promise<Response> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

      try {
        const response = await fetch(url, {
          ...fetchOptions,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        // Check for HTTP errors
        if (!response.ok) {
          const error = new Error(`HTTP ${response.status}: ${response.statusText}`) as any;
          error.status = response.status;
          error.response = response;
          throw error;
        }

        return response;
      } catch (error) {
        clearTimeout(timeoutId);
        
        // Handle abort errors
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error('Request timeout');
        }
        
        throw error;
      }
    };

    // If offline, queue the request
    if (!this.networkStatus.isOnline) {
      const requestId = `fetch-${Date.now()}-${Math.random()}`;
      return this.queueForRetry(requestId, operation, retryOptions);
    }

    return this.retryWithBackoff(operation, retryOptions);
  }

  // Utility methods
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  // Clean up
  cleanup() {
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
    this.retryQueue.clear();
    this.statusListeners.length = 0;
  }
}

interface RetryableRequest {
  id: string;
  operation: () => Promise<any>;
  options: RetryOptions;
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timestamp: number;
}

// Singleton instance
let networkErrorHandler: NetworkErrorHandler | null = null;

export function getNetworkErrorHandler(): NetworkErrorHandler {
  if (!networkErrorHandler) {
    networkErrorHandler = new NetworkErrorHandler();
  }
  return networkErrorHandler;
}

// React hook for network error handling
import { useState, useEffect } from 'react';

export function useNetworkErrorHandler() {
  const handler = getNetworkErrorHandler();
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(
    handler.getNetworkStatus()
  );

  useEffect(() => {
    return handler.onNetworkStatusChange(setNetworkStatus);
  }, [handler]);

  return {
    networkStatus,
    retryWithBackoff: <T>(operation: () => Promise<T>, options?: RetryOptions) =>
      handler.retryWithBackoff(operation, options),
    fetchWithRetry: (url: string, options?: RequestInit & { retryOptions?: RetryOptions }) =>
      handler.fetchWithRetry(url, options),
    queueForRetry: <T>(id: string, operation: () => Promise<T>, options?: RetryOptions) =>
      handler.queueForRetry(id, operation, options)
  };
}

// Offline storage for failed requests
export class OfflineRequestStorage {
  private storageKey = 'offline-requests';
  private maxStorageSize = 50; // Maximum number of stored requests

  // Store failed request for later retry
  storeRequest(request: {
    id: string;
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
    timestamp: number;
  }) {
    try {
      const stored = this.getStoredRequests();
      stored.push(request);
      
      // Keep only recent requests
      const recent = stored.slice(-this.maxStorageSize);
      localStorage.setItem(this.storageKey, JSON.stringify(recent));
    } catch (error) {
      console.warn('Failed to store offline request:', error);
    }
  }

  // Get stored requests
  getStoredRequests(): Array<{
    id: string;
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
    timestamp: number;
  }> {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn('Failed to retrieve stored requests:', error);
      return [];
    }
  }

  // Remove stored request
  removeRequest(id: string) {
    try {
      const stored = this.getStoredRequests();
      const filtered = stored.filter(req => req.id !== id);
      localStorage.setItem(this.storageKey, JSON.stringify(filtered));
    } catch (error) {
      console.warn('Failed to remove stored request:', error);
    }
  }

  // Clear all stored requests
  clearAll() {
    try {
      localStorage.removeItem(this.storageKey);
    } catch (error) {
      console.warn('Failed to clear stored requests:', error);
    }
  }
}

export { NetworkErrorHandler, type NetworkStatus, type RetryOptions };