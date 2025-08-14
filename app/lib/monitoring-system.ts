/**
 * Comprehensive monitoring system for SonnetryAI
 * Integrates error tracking, analytics, and performance monitoring
 */

import { getPerformanceMonitor } from './performance-monitor';
import { getMemoryMonitor } from './memory-monitor';

interface MonitoringConfig {
  sentryDsn?: string;
  vercelAnalytics?: boolean;
  enableUserTracking?: boolean;
  enablePerformanceTracking?: boolean;
  enableErrorTracking?: boolean;
  enableAIUsageTracking?: boolean;
  environment?: 'development' | 'staging' | 'production';
}

interface UserEvent {
  event: string;
  properties: Record<string, any>;
  timestamp: number;
  sessionId: string;
  userId?: string;
}

interface AIUsageMetric {
  model: string;
  operation: 'ghost_text' | 'chat' | 'import_analysis';
  tokensUsed: number;
  cost: number;
  responseTime: number;
  success: boolean;
  timestamp: number;
  userId?: string;
}

interface ErrorReport {
  error: Error;
  context: Record<string, any>;
  timestamp: number;
  userId?: string;
  sessionId: string;
  url: string;
  userAgent: string;
}

class MonitoringSystem {
  private config: MonitoringConfig;
  private sessionId: string;
  private userId?: string;
  private eventQueue: UserEvent[] = [];
  private aiUsageQueue: AIUsageMetric[] = [];
  private isInitialized = false;
  private flushInterval: NodeJS.Timeout | null = null;

