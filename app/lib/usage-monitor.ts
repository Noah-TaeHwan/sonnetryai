// API Usage Monitoring and Cost Control System
export interface UsageMetrics {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  dailyRequests: number;
  dailyTokens: number;
  dailyCost: number;
  hourlyRequests: number;
  hourlyTokens: number;
  hourlyCost: number;
  averageResponseTime: number;
  errorRate: number;
}

export interface UsageLimits {
  dailyCostLimit: number;
  hourlyCostLimit: number;
  dailyRequestLimit: number;
  hourlyRequestLimit: number;
  dailyTokenLimit: number;
  hourlyTokenLimit: number;
  maxResponseTime: number;
  maxErrorRate: number;
}

export interface UsageAlert {
  type: 'cost' | 'requests' | 'tokens' | 'performance' | 'errors';
  level: 'warning' | 'critical';
  message: string;
  currentValue: number;
  limit: number;
  timestamp: Date;
}

export class UsageMonitor {
  private metrics: UsageMetrics = {
    totalRequests: 0,
    totalTokens: 0,
    totalCost: 0,
    dailyRequests: 0,
    dailyTokens: 0,
    dailyCost: 0,
    hourlyRequests: 0,
    hourlyTokens: 0,
    hourlyCost: 0,
    averageResponseTime: 0,
    errorRate: 0
  };

  private limits: UsageLimits = {
    dailyCostLimit: 5.0, // $5 per day
    hourlyCostLimit: 1.0, // $1 per hour
    dailyRequestLimit: 1000,
    hourlyRequestLimit: 200,
    dailyTokenLimit: 100000,
    hourlyTokenLimit: 20000,
    maxResponseTime: 1000, // 1 second
    maxErrorRate: 0.05 // 5%
  };

  private requestHistory: Array<{
    timestamp: Date;
    tokens: number;
    cost: number;
    responseTime: number;
    success: boolean;
  }> = [];

  private alerts: UsageAlert[] = [];
  private lastResetTime = new Date();
  private lastHourlyResetTime = new Date();

  constructor(limits?: Partial<UsageLimits>) {
    if (limits) {
      this.limits = { ...this.limits, ...limits };
    }

    // Load persisted data
    this.loadFromStorage();

    // Set up periodic cleanup and reset
    setInterval(() => this.cleanup(), 60000); // Every minute
    setInterval(() => this.resetHourlyMetrics(), 3600000); // Every hour
    setInterval(() => this.resetDailyMetrics(), 86400000); // Every day
  }

  /**
   * Record API usage
   */
  recordUsage(tokens: number, cost: number, responseTime: number, success: boolean = true): void {
    const now = new Date();
    
    // Update total metrics
    this.metrics.totalRequests++;
    this.metrics.totalTokens += tokens;
    this.metrics.totalCost += cost;
    
    // Update daily metrics
    this.metrics.dailyRequests++;
    this.metrics.dailyTokens += tokens;
    this.metrics.dailyCost += cost;
    
    // Update hourly metrics
    this.metrics.hourlyRequests++;
    this.metrics.hourlyTokens += tokens;
    this.metrics.hourlyCost += cost;
    
    // Update average response time
    this.metrics.averageResponseTime = 
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / 
      this.metrics.totalRequests;
    
    // Update error rate
    const recentRequests = this.requestHistory.filter(r => 
      now.getTime() - r.timestamp.getTime() < 3600000 // Last hour
    );
    const recentErrors = recentRequests.filter(r => !r.success).length;
    this.metrics.errorRate = recentRequests.length > 0 ? recentErrors / recentRequests.length : 0;
    
    // Add to history
    this.requestHistory.push({
      timestamp: now,
      tokens,
      cost,
      responseTime,
      success
    });
    
    // Check limits and generate alerts
    this.checkLimits();
    
    // Persist data
    this.saveToStorage();
  }

  /**
   * Check if request should be allowed based on current usage
   */
  canMakeRequest(): { allowed: boolean; reason?: string } {
    // Check daily limits
    if (this.metrics.dailyCost >= this.limits.dailyCostLimit) {
      return { allowed: false, reason: 'Daily cost limit exceeded' };
    }
    
    if (this.metrics.dailyRequests >= this.limits.dailyRequestLimit) {
      return { allowed: false, reason: 'Daily request limit exceeded' };
    }
    
    if (this.metrics.dailyTokens >= this.limits.dailyTokenLimit) {
      return { allowed: false, reason: 'Daily token limit exceeded' };
    }
    
    // Check hourly limits
    if (this.metrics.hourlyCost >= this.limits.hourlyCostLimit) {
      return { allowed: false, reason: 'Hourly cost limit exceeded' };
    }
    
    if (this.metrics.hourlyRequests >= this.limits.hourlyRequestLimit) {
      return { allowed: false, reason: 'Hourly request limit exceeded' };
    }
    
    if (this.metrics.hourlyTokens >= this.limits.hourlyTokenLimit) {
      return { allowed: false, reason: 'Hourly token limit exceeded' };
    }
    
    // Check error rate
    if (this.metrics.errorRate > this.limits.maxErrorRate) {
      return { allowed: false, reason: 'Error rate too high - cooling down' };
    }
    
    return { allowed: true };
  }

