// Ghost Text Caching System with Semantic Similarity Matching
import type { GhostTextSuggestion, WritingContext } from './ghost-text-engine';

export interface CacheEntry {
  suggestion: GhostTextSuggestion;
  context: WritingContext;
  timestamp: number;
  hitCount: number;
  embedding?: number[]; // For semantic similarity matching
}

export interface CacheMetrics {
  totalRequests: number;
  cacheHits: number;
  cacheMisses: number;
  hitRate: number;
  averageResponseTime: number;
  semanticMatches: number;
}

export interface CacheConfig {
  maxEntries: number;
  ttlMs: number; // Time to live in milliseconds
  enableSemanticMatching: boolean;
  semanticThreshold: number; // Cosine similarity threshold (0-1)
  enableLocalStorage: boolean;
  enableMemoryCache: boolean;
}

export class GhostTextCache {
  private memoryCache = new Map<string, CacheEntry>();
  private metrics: CacheMetrics = {
    totalRequests: 0,
    cacheHits: 0,
    cacheMisses: 0,
    hitRate: 0,
    averageResponseTime: 0,
    semanticMatches: 0
  };
  
  private config: CacheConfig = {
    maxEntries: 1000,
    ttlMs: 3600000, // 1 hour
    enableSemanticMatching: true,
    semanticThreshold: 0.85,
    enableLocalStorage: true,
    enableMemoryCache: true
  };

  constructor(config?: Partial<CacheConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
    
    // Load cache from localStorage on initialization
    if (this.config.enableLocalStorage && typeof window !== 'undefined') {
      this.loadFromLocalStorage();
    }
  }

  /**
   * Get cached suggestion for the given context
   */
  async get(context: WritingContext): Promise<GhostTextSuggestion | null> {
    const startTime = Date.now();
    this.metrics.totalRequests++;

    try {
      // 1. Try exact cache key match
      const exactMatch = await this.getExactMatch(context);
      if (exactMatch) {
        this.recordCacheHit(startTime);
        return exactMatch.suggestion;
      }

      // 2. Try semantic similarity matching if enabled
      if (this.config.enableSemanticMatching) {
        const semanticMatch = await this.getSemanticMatch(context);
        if (semanticMatch) {
          this.recordSemanticMatch(startTime);
          return this.adaptSuggestion(semanticMatch.suggestion, context);
        }
      }

      // 3. Cache miss
      this.recordCacheMiss(startTime);
      return null;
    } catch (error) {
      console.error('Cache get error:', error);
      this.recordCacheMiss(startTime);
      return null;
    }
  }