  constructor(config: MonitoringConfig = {}) {
    this.config = {
      enableUserTracking: true,
      enablePerformanceTracking: true,
      enableErrorTracking: true,
      enableAIUsageTracking: true,
      environment: 'development',
      ...config
    };
    
    this.sessionId = this.generateSessionId();
    this.initialize();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async initialize() {
    if (this.isInitialized) return;

    // Only initialize in browser environment
    if (typeof window === 'undefined') {
      console.debug('Monitoring system skipped - server environment');
      return;
    }

    try {
      // Initialize Sentry for error tracking
      if (this.config.enableErrorTracking && this.config.sentryDsn) {
        await this.initializeSentry();
      }

      // Initialize Vercel Analytics
      if (this.config.vercelAnalytics) {
        await this.initializeVercelAnalytics();
      }

      // Initialize performance monitoring
      if (this.config.enablePerformanceTracking) {
        this.initializePerformanceMonitoring();
      }

      // Start periodic data flushing
      this.startPeriodicFlush();

      // Track page view
      this.trackPageView();

      this.isInitialized = true;
      console.debug('Monitoring system initialized');
    } catch (error) {
      console.error('Failed to initialize monitoring system:', error);
    }
  }

  private async initializeSentry() {
    try {
      // Dynamic import to avoid bundling if not needed
      const Sentry = await import('@sentry/browser').catch(() => {
        console.warn('Sentry not available, error tracking disabled');
        return null;
      });
      
      if (!Sentry) {
        return;
      }
      
      Sentry.init({
        dsn: this.config.sentryDsn,
        environment: this.config.environment,
        integrations: [
          new Sentry.BrowserTracing(),
        ],
        tracesSampleRate: this.config.environment === 'production' ? 0.1 : 1.0,
        beforeSend: (event) => {
          // Filter out development errors in production
          if (this.config.environment === 'production' && event.exception) {
            const error = event.exception.values?.[0];
            if (error?.value?.includes('Development') || error?.value?.includes('HMR')) {
              return null;
            }
          }
          return event;
        }
      });

      // Set user context if available
      if (this.userId) {
        Sentry.setUser({ id: this.userId });
      }

      console.debug('Sentry initialized');
    } catch (error) {
      console.warn('Failed to initialize Sentry:', error);
    }
  }

  private async initializeVercelAnalytics() {
    // Skip Vercel Analytics initialization for now
    console.debug('Vercel Analytics disabled in development');
  }

  private initializePerformanceMonitoring() {
    const performanceMonitor = getPerformanceMonitor();
    const memoryMonitor = getMemoryMonitor();

    // Start memory monitoring
    memoryMonitor.startMonitoring(10000); // Every 10 seconds

    // Track Core Web Vitals
    this.trackCoreWebVitals();

    console.debug('Performance monitoring initialized');
  }

  private trackCoreWebVitals() {
    // Only run in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    // Track FCP, LCP, FID, CLS
    if ('PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            this.trackEvent('core_web_vital', {
              name: entry.name,
              value: entry.startTime || (entry as any).value,
              rating: this.getVitalRating(entry.name, entry.startTime || (entry as any).value)
            });
          }
        });

        observer.observe({ entryTypes: ['paint', 'largest-contentful-paint', 'first-input', 'layout-shift'] });
      } catch (error) {
        console.warn('Failed to observe Core Web Vitals:', error);
      }
    }
  }

  private getVitalRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    const thresholds = {
      'first-contentful-paint': { good: 1800, poor: 3000 },
      'largest-contentful-paint': { good: 2500, poor: 4000 },
      'first-input-delay': { good: 100, poor: 300 },
      'cumulative-layout-shift': { good: 0.1, poor: 0.25 }
    };

    const threshold = thresholds[name as keyof typeof thresholds];
    if (!threshold) return 'good';

    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
  }

  private startPeriodicFlush() {
    // Flush data every 30 seconds
    this.flushInterval = setInterval(() => {
      this.flushData();
    }, 30000);

    // Flush on page unload
    window.addEventListener('beforeunload', () => {
      this.flushData();
    });
  }

  // Set user ID for tracking
  setUserId(userId: string) {
    this.userId = userId;
    
    // Update Sentry user context
    if (this.config.enableErrorTracking) {
      import('@sentry/browser').then(Sentry => {
        Sentry.setUser({ id: userId });
      }).catch(() => {});
    }
  }

  // Track user events
  trackEvent(event: string, properties: Record<string, any> = {}) {
    if (!this.config.enableUserTracking) return;

    const userEvent: UserEvent = {
      event,
      properties: {
        ...properties,
        url: window.location.href,
        referrer: document.referrer,
        timestamp: Date.now()
      },
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId
    };

    this.eventQueue.push(userEvent);

    // Flush immediately for critical events
    const criticalEvents = ['error', 'crash', 'payment_success', 'signup'];
    if (criticalEvents.includes(event)) {
      this.flushData();
    }
  }

  // Track page views
  trackPageView(page?: string) {
    this.trackEvent('page_view', {
      page: page || window.location.pathname,
      title: document.title,
      search: window.location.search
    });
  }

  // Track AI usage for cost monitoring
  trackAIUsage(metric: Omit<AIUsageMetric, 'timestamp' | 'userId'>) {
    if (!this.config.enableAIUsageTracking) return;

    const aiMetric: AIUsageMetric = {
      ...metric,
      timestamp: Date.now(),
      userId: this.userId
    };

    this.aiUsageQueue.push(aiMetric);

    // Track as regular event too
    this.trackEvent('ai_usage', {
      model: metric.model,
      operation: metric.operation,
      tokensUsed: metric.tokensUsed,
      cost: metric.cost,
      responseTime: metric.responseTime,
      success: metric.success
    });
  }

  // Track errors
  trackError(error: Error, context: Record<string, any> = {}) {
    if (!this.config.enableErrorTracking) return;

    const errorReport: ErrorReport = {
      error,
      context: {
        ...context,
        sessionId: this.sessionId,
        userId: this.userId
      },
      timestamp: Date.now(),
      userId: this.userId,
      sessionId: this.sessionId,
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    // Send to Sentry if available
    import('@sentry/browser').then(Sentry => {
      Sentry.captureException(error, {
        contexts: { custom: context },
        user: this.userId ? { id: this.userId } : undefined
      });
    }).catch(() => {});

    // Track as event
    this.trackEvent('error', {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      ...context
    });

    console.error('Tracked error:', error, context);
  }

  // Get usage statistics
  getUsageStats() {
    const stats = {
      totalEvents: this.eventQueue.length,
      totalAIUsage: this.aiUsageQueue.length,
      sessionDuration: Date.now() - parseInt(this.sessionId.split('_')[1]),
      sessionId: this.sessionId,
      userId: this.userId
    };

    // Add AI usage summary
    if (this.aiUsageQueue.length > 0) {
      const totalCost = this.aiUsageQueue.reduce((sum, metric) => sum + metric.cost, 0);
      const totalTokens = this.aiUsageQueue.reduce((sum, metric) => sum + metric.tokensUsed, 0);
      const avgResponseTime = this.aiUsageQueue.reduce((sum, metric) => sum + metric.responseTime, 0) / this.aiUsageQueue.length;

      Object.assign(stats, {
        aiUsage: {
          totalCost,
          totalTokens,
          avgResponseTime,
          operations: this.aiUsageQueue.length
        }
      });
    }

    return stats;
  }

  // Flush queued data
  private async flushData() {
    if (this.eventQueue.length === 0 && this.aiUsageQueue.length === 0) {
      return;
    }

    try {
      // Send events to analytics endpoint
      if (this.eventQueue.length > 0) {
        await this.sendEvents([...this.eventQueue]);
        this.eventQueue.length = 0;
      }

      // Send AI usage metrics
      if (this.aiUsageQueue.length > 0) {
        await this.sendAIUsageMetrics([...this.aiUsageQueue]);
        this.aiUsageQueue.length = 0;
      }
    } catch (error) {
      console.error('Failed to flush monitoring data:', error);
    }
  }

  private async sendEvents(events: UserEvent[]) {
    try {
      // In production, this would send to your analytics service
      // For now, we'll store locally and log
      const existingEvents = JSON.parse(localStorage.getItem('analytics-events') || '[]');
      existingEvents.push(...events);
      
      // Keep only recent events (last 1000)
      const recentEvents = existingEvents.slice(-1000);
      localStorage.setItem('analytics-events', JSON.stringify(recentEvents));

      console.debug(`Flushed ${events.length} events to local storage`);
    } catch (error) {
      console.error('Failed to send events:', error);
    }
  }

  private async sendAIUsageMetrics(metrics: AIUsageMetric[]) {
    try {
      // In production, this would send to your cost monitoring service
      const existingMetrics = JSON.parse(localStorage.getItem('ai-usage-metrics') || '[]');
      existingMetrics.push(...metrics);
      
      // Keep only recent metrics (last 500)
      const recentMetrics = existingMetrics.slice(-500);
      localStorage.setItem('ai-usage-metrics', JSON.stringify(recentMetrics));

      console.debug(`Flushed ${metrics.length} AI usage metrics to local storage`);
    } catch (error) {
      console.error('Failed to send AI usage metrics:', error);
    }
  }

  // Get stored analytics data (for debugging/analysis)
  getStoredAnalytics() {
    try {
      return {
        events: JSON.parse(localStorage.getItem('analytics-events') || '[]'),
        aiUsage: JSON.parse(localStorage.getItem('ai-usage-metrics') || '[]')
      };
    } catch (error) {
      console.error('Failed to retrieve stored analytics:', error);
      return { events: [], aiUsage: [] };
    }
  }

  // Clean up
  cleanup() {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }

    // Final flush
    this.flushData();

    // Cleanup memory monitor
    const memoryMonitor = getMemoryMonitor();
    memoryMonitor.cleanup();

    console.debug('Monitoring system cleaned up');
  }
}