  /**
   * Get current usage metrics
   */
  getMetrics(): UsageMetrics {
    return { ...this.metrics };
  }

  /**
   * Get usage limits
   */
  getLimits(): UsageLimits {
    return { ...this.limits };
  }

  /**
   * Update usage limits
   */
  updateLimits(newLimits: Partial<UsageLimits>): void {
    this.limits = { ...this.limits, ...newLimits };
    this.saveToStorage();
  }

  /**
   * Get recent alerts
   */
  getAlerts(maxAge: number = 3600000): UsageAlert[] {
    const cutoff = new Date(Date.now() - maxAge);
    return this.alerts.filter(alert => alert.timestamp > cutoff);
  }

  /**
   * Clear alerts
   */
  clearAlerts(): void {
    this.alerts = [];
    this.saveToStorage();
  }

  /**
   * Get usage statistics for the last N hours
   */
  getHourlyStats(hours: number = 24): Array<{
    hour: Date;
    requests: number;
    tokens: number;
    cost: number;
    averageResponseTime: number;
    errorRate: number;
  }> {
    const now = new Date();
    const stats: Array<{
      hour: Date;
      requests: number;
      tokens: number;
      cost: number;
      averageResponseTime: number;
      errorRate: number;
    }> = [];

    for (let i = 0; i < hours; i++) {
      const hourStart = new Date(now.getTime() - (i + 1) * 3600000);
      const hourEnd = new Date(now.getTime() - i * 3600000);
      
      const hourRequests = this.requestHistory.filter(r => 
        r.timestamp >= hourStart && r.timestamp < hourEnd
      );
      
      const totalTokens = hourRequests.reduce((sum, r) => sum + r.tokens, 0);
      const totalCost = hourRequests.reduce((sum, r) => sum + r.cost, 0);
      const totalResponseTime = hourRequests.reduce((sum, r) => sum + r.responseTime, 0);
      const errors = hourRequests.filter(r => !r.success).length;
      
      stats.unshift({
        hour: hourStart,
        requests: hourRequests.length,
        tokens: totalTokens,
        cost: totalCost,
        averageResponseTime: hourRequests.length > 0 ? totalResponseTime / hourRequests.length : 0,
        errorRate: hourRequests.length > 0 ? errors / hourRequests.length : 0
      });
    }

    return stats;
  }

  /**
   * Check usage limits and generate alerts
   */
  private checkLimits(): void {
    const now = new Date();
    
    // Check cost limits
    if (this.metrics.dailyCost >= this.limits.dailyCostLimit * 0.9) {
      this.addAlert({
        type: 'cost',
        level: this.metrics.dailyCost >= this.limits.dailyCostLimit ? 'critical' : 'warning',
        message: `Daily cost limit ${this.metrics.dailyCost >= this.limits.dailyCostLimit ? 'exceeded' : 'approaching'}: $${this.metrics.dailyCost.toFixed(2)}`,
        currentValue: this.metrics.dailyCost,
        limit: this.limits.dailyCostLimit,
        timestamp: now
      });
    }
    
    if (this.metrics.hourlyCost >= this.limits.hourlyCostLimit * 0.9) {
      this.addAlert({
        type: 'cost',
        level: this.metrics.hourlyCost >= this.limits.hourlyCostLimit ? 'critical' : 'warning',
        message: `Hourly cost limit ${this.metrics.hourlyCost >= this.limits.hourlyCostLimit ? 'exceeded' : 'approaching'}: $${this.metrics.hourlyCost.toFixed(2)}`,
        currentValue: this.metrics.hourlyCost,
        limit: this.limits.hourlyCostLimit,
        timestamp: now
      });
    }
    
    // Check request limits
    if (this.metrics.dailyRequests >= this.limits.dailyRequestLimit * 0.9) {
      this.addAlert({
        type: 'requests',
        level: this.metrics.dailyRequests >= this.limits.dailyRequestLimit ? 'critical' : 'warning',
        message: `Daily request limit ${this.metrics.dailyRequests >= this.limits.dailyRequestLimit ? 'exceeded' : 'approaching'}: ${this.metrics.dailyRequests}`,
        currentValue: this.metrics.dailyRequests,
        limit: this.limits.dailyRequestLimit,
        timestamp: now
      });
    }
    
    // Check performance
    if (this.metrics.averageResponseTime > this.limits.maxResponseTime) {
      this.addAlert({
        type: 'performance',
        level: 'warning',
        message: `Average response time too high: ${this.metrics.averageResponseTime.toFixed(0)}ms`,
        currentValue: this.metrics.averageResponseTime,
        limit: this.limits.maxResponseTime,
        timestamp: now
      });
    }
    
    // Check error rate
    if (this.metrics.errorRate > this.limits.maxErrorRate) {
      this.addAlert({
        type: 'errors',
        level: this.metrics.errorRate > this.limits.maxErrorRate * 2 ? 'critical' : 'warning',
        message: `Error rate too high: ${(this.metrics.errorRate * 100).toFixed(1)}%`,
        currentValue: this.metrics.errorRate,
        limit: this.limits.maxErrorRate,
        timestamp: now
      });
    }
  }

