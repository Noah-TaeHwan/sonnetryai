/**
 * Performance monitoring utilities for SonnetryAI
 * Tracks Core Web Vitals and custom performance metrics
 */

interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  url: string;
  userAgent: string;
}

interface CoreWebVitals {
  FCP?: number; // First Contentful Paint
  LCP?: number; // Largest Contentful Paint
  FID?: number; // First Input Delay
  CLS?: number; // Cumulative Layout Shift
  TTFB?: number; // Time to First Byte
  TTI?: number; // Time to Interactive
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private observer: PerformanceObserver | null = null;
  private vitals: CoreWebVitals = {};

  constructor() {
    if (typeof window !== 'undefined') {
      this.initializeObserver();
      this.trackNavigationTiming();
      this.trackResourceTiming();
    }
  }

  private initializeObserver() {
    if (!('PerformanceObserver' in window)) {
      console.warn('PerformanceObserver not supported');
      return;
    }

    try {
      // Observe Core Web Vitals
      this.observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.handlePerformanceEntry(entry);
        }
      });

      // Observe different types of performance entries
      const entryTypes = ['navigation', 'resource', 'paint', 'largest-contentful-paint', 'first-input', 'layout-shift'];
      
      for (const entryType of entryTypes) {
        try {
          this.observer.observe({ entryTypes: [entryType] });
        } catch (e) {
          // Some entry types might not be supported
          console.debug(`Performance entry type ${entryType} not supported`);
        }
      }
    } catch (error) {
      console.warn('Failed to initialize PerformanceObserver:', error);
    }
  }

  private handlePerformanceEntry(entry: PerformanceEntry) {
    const metric: PerformanceMetric = {
      name: entry.name,
      value: entry.duration || (entry as any).value || 0,
      timestamp: entry.startTime,
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    this.metrics.push(metric);

    // Track Core Web Vitals
    switch (entry.entryType) {
      case 'paint':
        if (entry.name === 'first-contentful-paint') {
          this.vitals.FCP = entry.startTime;
          this.reportVital('FCP', entry.startTime);
        }
        break;

      case 'largest-contentful-paint':
        this.vitals.LCP = entry.startTime;
        this.reportVital('LCP', entry.startTime);
        break;

      case 'first-input':
        this.vitals.FID = (entry as any).processingStart - entry.startTime;
        this.reportVital('FID', this.vitals.FID);
        break;

      case 'layout-shift':
        if (!(entry as any).hadRecentInput) {
          this.vitals.CLS = (this.vitals.CLS || 0) + (entry as any).value;
          this.reportVital('CLS', this.vitals.CLS);
        }
        break;

      case 'navigation':
        const navEntry = entry as PerformanceNavigationTiming;
        this.vitals.TTFB = navEntry.responseStart - navEntry.requestStart;
        this.vitals.TTI = navEntry.domInteractive - navEntry.navigationStart;
        this.reportVital('TTFB', this.vitals.TTFB);
        this.reportVital('TTI', this.vitals.TTI);
        break;
    }
  }

  private trackNavigationTiming() {
    if ('performance' in window && 'getEntriesByType' in performance) {
      const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (navEntries.length > 0) {
        const navEntry = navEntries[0];
        
        // Calculate key timing metrics
        const timings = {
          'DNS Lookup': navEntry.domainLookupEnd - navEntry.domainLookupStart,
          'TCP Connection': navEntry.connectEnd - navEntry.connectStart,
          'Request': navEntry.responseStart - navEntry.requestStart,
          'Response': navEntry.responseEnd - navEntry.responseStart,
          'DOM Processing': navEntry.domComplete - navEntry.domLoading,
          'Load Complete': navEntry.loadEventEnd - navEntry.navigationStart
        };

        Object.entries(timings).forEach(([name, value]) => {
          this.recordCustomMetric(name, value);
        });
      }
    }
  }

  private trackResourceTiming() {
    if ('performance' in window && 'getEntriesByType' in performance) {
      const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      
      // Group resources by type
      const resourceTypes = {
        scripts: resourceEntries.filter(entry => entry.name.includes('.js')),
        styles: resourceEntries.filter(entry => entry.name.includes('.css')),
        images: resourceEntries.filter(entry => /\.(png|jpg|jpeg|gif|svg|webp)/.test(entry.name)),
        fonts: resourceEntries.filter(entry => /\.(woff|woff2|ttf|otf)/.test(entry.name))
      };

      // Track slow resources
      Object.entries(resourceTypes).forEach(([type, resources]) => {
        const slowResources = resources.filter(resource => resource.duration > 1000);
        if (slowResources.length > 0) {
          this.recordCustomMetric(`Slow ${type}`, slowResources.length);
        }
      });
    }
  }

  private reportVital(name: string, value: number) {
    // Report to analytics service (implement based on your analytics provider)
    this.recordCustomMetric(`Core Web Vital: ${name}`, value);
    
    // Log performance issues
    const thresholds = {
      FCP: 1800, // 1.8s
      LCP: 2500, // 2.5s
      FID: 100,  // 100ms
      CLS: 0.1,  // 0.1
      TTFB: 800, // 800ms
      TTI: 3800  // 3.8s
    };

    const threshold = thresholds[name as keyof typeof thresholds];
    if (threshold && value > threshold) {
      console.warn(`Performance issue detected: ${name} = ${value}ms (threshold: ${threshold}ms)`);
      this.reportPerformanceIssue(name, value, threshold);
    }
  }

  private reportPerformanceIssue(metric: string, value: number, threshold: number) {
    // This would integrate with your error reporting service (e.g., Sentry)
    const issue = {
      type: 'performance',
      metric,
      value,
      threshold,
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: Date.now()
    };

    // Store locally for now (in production, send to monitoring service)
    const issues = JSON.parse(localStorage.getItem('performance-issues') || '[]');
    issues.push(issue);
    localStorage.setItem('performance-issues', JSON.stringify(issues.slice(-50))); // Keep last 50 issues
  }

  recordCustomMetric(name: string, value: number) {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: performance.now(),
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    this.metrics.push(metric);
    
    // Keep only recent metrics to prevent memory leaks
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-500);
    }
  }

  // Measure custom operations
  measureOperation<T>(name: string, operation: () => T): T {
    const start = performance.now();
    const result = operation();
    const duration = performance.now() - start;
    
    this.recordCustomMetric(name, duration);
    
    return result;
  }

  // Measure async operations
  async measureAsyncOperation<T>(name: string, operation: () => Promise<T>): Promise<T> {
    const start = performance.now();
    const result = await operation();
    const duration = performance.now() - start;
    
    this.recordCustomMetric(name, duration);
    
    return result;
  }

  // Get performance summary
  getPerformanceSummary() {
    return {
      vitals: this.vitals,
      customMetrics: this.metrics.slice(-20), // Last 20 metrics
      recommendations: this.generateRecommendations()
    };
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    
    if (this.vitals.FCP && this.vitals.FCP > 1800) {
      recommendations.push('Consider optimizing critical rendering path to improve First Contentful Paint');
    }
    
    if (this.vitals.LCP && this.vitals.LCP > 2500) {
      recommendations.push('Optimize largest contentful element (images, text blocks) to improve LCP');
    }
    
    if (this.vitals.FID && this.vitals.FID > 100) {
      recommendations.push('Reduce JavaScript execution time to improve First Input Delay');
    }
    
    if (this.vitals.CLS && this.vitals.CLS > 0.1) {
      recommendations.push('Stabilize layout to reduce Cumulative Layout Shift');
    }

    return recommendations;
  }

  // Clean up
  disconnect() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
}

// Singleton instance
let performanceMonitor: PerformanceMonitor | null = null;

export function getPerformanceMonitor(): PerformanceMonitor {
  if (!performanceMonitor) {
    performanceMonitor = new PerformanceMonitor();
  }
  return performanceMonitor;
}

// React hook for performance monitoring
export function usePerformanceMonitor() {
  const monitor = getPerformanceMonitor();
  
  return {
    recordMetric: (name: string, value: number) => monitor.recordCustomMetric(name, value),
    measureOperation: <T>(name: string, operation: () => T) => monitor.measureOperation(name, operation),
    measureAsyncOperation: <T>(name: string, operation: () => Promise<T>) => monitor.measureAsyncOperation(name, operation),
    getVitals: () => monitor.getPerformanceSummary().vitals,
    getSummary: () => monitor.getPerformanceSummary()
  };
}

export { PerformanceMonitor, type PerformanceMetric, type CoreWebVitals };