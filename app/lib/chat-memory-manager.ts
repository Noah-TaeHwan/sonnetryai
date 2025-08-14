/**
 * Chat Memory Manager
 * Handles memory optimization for large chat sessions
 */

import type { ChatMessageWithActions } from './ai-chat-service';

export interface MemoryStats {
  totalMessages: number;
  loadedMessages: number;
  estimatedMemoryUsage: number; // in MB
  lastCleanup: Date;
}

export interface MemoryConfig {
  maxLoadedMessages: number;
  maxMemoryUsageMB: number;
  cleanupThreshold: number;
  chunkSize: number;
}

export class ChatMemoryManager {
  private static readonly DEFAULT_CONFIG: MemoryConfig = {
    maxLoadedMessages: 100,
    maxMemoryUsageMB: 50,
    cleanupThreshold: 0.8, // Cleanup when 80% of limit is reached
    chunkSize: 25
  };

  private config: MemoryConfig;
  private messageCache = new Map<string, ChatMessageWithActions[]>();
  private memoryStats = new Map<string, MemoryStats>();
  private cleanupTimers = new Map<string, NodeJS.Timeout>();

  constructor(config?: Partial<MemoryConfig>) {
    this.config = { ...ChatMemoryManager.DEFAULT_CONFIG, ...config };
  }

  /**
   * Loads messages with memory optimization
   */
  async loadMessages(
    sessionId: string,
    allMessages: ChatMessageWithActions[],
    requestedChunks: number = 1
  ): Promise<ChatMessageWithActions[]> {
    const maxMessages = Math.min(
      requestedChunks * this.config.chunkSize,
      this.config.maxLoadedMessages
    );
    const messagesToLoad = allMessages.slice(-maxMessages);
    
    // Update cache
    this.messageCache.set(sessionId, messagesToLoad);
    
    // Update memory stats
    this.updateMemoryStats(sessionId, allMessages.length, messagesToLoad.length);
    
    // Schedule cleanup if needed
    this.scheduleCleanupIfNeeded(sessionId);
    
    return messagesToLoad;
  }

  /**
   * Gets currently loaded messages
   */
  getLoadedMessages(sessionId: string): ChatMessageWithActions[] {
    return this.messageCache.get(sessionId) || [];
  }

  /**
   * Adds a new message to the cache
   */
  addMessage(sessionId: string, message: ChatMessageWithActions): void {
    const currentMessages = this.messageCache.get(sessionId) || [];
    const updatedMessages = [...currentMessages, message];
    
    // Trim if exceeding max loaded messages
    if (updatedMessages.length > this.config.maxLoadedMessages) {
      const trimmedMessages = updatedMessages.slice(-this.config.maxLoadedMessages);
      this.messageCache.set(sessionId, trimmedMessages);
    } else {
      this.messageCache.set(sessionId, updatedMessages);
    }
    
    // Update stats
    const stats = this.memoryStats.get(sessionId);
    if (stats) {
      stats.loadedMessages = this.messageCache.get(sessionId)?.length || 0;
      stats.estimatedMemoryUsage = this.estimateMemoryUsage(sessionId);
    }
  }

  /**
   * Removes messages from cache to free memory
   */
  trimMessages(sessionId: string, keepCount: number): void {
    const currentMessages = this.messageCache.get(sessionId) || [];
    if (currentMessages.length > keepCount) {
      const trimmedMessages = currentMessages.slice(-keepCount);
      this.messageCache.set(sessionId, trimmedMessages);
      
      // Update stats
      const stats = this.memoryStats.get(sessionId);
      if (stats) {
        stats.loadedMessages = trimmedMessages.length;
        stats.estimatedMemoryUsage = this.estimateMemoryUsage(sessionId);
        stats.lastCleanup = new Date();
      }
    }
  }