  /**
   * Add alert (avoiding duplicates)
   */
  private addAlert(alert: UsageAlert): void {
    // Check if similar alert already exists in the last 5 minutes
    const recentSimilar = this.alerts.find(a => 
      a.type === alert.type && 
      a.level === alert.level &&
      Date.now() - a.timestamp.getTime() < 300000 // 5 minutes
    );
    
    if (!recentSimilar) {
      this.alerts.push(alert);
      
      // Keep only last 100 alerts
      if (this.alerts.length > 100) {
        this.alerts = this.alerts.slice(-100);
      }
      
      // Log critical alerts
      if (alert.level === 'critical') {
        console.error('Usage Monitor Critical Alert:', alert.message);
      } else {
        console.warn('Usage Monitor Warning:', alert.message);
      }
    }
  }

  /**
   * Reset daily metrics
   */
  private resetDailyMetrics(): void {
    const now = new Date();
    if (now.getDate() !== this.lastResetTime.getDate()) {
      this.metrics.dailyRequests = 0;
      this.metrics.dailyTokens = 0;
      this.metrics.dailyCost = 0;
      this.lastResetTime = now;
      this.saveToStorage();
    }
  }

  /**
   * Reset hourly metrics
   */
  private resetHourlyMetrics(): void {
    const now = new Date();
    if (now.getHours() !== this.lastHourlyResetTime.getHours()) {
      this.metrics.hourlyRequests = 0;
      this.metrics.hourlyTokens = 0;
      this.metrics.hourlyCost = 0;
      this.lastHourlyResetTime = now;
      this.saveToStorage();
    }
  }

  /**
   * Clean up old data
   */
  private cleanup(): void {
    const cutoff = new Date(Date.now() - 86400000); // 24 hours ago
    
    // Remove old request history
    this.requestHistory = this.requestHistory.filter(r => r.timestamp > cutoff);
    
    // Remove old alerts
    this.alerts = this.alerts.filter(a => a.timestamp > cutoff);
    
    // Reset metrics if needed
    this.resetDailyMetrics();
    this.resetHourlyMetrics();
  }

  /**
   * Save data to localStorage
   */
  private saveToStorage(): void {
    if (typeof window === 'undefined') return;
    
    try {
      const data = {
        metrics: this.metrics,
        limits: this.limits,
        alerts: this.alerts,
        requestHistory: this.requestHistory.slice(-1000), // Keep last 1000 requests
        lastResetTime: this.lastResetTime,
        lastHourlyResetTime: this.lastHourlyResetTime
      };
      
      localStorage.setItem('usage-monitor', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save usage data:', error);
    }
  }

  /**
   * Load data from localStorage
   */
  private loadFromStorage(): void {
    if (typeof window === 'undefined') return;
    
    try {
      const data = localStorage.getItem('usage-monitor');
      if (data) {
        const parsed = JSON.parse(data);
        
        this.metrics = { ...this.metrics, ...parsed.metrics };
        this.limits = { ...this.limits, ...parsed.limits };
        this.alerts = parsed.alerts || [];
        this.requestHistory = (parsed.requestHistory || []).map((r: any) => ({
          ...r,
          timestamp: new Date(r.timestamp)
        }));
        this.lastResetTime = new Date(parsed.lastResetTime || Date.now());
        this.lastHourlyResetTime = new Date(parsed.lastHourlyResetTime || Date.now());
      }
    } catch (error) {
      console.error('Failed to load usage data:', error);
    }
  }
}

// Singleton instance for global use
export const usageMonitor = new UsageMonitor();