// Singleton instance
let monitoringSystem: MonitoringSystem | null = null;

export function getMonitoringSystem(config?: MonitoringConfig): MonitoringSystem {
  // Only initialize in browser environment
  if (typeof window === 'undefined') {
    // Return a mock monitoring system for SSR
    return {
      trackEvent: () => {},
      trackPageView: () => {},
      trackAIUsage: () => {},
      trackError: () => {},
      setUserId: () => {},
      getUsageStats: () => ({ totalEvents: 0, totalPageViews: 0, totalAIUsage: 0, totalErrors: 0 })
    } as any;
  }

  if (!monitoringSystem) {
    monitoringSystem = new MonitoringSystem(config);
  }
  return monitoringSystem;
}

// React hook for monitoring
export function useMonitoring() {
  const monitoring = getMonitoringSystem();

  return {
    trackEvent: (event: string, properties?: Record<string, any>) => 
      monitoring.trackEvent(event, properties),
    trackPageView: (page?: string) => monitoring.trackPageView(page),
    trackAIUsage: (metric: Omit<AIUsageMetric, 'timestamp' | 'userId'>) => 
      monitoring.trackAIUsage(metric),
    trackError: (error: Error, context?: Record<string, any>) => 
      monitoring.trackError(error, context),
    setUserId: (userId: string) => monitoring.setUserId(userId),
    getUsageStats: () => monitoring.getUsageStats()
  };
}

// AI Usage Cost Calculator
export class AIUsageCostCalculator {
  private static readonly PRICING = {
    'claude-3-5-sonnet': {
      input: 3.00 / 1000000,  // $3 per million input tokens
      output: 15.00 / 1000000 // $15 per million output tokens
    }
  };

  static calculateCost(
    model: string,
    inputTokens: number,
    outputTokens: number
  ): number {
    const pricing = this.PRICING[model as keyof typeof this.PRICING];
    if (!pricing) {
      console.warn(`Unknown model pricing: ${model}`);
      return 0;
    }

    return (inputTokens * pricing.input) + (outputTokens * pricing.output);
  }

  static getDailyCostLimit(): number {
    // $5 per day limit for MVP
    return 5.00;
  }

  static getMonthlyCostLimit(): number {
    // $100 per month limit for MVP
    return 100.00;
  }

  static checkCostLimits(dailyCost: number, monthlyCost: number): {
    dailyExceeded: boolean;
    monthlyExceeded: boolean;
    warnings: string[];
  } {
    const warnings: string[] = [];
    const dailyLimit = this.getDailyCostLimit();
    const monthlyLimit = this.getMonthlyCostLimit();

    const dailyExceeded = dailyCost > dailyLimit;
    const monthlyExceeded = monthlyCost > monthlyLimit;

    if (dailyCost > dailyLimit * 0.8) {
      warnings.push(`Daily AI usage approaching limit: $${dailyCost.toFixed(2)}/$${dailyLimit.toFixed(2)}`);
    }

    if (monthlyCost > monthlyLimit * 0.8) {
      warnings.push(`Monthly AI usage approaching limit: $${monthlyCost.toFixed(2)}/$${monthlyLimit.toFixed(2)}`);
    }

    return { dailyExceeded, monthlyExceeded, warnings };
  }
}

export { MonitoringSystem, type MonitoringConfig, type UserEvent, type AIUsageMetric, type ErrorReport };