  /**
   * Store suggestion in cache
   */
  async set(context: WritingContext, suggestion: GhostTextSuggestion): Promise<void> {
    try {
      const cacheKey = this.generateCacheKey(context);
      const entry: CacheEntry = {
        suggestion,
        context,
        timestamp: Date.now(),
        hitCount: 0,
        embedding: this.config.enableSemanticMatching ? 
          await this.generateEmbedding(context.previousText) : undefined
      };

      // Store in memory cache
      if (this.config.enableMemoryCache) {
        this.memoryCache.set(cacheKey, entry);
        this.enforceMemoryCacheLimit();
      }

      // Store in localStorage
      if (this.config.enableLocalStorage && typeof window !== 'undefined') {
        this.saveToLocalStorage(cacheKey, entry);
      }
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  /**
   * Generate cache key from writing context
   */
  private generateCacheKey(context: WritingContext): string {
    const keyData = {
      previousText: context.previousText.slice(-100), // Last 100 chars
      currentParagraph: context.currentParagraph,
      sceneType: context.sceneType,
      genre: context.genre,
      activeCharacters: context.activeCharacters.map(c => c.id).sort(),
      currentLocation: context.currentLocation?.id,
      mood: context.sessionContext.currentMood
    };
    
    try {
      return btoa(encodeURIComponent(JSON.stringify(keyData))).slice(0, 32);
    } catch (error) {
      // Fallback for encoding errors
      console.warn('Cache key generation failed, using fallback:', error);
      return btoa(encodeURIComponent(JSON.stringify({
        ...keyData,
        previousText: '', // Remove potentially problematic text
        currentParagraph: ''
      }))).slice(0, 32);
    }
  }

  /**
   * Get exact cache match
   */
  private async getExactMatch(context: WritingContext): Promise<CacheEntry | null> {
    const cacheKey = this.generateCacheKey(context);
    
    // Check memory cache first
    if (this.config.enableMemoryCache) {
      const memoryEntry = this.memoryCache.get(cacheKey);
      if (memoryEntry && !this.isExpired(memoryEntry)) {
        memoryEntry.hitCount++;
        return memoryEntry;
      }
    }

    // Check localStorage
    if (this.config.enableLocalStorage && typeof window !== 'undefined') {
      const localEntry = this.getFromLocalStorage(cacheKey);
      if (localEntry && !this.isExpired(localEntry)) {
        localEntry.hitCount++;
        // Promote to memory cache
        if (this.config.enableMemoryCache) {
          this.memoryCache.set(cacheKey, localEntry);
        }
        return localEntry;
      }
    }

    return null;
  }

  /**
   * Get semantic similarity match
   */
  private async getSemanticMatch(context: WritingContext): Promise<CacheEntry | null> {
    if (!this.config.enableSemanticMatching) return null;

    try {
      const contextEmbedding = await this.generateEmbedding(context.previousText);
      let bestMatch: CacheEntry | null = null;
      let bestSimilarity = 0;

      // Search memory cache
      if (this.config.enableMemoryCache) {
        for (const entry of this.memoryCache.values()) {
          if (entry.embedding && !this.isExpired(entry)) {
            const similarity = this.cosineSimilarity(contextEmbedding, entry.embedding);
            if (similarity > bestSimilarity && similarity >= this.config.semanticThreshold) {
              bestSimilarity = similarity;
              bestMatch = entry;
            }
          }
        }
      }

      return bestMatch;
    } catch (error) {
      console.error('Semantic matching error:', error);
      return null;
    }
  }

  /**
   * Generate text embedding for semantic similarity
   * This is a simplified implementation - in production, you'd use a proper embedding service
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    // Simplified embedding using character frequency and n-grams
    // In production, use OpenAI embeddings or similar service
    const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
    const embedding = new Array(100).fill(0);
    
    // Character frequency features
    for (let i = 0; i < text.length && i < 50; i++) {
      const charCode = text.charCodeAt(i) % 100;
      embedding[charCode] += 1;
    }
    
    // Word frequency features
    const wordFreq = new Map<string, number>();
    words.forEach(word => {
      wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
    });
    
    let idx = 50;
    for (const [word, freq] of Array.from(wordFreq.entries()).slice(0, 50)) {
      if (idx < 100) {
        embedding[idx] = freq;
        idx++;
      }
    }
    
    // Normalize the embedding
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    return magnitude > 0 ? embedding.map(val => val / magnitude) : embedding;
  }

  /**
   * Calculate cosine similarity between two embeddings
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    
    const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
    return magnitude > 0 ? dotProduct / magnitude : 0;
  }

  /**
   * Adapt cached suggestion to current context
   */
  private adaptSuggestion(
    cachedSuggestion: GhostTextSuggestion, 
    currentContext: WritingContext
  ): GhostTextSuggestion {
    // Simple adaptation - in production, this could be more sophisticated
    return {
      ...cachedSuggestion,
      confidence: Math.max(0.3, cachedSuggestion.confidence * 0.8), // Reduce confidence for adapted suggestions
      reasoning: `Adapted from similar context (${cachedSuggestion.reasoning})`
    };
  }

  /**
   * Check if cache entry is expired
   */
  private isExpired(entry: CacheEntry): boolean {
    return Date.now() - entry.timestamp > this.config.ttlMs;
  }

  /**
   * Enforce memory cache size limit
   */
  private enforceMemoryCacheLimit(): void {
    if (this.memoryCache.size <= this.config.maxEntries) return;

    // Remove oldest entries first (LRU-like behavior)
    const entries = Array.from(this.memoryCache.entries())
      .sort(([, a], [, b]) => a.timestamp - b.timestamp);
    
    const toRemove = entries.slice(0, entries.length - this.config.maxEntries);
    toRemove.forEach(([key]) => this.memoryCache.delete(key));
  }

  /**
   * Load cache from localStorage
   */
  private loadFromLocalStorage(): void {
    try {
      const cacheData = localStorage.getItem('ghosttext-cache');
      if (cacheData) {
        const entries: Array<[string, CacheEntry]> = JSON.parse(cacheData);
        entries.forEach(([key, entry]) => {
          if (!this.isExpired(entry)) {
            this.memoryCache.set(key, entry);
          }
        });
      }
    } catch (error) {
      console.error('Failed to load cache from localStorage:', error);
    }
  }

  /**
   * Save cache entry to localStorage
   */
  private saveToLocalStorage(key: string, entry: CacheEntry): void {
    try {
      // Get existing cache data
      const existingData = localStorage.getItem('ghosttext-cache');
      const entries: Array<[string, CacheEntry]> = existingData ? JSON.parse(existingData) : [];
      
      // Add new entry
      entries.push([key, entry]);
      
      // Keep only recent entries to avoid localStorage quota issues
      const recentEntries = entries
        .filter(([, e]) => !this.isExpired(e))
        .slice(-500); // Keep last 500 entries
      
      localStorage.setItem('ghosttext-cache', JSON.stringify(recentEntries));
    } catch (error) {
      console.error('Failed to save cache to localStorage:', error);
    }
  }

  /**
   * Get cache entry from localStorage
   */
  private getFromLocalStorage(key: string): CacheEntry | null {
    try {
      const cacheData = localStorage.getItem('ghosttext-cache');
      if (cacheData) {
        const entries: Array<[string, CacheEntry]> = JSON.parse(cacheData);
        const entry = entries.find(([k]) => k === key);
        return entry ? entry[1] : null;
      }
    } catch (error) {
      console.error('Failed to get cache from localStorage:', error);
    }
    return null;
  }

  /**
   * Record cache hit metrics
   */
  private recordCacheHit(startTime: number): void {
    this.metrics.cacheHits++;
    this.updateMetrics(startTime);
  }

  /**
   * Record semantic match metrics
   */
  private recordSemanticMatch(startTime: number): void {
    this.metrics.cacheHits++;
    this.metrics.semanticMatches++;
    this.updateMetrics(startTime);
  }

  /**
   * Record cache miss metrics
   */
  private recordCacheMiss(startTime: number): void {
    this.metrics.cacheMisses++;
    this.updateMetrics(startTime);
  }

  /**
   * Update performance metrics
   */
  private updateMetrics(startTime: number): void {
    const responseTime = Date.now() - startTime;
    this.metrics.averageResponseTime = 
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / 
      this.metrics.totalRequests;
    
    this.metrics.hitRate = this.metrics.cacheHits / this.metrics.totalRequests;
  }

  /**
   * Get cache performance metrics
   */
  getMetrics(): CacheMetrics {
    return { ...this.metrics };
  }

  /**
   * Clear all cache data
   */
  clear(): void {
    this.memoryCache.clear();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ghosttext-cache');
    }
    
    // Reset metrics
    this.metrics = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      hitRate: 0,
      averageResponseTime: 0,
      semanticMatches: 0
    };
  }

  /**
   * Get cache statistics for monitoring
   */
  getStats(): {
    memoryCacheSize: number;
    oldestEntry: number;
    newestEntry: number;
    hitRate: number;
    semanticMatchRate: number;
  } {
    const entries = Array.from(this.memoryCache.values());
    const timestamps = entries.map(e => e.timestamp);
    
    return {
      memoryCacheSize: this.memoryCache.size,
      oldestEntry: timestamps.length > 0 ? Math.min(...timestamps) : 0,
      newestEntry: timestamps.length > 0 ? Math.max(...timestamps) : 0,
      hitRate: this.metrics.hitRate,
      semanticMatchRate: this.metrics.totalRequests > 0 ? 
        this.metrics.semanticMatches / this.metrics.totalRequests : 0
    };
  }
}

// Singleton instance for global use
export const ghostTextCache = new GhostTextCache({
  maxEntries: 1000,
  ttlMs: 3600000, // 1 hour
  enableSemanticMatching: true,
  semanticThreshold: 0.85,
  enableLocalStorage: true,
  enableMemoryCache: true
});