  /**
   * Clears all cached messages for a session
   */
  clearSession(sessionId: string): void {
    this.messageCache.delete(sessionId);
    this.memoryStats.delete(sessionId);
    
    const timer = this.cleanupTimers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.cleanupTimers.delete(sessionId);
    }
  }

  /**
   * Gets memory statistics for a session
   */
  getMemoryStats(sessionId: string): MemoryStats | null {
    return this.memoryStats.get(sessionId) || null;
  }

  /**
   * Gets total memory usage across all sessions
   */
  getTotalMemoryUsage(): number {
    let total = 0;
    for (const stats of this.memoryStats.values()) {
      total += stats.estimatedMemoryUsage;
    }
    return total;
  }

  /**
   * Performs global memory cleanup
   */
  performGlobalCleanup(): void {
    const totalUsage = this.getTotalMemoryUsage();
    const threshold = this.config.maxMemoryUsageMB * this.config.cleanupThreshold;
    
    if (totalUsage > threshold) {
      // Sort sessions by last cleanup time (oldest first)
      const sessions = Array.from(this.memoryStats.entries())
        .sort(([, a], [, b]) => a.lastCleanup.getTime() - b.lastCleanup.getTime());
      
      // Cleanup sessions until we're under the threshold
      let currentUsage = totalUsage;
      for (const [sessionId, stats] of sessions) {
        if (currentUsage <= threshold) break;
        
        const currentMessages = this.messageCache.get(sessionId) || [];
        if (currentMessages.length > this.config.chunkSize) {
          const keepCount = Math.max(this.config.chunkSize, Math.floor(currentMessages.length * 0.5));
          this.trimMessages(sessionId, keepCount);
          currentUsage = this.getTotalMemoryUsage();
        }
      }
    }
  }

  /**
   * Estimates memory usage for a session
   */
  private estimateMemoryUsage(sessionId: string): number {
    const messages = this.messageCache.get(sessionId) || [];
    let totalSize = 0;
    
    for (const message of messages) {
      // Estimate size of message object
      totalSize += this.estimateObjectSize(message);
    }
    
    // Convert to MB
    return totalSize / (1024 * 1024);
  }

  /**
   * Estimates the size of a message object in bytes
   */
  private estimateObjectSize(obj: any): number {
    let size = 0;
    
    if (typeof obj === 'string') {
      size = obj.length * 2; // UTF-16 encoding
    } else if (typeof obj === 'number') {
      size = 8; // 64-bit number
    } else if (typeof obj === 'boolean') {
      size = 4;
    } else if (obj === null || obj === undefined) {
      size = 0;
    } else if (Array.isArray(obj)) {
      size = 24; // Array overhead
      for (const item of obj) {
        size += this.estimateObjectSize(item);
      }
    } else if (typeof obj === 'object') {
      size = 24; // Object overhead
      for (const [key, value] of Object.entries(obj)) {
        size += key.length * 2; // Key size
        size += this.estimateObjectSize(value);
      }
    }
    
    return size;
  }

  /**
   * Updates memory statistics for a session
   */
  private updateMemoryStats(sessionId: string, totalMessages: number, loadedMessages: number): void {
    const existingStats = this.memoryStats.get(sessionId);
    const estimatedMemoryUsage = this.estimateMemoryUsage(sessionId);
    
    this.memoryStats.set(sessionId, {
      totalMessages,
      loadedMessages,
      estimatedMemoryUsage,
      lastCleanup: existingStats?.lastCleanup || new Date()
    });
  }

  /**
   * Schedules cleanup if memory usage is high
   */
  private scheduleCleanupIfNeeded(sessionId: string): void {
    const stats = this.memoryStats.get(sessionId);
    if (!stats) return;
    
    const threshold = this.config.maxMemoryUsageMB * this.config.cleanupThreshold;
    
    if (stats.estimatedMemoryUsage > threshold) {
      // Clear existing timer
      const existingTimer = this.cleanupTimers.get(sessionId);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      
      // Schedule cleanup in 5 seconds
      const timer = setTimeout(() => {
        this.trimMessages(sessionId, this.config.chunkSize);
        this.cleanupTimers.delete(sessionId);
      }, 5000);
      
      this.cleanupTimers.set(sessionId, timer);
    }
  }

  /**
   * Checks if more messages can be loaded without exceeding memory limits
   */
  canLoadMoreMessages(sessionId: string): boolean {
    const stats = this.memoryStats.get(sessionId);
    if (!stats) return true;
    
    const totalUsage = this.getTotalMemoryUsage();
    const threshold = this.config.maxMemoryUsageMB * 0.9; // 90% threshold
    
    return totalUsage < threshold && stats.loadedMessages < this.config.maxLoadedMessages;
  }

  /**
   * Gets recommended chunk size based on current memory usage
   */
  getRecommendedChunkSize(sessionId: string): number {
    const stats = this.memoryStats.get(sessionId);
    if (!stats) return this.config.chunkSize;
    
    const totalUsage = this.getTotalMemoryUsage();
    const usageRatio = totalUsage / this.config.maxMemoryUsageMB;
    
    if (usageRatio > 0.8) {
      return Math.max(10, Math.floor(this.config.chunkSize * 0.5));
    } else if (usageRatio > 0.6) {
      return Math.max(15, Math.floor(this.config.chunkSize * 0.75));
    } else {
      return this.config.chunkSize;
    }
  }

  /**
   * Disposes of the memory manager and cleans up resources
   */
  dispose(): void {
    // Clear all timers
    for (const timer of this.cleanupTimers.values()) {
      clearTimeout(timer);
    }
    
    // Clear all data
    this.messageCache.clear();
    this.memoryStats.clear();
    this.cleanupTimers.clear();
  }
}

