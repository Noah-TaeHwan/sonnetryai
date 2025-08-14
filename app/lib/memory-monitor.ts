/**
 * Memory monitoring and optimization utilities
 * Tracks memory usage and provides optimization recommendations
 */

interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface MemoryStats {
  current: MemoryInfo;
  peak: MemoryInfo;
  average: MemoryInfo;
  samples: number;
  timestamp: number;
}

interface MemoryAlert {
  type: 'warning' | 'critical';
  message: string;
  recommendation: string;
  threshold: number;
  currentValue: number;
}

class MemoryMonitor {
  private stats: MemoryStats;
  private samples: MemoryInfo[] = [];
  private maxSamples = 100;
  private alertCallbacks: ((alert: MemoryAlert) => void)[] = [];
  private monitoringInterval: NodeJS.Timeout | null = null;
  private isMonitoring = false;

  // Memory thresholds (in MB)
  private readonly WARNING_THRESHOLD = 100; // 100MB
  private readonly CRITICAL_THRESHOLD = 200; // 200MB
  private readonly HEAP_USAGE_WARNING = 0.8; // 80% of heap limit

  constructor() {
    this.stats = {
      current: { usedJSHeapSize: 0, totalJSHeapSize: 0, jsHeapSizeLimit: 0 },
      peak: { usedJSHeapSize: 0, totalJSHeapSize: 0, jsHeapSizeLimit: 0 },
      average: { usedJSHeapSize: 0, totalJSHeapSize: 0, jsHeapSizeLimit: 0 },
      samples: 0,
      timestamp: Date.now()
    };
  }

  // Check if memory API is available
  private isMemoryAPIAvailable(): boolean {
    return typeof window !== 'undefined' && 
           'performance' in window && 
           'memory' in (window.performance as any);
  }

  // Get current memory info
  private getCurrentMemoryInfo(): MemoryInfo | null {
    if (!this.isMemoryAPIAvailable()) {
      return null;
    }

    const memory = (window.performance as any).memory;
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit
    };
  }

  // Start monitoring
  startMonitoring(intervalMs: number = 5000) {
    if (this.isMonitoring || !this.isMemoryAPIAvailable()) {
      return;
    }

    this.isMonitoring = true;
    
    this.monitoringInterval = setInterval(() => {
      this.collectSample();
    }, intervalMs);

    // Collect initial sample
    this.collectSample();
  }

  // Stop monitoring
  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.isMonitoring = false;
  }

  // Collect a memory sample
  private collectSample() {
    const memoryInfo = this.getCurrentMemoryInfo();
    if (!memoryInfo) return;

    // Add to samples
    this.samples.push(memoryInfo);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    // Update current stats
    this.stats.current = memoryInfo;
    this.stats.samples = this.samples.length;
    this.stats.timestamp = Date.now();

    // Update peak
    if (memoryInfo.usedJSHeapSize > this.stats.peak.usedJSHeapSize) {
      this.stats.peak = { ...memoryInfo };
    }

    // Calculate average
    if (this.samples.length > 0) {
      this.stats.average = {
        usedJSHeapSize: this.samples.reduce((sum, s) => sum + s.usedJSHeapSize, 0) / this.samples.length,
        totalJSHeapSize: this.samples.reduce((sum, s) => sum + s.totalJSHeapSize, 0) / this.samples.length,
        jsHeapSizeLimit: memoryInfo.jsHeapSizeLimit // This doesn't change
      };
    }

    // Check for alerts
    this.checkForAlerts(memoryInfo);
  }

  // Check for memory alerts
  private checkForAlerts(memoryInfo: MemoryInfo) {
    const usedMB = memoryInfo.usedJSHeapSize / 1024 / 1024;
    const heapUsageRatio = memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit;

    // Critical memory usage
    if (usedMB > this.CRITICAL_THRESHOLD) {
      this.triggerAlert({
        type: 'critical',
        message: `Critical memory usage: ${usedMB.toFixed(1)}MB`,
        recommendation: 'Consider closing other tabs, reducing document size, or refreshing the page',
        threshold: this.CRITICAL_THRESHOLD,
        currentValue: usedMB
      });
    }
    // Warning memory usage
    else if (usedMB > this.WARNING_THRESHOLD) {
      this.triggerAlert({
        type: 'warning',
        message: `High memory usage: ${usedMB.toFixed(1)}MB`,
        recommendation: 'Consider optimizing document size or enabling virtualization',
        threshold: this.WARNING_THRESHOLD,
        currentValue: usedMB
      });
    }

    // Heap usage warning
    if (heapUsageRatio > this.HEAP_USAGE_WARNING) {
      this.triggerAlert({
        type: 'warning',
        message: `High heap usage: ${(heapUsageRatio * 100).toFixed(1)}%`,
        recommendation: 'Memory limit approaching, consider reducing memory usage',
        threshold: this.HEAP_USAGE_WARNING * 100,
        currentValue: heapUsageRatio * 100
      });
    }
  }

  // Trigger alert
  private triggerAlert(alert: MemoryAlert) {
    this.alertCallbacks.forEach(callback => {
      try {
        callback(alert);
      } catch (error) {
        console.error('Error in memory alert callback:', error);
      }
    });
  }

  // Subscribe to alerts
  onAlert(callback: (alert: MemoryAlert) => void) {
    this.alertCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.alertCallbacks.indexOf(callback);
      if (index > -1) {
        this.alertCallbacks.splice(index, 1);
      }
    };
  }

  // Get current stats
  getStats(): MemoryStats {
    return { ...this.stats };
  }

  // Get memory usage in MB
  getMemoryUsageMB(): number {
    return this.stats.current.usedJSHeapSize / 1024 / 1024;
  }

  // Get heap usage percentage
  getHeapUsagePercentage(): number {
    if (this.stats.current.jsHeapSizeLimit === 0) return 0;
    return (this.stats.current.usedJSHeapSize / this.stats.current.jsHeapSizeLimit) * 100;
  }

  // Force garbage collection (if available)
  forceGarbageCollection(): boolean {
    if (typeof window !== 'undefined' && 'gc' in window) {
      try {
        (window as any).gc();
        return true;
      } catch (error) {
        console.warn('Failed to force garbage collection:', error);
      }
    }
    return false;
  }

  // Get optimization recommendations
  getOptimizationRecommendations(): string[] {
    const recommendations: string[] = [];
    const usedMB = this.getMemoryUsageMB();
    const heapUsage = this.getHeapUsagePercentage();

    if (usedMB > this.WARNING_THRESHOLD) {
      recommendations.push('Enable document virtualization for large files');
      recommendations.push('Close unused browser tabs');
      recommendations.push('Consider breaking large documents into smaller chapters');
    }

    if (heapUsage > 70) {
      recommendations.push('Refresh the page to clear memory');
      recommendations.push('Reduce the number of open documents');
    }

    if (this.samples.length > 10) {
      const trend = this.calculateMemoryTrend();
      if (trend > 0.1) { // Growing by more than 0.1MB per sample
        recommendations.push('Memory usage is increasing - consider saving and refreshing');
      }
    }

    return recommendations;
  }

  // Calculate memory usage trend
  private calculateMemoryTrend(): number {
    if (this.samples.length < 5) return 0;

    const recent = this.samples.slice(-5);
    const oldest = recent[0].usedJSHeapSize / 1024 / 1024;
    const newest = recent[recent.length - 1].usedJSHeapSize / 1024 / 1024;

    return (newest - oldest) / recent.length;
  }

  // Clean up resources
  cleanup() {
    this.stopMonitoring();
    this.samples = [];
    this.alertCallbacks = [];
  }
}

