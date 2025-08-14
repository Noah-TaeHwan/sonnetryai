// Advanced Request Debouncing and Deduplication System
export interface DebouncedRequest<T> {
  id: string;
  promise: Promise<T>;
  timestamp: number;
  abortController: AbortController;
}

export interface DebounceConfig {
  delayMs: number;
  maxWaitMs: number;
  enableDeduplication: boolean;
  enableBatching: boolean;
  batchSize: number;
  batchTimeoutMs: number;
}

export class RequestDebouncer<TInput, TOutput> {
  private pendingRequests = new Map<string, DebouncedRequest<TOutput>>();
  private debounceTimers = new Map<string, NodeJS.Timeout>();
  private batchQueue: Array<{ key: string; input: TInput; resolve: (value: TOutput) => void; reject: (error: any) => void }> = [];
  private batchTimer: NodeJS.Timeout | null = null;
  
  private config: DebounceConfig = {
    delayMs: 300,
    maxWaitMs: 1000,
    enableDeduplication: true,
    enableBatching: false,
    batchSize: 5,
    batchTimeoutMs: 100
  };

  constructor(
    private executor: (input: TInput, signal: AbortSignal) => Promise<TOutput>,
    private keyGenerator: (input: TInput) => string,
    config?: Partial<DebounceConfig>
  ) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
  }

  /**
   * Execute request with debouncing and deduplication
   */
  async execute(input: TInput): Promise<TOutput> {
    const key = this.keyGenerator(input);
    
    // Check for existing request (deduplication)
    if (this.config.enableDeduplication && this.pendingRequests.has(key)) {
      const existingRequest = this.pendingRequests.get(key)!;
      
      // If request is still fresh, return the existing promise
      if (Date.now() - existingRequest.timestamp < this.config.maxWaitMs) {
        return existingRequest.promise;
      } else {
        // Cancel old request and create new one
        existingRequest.abortController.abort();
        this.pendingRequests.delete(key);
      }
    }

    // Handle batching if enabled
    if (this.config.enableBatching) {
      return this.executeBatched(key, input);
    }

    // Handle regular debounced execution
    return this.executeDebounced(key, input);
  }

  /**
   * Execute with debouncing
   */
  private executeDebounced(key: string, input: TInput): Promise<TOutput> {
    return new Promise((resolve, reject) => {
      // Clear existing timer
      const existingTimer = this.debounceTimers.get(key);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // Set new timer
      const timer = setTimeout(async () => {
        try {
          this.debounceTimers.delete(key);
          
          // Create abort controller
          const abortController = new AbortController();
          
          // Create request
          const promise = this.executor(input, abortController.signal);
          
          // Store request for deduplication
          const request: DebouncedRequest<TOutput> = {
            id: key,
            promise,
            timestamp: Date.now(),
            abortController
          };
          
          this.pendingRequests.set(key, request);
          
          // Execute and cleanup
          const result = await promise;
          this.pendingRequests.delete(key);
          resolve(result);
        } catch (error) {
          this.pendingRequests.delete(key);
          reject(error);
        }
      }, this.config.delayMs);

      this.debounceTimers.set(key, timer);
    });
  }

  /**
   * Execute with batching
   */
  private executeBatched(key: string, input: TInput): Promise<TOutput> {
    return new Promise((resolve, reject) => {
      // Add to batch queue
      this.batchQueue.push({ key, input, resolve, reject });

      // Process batch if it's full
      if (this.batchQueue.length >= this.config.batchSize) {
        this.processBatch();
        return;
      }

      // Set batch timer if not already set
      if (!this.batchTimer) {
        this.batchTimer = setTimeout(() => {
          this.processBatch();
        }, this.config.batchTimeoutMs);
      }
    });
  }

  /**
   * Process batched requests
   */
  private async processBatch(): Promise<void> {
    if (this.batchQueue.length === 0) return;

    const batch = [...this.batchQueue];
    this.batchQueue = [];
    
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    // Execute all requests in parallel
    const promises = batch.map(async ({ key, input, resolve, reject }) => {
      try {
        const abortController = new AbortController();
        const result = await this.executor(input, abortController.signal);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    });

    await Promise.allSettled(promises);
  }

  /**
   * Cancel all pending requests
   */
  cancelAll(): void {
    // Cancel all pending requests
    for (const request of this.pendingRequests.values()) {
      request.abortController.abort();
    }
    this.pendingRequests.clear();

    // Clear all timers
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();

    // Clear batch timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    // Reject all batched requests
    this.batchQueue.forEach(({ reject }) => {
      reject(new Error('Request cancelled'));
    });
    this.batchQueue = [];
  }

  /**
   * Get current statistics
   */
  getStats(): {
    pendingRequests: number;
    queuedBatchRequests: number;
    activeTimers: number;
  } {
    return {
      pendingRequests: this.pendingRequests.size,
      queuedBatchRequests: this.batchQueue.length,
      activeTimers: this.debounceTimers.size
    };
  }
}

// Import types for better type safety
import type { WritingContext, GhostTextSuggestion } from './ghost-text-engine';

// Specialized debouncer for Ghost Text requests
export class GhostTextDebouncer extends RequestDebouncer<WritingContext, GhostTextSuggestion> {
  constructor() {
    super(
      // Executor function will be set by GhostTextEngine
      async () => { throw new Error('Executor not set'); },
      // Key generator for Ghost Text contexts
      (context: WritingContext) => {
        const keyData = {
          previousText: context.previousText.slice(-50),
          currentParagraph: context.currentParagraph,
          sceneType: context.sceneType,
          genre: context.genre,
          activeCharacters: context.activeCharacters?.map((c) => c.id).sort() || []
        };
        return btoa(JSON.stringify(keyData)).slice(0, 16);
      },
      {
        delayMs: 300, // 300ms debounce for Ghost Text
        maxWaitMs: 1000,
        enableDeduplication: true,
        enableBatching: false // Disable batching for real-time suggestions
      }
    );
  }

  /**
   * Set the executor function
   */
  setExecutor(executor: (context: WritingContext, signal: AbortSignal) => Promise<GhostTextSuggestion>): void {
    (this as any).executor = executor;
  }
}