// Global instance
export const chatMemoryManager = new ChatMemoryManager();

// Performance monitoring
export class ChatPerformanceMonitor {
  private static metrics = {
    renderTime: new Array<number>(),
    scrollTime: new Array<number>(),
    memoryUsage: new Array<number>(),
    messageCount: new Array<number>()
  };

  static recordRenderTime(time: number): void {
    this.metrics.renderTime.push(time);
    if (this.metrics.renderTime.length > 100) {
      this.metrics.renderTime.shift();
    }
  }

  static recordScrollTime(time: number): void {
    this.metrics.scrollTime.push(time);
    if (this.metrics.scrollTime.length > 100) {
      this.metrics.scrollTime.shift();
    }
  }

  static recordMemoryUsage(usage: number): void {
    this.metrics.memoryUsage.push(usage);
    if (this.metrics.memoryUsage.length > 100) {
      this.metrics.memoryUsage.shift();
    }
  }

  static recordMessageCount(count: number): void {
    this.metrics.messageCount.push(count);
    if (this.metrics.messageCount.length > 100) {
      this.metrics.messageCount.shift();
    }
  }

  static getAverageRenderTime(): number {
    const times = this.metrics.renderTime;
    return times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  }

  static getAverageScrollTime(): number {
    const times = this.metrics.scrollTime;
    return times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  }

  static getCurrentMemoryUsage(): number {
    const usage = this.metrics.memoryUsage;
    return usage.length > 0 ? usage[usage.length - 1] : 0;
  }

  static getPerformanceReport(): {
    averageRenderTime: number;
    averageScrollTime: number;
    currentMemoryUsage: number;
    messageCount: number;
    isPerformanceGood: boolean;
  } {
    const avgRender = this.getAverageRenderTime();
    const avgScroll = this.getAverageScrollTime();
    const memUsage = this.getCurrentMemoryUsage();
    const msgCount = this.metrics.messageCount.length > 0 ? this.metrics.messageCount[this.metrics.messageCount.length - 1] : 0;
    
    // Performance is considered good if:
    // - Average render time < 100ms
    // - Average scroll time < 50ms
    // - Memory usage < 100MB
    const isPerformanceGood = avgRender < 100 && avgScroll < 50 && memUsage < 100;
    
    return {
      averageRenderTime: avgRender,
      averageScrollTime: avgScroll,
      currentMemoryUsage: memUsage,
      messageCount: msgCount,
      isPerformanceGood
    };
  }
}