// Singleton instance
let memoryMonitor: MemoryMonitor | null = null;

export function getMemoryMonitor(): MemoryMonitor {
  if (!memoryMonitor) {
    memoryMonitor = new MemoryMonitor();
  }
  return memoryMonitor;
}

// React hook for memory monitoring
import { useEffect } from 'react';

export function useMemoryMonitor(options: { 
  autoStart?: boolean; 
  interval?: number;
  onAlert?: (alert: MemoryAlert) => void;
} = {}) {
  const { autoStart = true, interval = 5000, onAlert } = options;
  const monitor = getMemoryMonitor();

  // Start monitoring on mount
  useEffect(() => {
    if (autoStart) {
      monitor.startMonitoring(interval);
    }

    return () => {
      if (autoStart) {
        monitor.stopMonitoring();
      }
    };
  }, [autoStart, interval, monitor]);

  // Subscribe to alerts
  useEffect(() => {
    if (onAlert) {
      return monitor.onAlert(onAlert);
    }
  }, [monitor, onAlert]);

  return {
    stats: monitor.getStats(),
    usageMB: monitor.getMemoryUsageMB(),
    heapUsage: monitor.getHeapUsagePercentage(),
    recommendations: monitor.getOptimizationRecommendations(),
    forceGC: () => monitor.forceGarbageCollection(),
    startMonitoring: (intervalMs?: number) => monitor.startMonitoring(intervalMs),
    stopMonitoring: () => monitor.stopMonitoring()
  };
}

// Memory optimization utilities
export class MemoryOptimizer {
  // Clean up large objects
  static cleanupLargeObjects(objects: any[]): void {
    objects.forEach(obj => {
      if (obj && typeof obj === 'object') {
        // Clear arrays
        if (Array.isArray(obj)) {
          obj.length = 0;
        }
        // Clear object properties
        else {
          Object.keys(obj).forEach(key => {
            delete obj[key];
          });
        }
      }
    });
  }

  // Optimize string operations
  static optimizeStrings(strings: string[]): string[] {
    // Remove duplicates and empty strings
    const unique = [...new Set(strings.filter(s => s.trim().length > 0))];
    
    // Intern frequently used strings
    return unique.map(s => s.length > 100 ? s : String(s));
  }

  // Chunk large arrays for processing
  static chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  // Process large datasets in batches
  static async processBatches<T, R>(
    items: T[],
    processor: (batch: T[]) => Promise<R[]>,
    batchSize: number = 100,
    delayMs: number = 10
  ): Promise<R[]> {
    const results: R[] = [];
    const batches = this.chunkArray(items, batchSize);

    for (const batch of batches) {
      const batchResults = await processor(batch);
      results.push(...batchResults);
      
      // Allow other tasks to run
      if (delayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    return results;
  }
}

export { MemoryMonitor, type MemoryInfo, type MemoryStats, type MemoryAlert };