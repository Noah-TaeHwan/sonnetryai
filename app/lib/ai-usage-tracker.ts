import { supabase } from './supabase';

export interface AIUsageRecord {
  id: string;
  user_id: string;
  service_type: 'ai_chat' | 'ghost_text' | 'smart_import';
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_usd: number;
  request_metadata: any;
  created_at: string;
}

export interface UsageSummary {
  totalRequests: number;
  totalTokens: number;
  totalCostUsd: number;
  inputTokens: number;
  outputTokens: number;
  averageCostPerRequest: number;
  serviceBreakdown: {
    [key: string]: {
      requests: number;
      tokens: number;
      cost: number;
    };
  };
}

export interface UsageLimits {
  dailyCostLimitUsd: number;
  monthlyCostLimitUsd: number;
  dailyTokenLimit: number;
  monthlyTokenLimit: number;
  dailyRequestLimit: number;
  monthlyRequestLimit: number;
}

export interface UsageAlert {
  type: 'approaching_limit' | 'limit_exceeded' | 'cost_spike' | 'unusual_usage';
  level: 'info' | 'warning' | 'critical';
  message: string;
  currentValue: number;
  limitValue: number;
  percentage: number;
  timestamp: Date;
  metadata?: any;
}

export class AIUsageTracker {
  private static readonly DEFAULT_LIMITS: UsageLimits = {
    dailyCostLimitUsd: 10.0,      // $10 per day
    monthlyCostLimitUsd: 200.0,   // $200 per month
    dailyTokenLimit: 500000,      // 500K tokens per day
    monthlyTokenLimit: 10000000,  // 10M tokens per month
    dailyRequestLimit: 1000,      // 1000 requests per day
    monthlyRequestLimit: 20000    // 20K requests per month
  };

  /**
   * Records AI API usage with actual token counts from Claude API
   */
  static async recordUsage(
    userId: string,
    serviceType: 'ai_chat' | 'ghost_text' | 'smart_import',
    inputTokens: number,
    outputTokens: number,
    metadata?: any
  ): Promise<void> {
    const totalTokens = inputTokens + outputTokens;
    
    // Calculate cost based on Claude 3.5 Sonnet pricing
    const inputCostUsd = (inputTokens / 1000000) * 3;   // $3 per million input tokens
    const outputCostUsd = (outputTokens / 1000000) * 15; // $15 per million output tokens
    const totalCostUsd = inputCostUsd + outputCostUsd;

    try {
      // Insert usage record
      const { error } = await supabase
        .from('ai_usage')
        .insert({
          user_id: userId,
          service_type: serviceType,
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          total_tokens: totalTokens,
          cost_usd: totalCostUsd,
          request_metadata: {
            timestamp: new Date().toISOString(),
            model: 'claude-3-5-sonnet-20241022',
            ...metadata
          }
        });

      if (error) {
        console.error('Failed to record AI usage:', error);
        return;
      }

      // Check for usage alerts
      await this.checkUsageAlerts(userId, serviceType, totalCostUsd, totalTokens);

    } catch (error) {
      console.error('Error recording AI usage:', error);
    }
  }

  /**
   * Gets daily usage summary for a user
   */
  static async getDailyUsage(userId: string, date?: Date): Promise<UsageSummary> {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from('ai_usage')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', startOfDay.toISOString())
      .lte('created_at', endOfDay.toISOString());

    if (error) {
      console.error('Failed to get daily usage:', error);
      return this.getEmptyUsageSummary();
    }

    return this.calculateUsageSummary(data || []);
  }

  /**
   * Gets monthly usage summary for a user
   */
  static async getMonthlyUsage(userId: string, year?: number, month?: number): Promise<UsageSummary> {
    const now = new Date();
    const targetYear = year || now.getFullYear();
    const targetMonth = month || now.getMonth();

    const startOfMonth = new Date(targetYear, targetMonth, 1);
    const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

    const { data, error } = await supabase
      .from('ai_usage')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', startOfMonth.toISOString())
      .lte('created_at', endOfMonth.toISOString());

    if (error) {
      console.error('Failed to get monthly usage:', error);
      return this.getEmptyUsageSummary();
    }

    return this.calculateUsageSummary(data || []);
  }

  /**
   * Checks if user can make a request based on current usage
   */
  static async canMakeRequest(
    userId: string,
    serviceType: 'ai_chat' | 'ghost_text' | 'smart_import',
    estimatedInputTokens: number,
    estimatedOutputTokens: number
  ): Promise<{
    allowed: boolean;
    reason?: string;
    currentUsage?: UsageSummary;
    limits?: UsageLimits;
    resetTime?: Date;
  }> {
    try {
      const limits = await this.getUserLimits(userId);
      const dailyUsage = await this.getDailyUsage(userId);
      const monthlyUsage = await this.getMonthlyUsage(userId);

      const estimatedCost = this.calculateEstimatedCost(estimatedInputTokens, estimatedOutputTokens);
      const estimatedTokens = estimatedInputTokens + estimatedOutputTokens;

      // Check daily limits
      if (dailyUsage.totalCostUsd + estimatedCost > limits.dailyCostLimitUsd) {
        return {
          allowed: false,
          reason: `Daily cost limit would be exceeded (${(dailyUsage.totalCostUsd + estimatedCost).toFixed(4)} > ${limits.dailyCostLimitUsd})`,
          currentUsage: dailyUsage,
          limits,
          resetTime: this.getNextDayReset()
        };
      }

      if (dailyUsage.totalTokens + estimatedTokens > limits.dailyTokenLimit) {
        return {
          allowed: false,
          reason: `Daily token limit would be exceeded (${dailyUsage.totalTokens + estimatedTokens} > ${limits.dailyTokenLimit})`,
          currentUsage: dailyUsage,
          limits,
          resetTime: this.getNextDayReset()
        };
      }

      if (dailyUsage.totalRequests + 1 > limits.dailyRequestLimit) {
        return {
          allowed: false,
          reason: `Daily request limit would be exceeded (${dailyUsage.totalRequests + 1} > ${limits.dailyRequestLimit})`,
          currentUsage: dailyUsage,
          limits,
          resetTime: this.getNextDayReset()
        };
      }

      // Check monthly limits
      if (monthlyUsage.totalCostUsd + estimatedCost > limits.monthlyCostLimitUsd) {
        return {
          allowed: false,
          reason: `Monthly cost limit would be exceeded (${(monthlyUsage.totalCostUsd + estimatedCost).toFixed(4)} > ${limits.monthlyCostLimitUsd})`,
          currentUsage: monthlyUsage,
          limits,
          resetTime: this.getNextMonthReset()
        };
      }

      if (monthlyUsage.totalTokens + estimatedTokens > limits.monthlyTokenLimit) {
        return {
          allowed: false,
          reason: `Monthly token limit would be exceeded (${monthlyUsage.totalTokens + estimatedTokens} > ${limits.monthlyTokenLimit})`,
          currentUsage: monthlyUsage,
          limits,
          resetTime: this.getNextMonthReset()
        };
      }

      if (monthlyUsage.totalRequests + 1 > limits.monthlyRequestLimit) {
        return {
          allowed: false,
          reason: `Monthly request limit would be exceeded (${monthlyUsage.totalRequests + 1} > ${limits.monthlyRequestLimit})`,
          currentUsage: monthlyUsage,
          limits,
          resetTime: this.getNextMonthReset()
        };
      }

      return {
        allowed: true,
        currentUsage: dailyUsage,
        limits
      };

    } catch (error) {
      console.error('Error checking usage limits:', error);
      // Allow request on error to avoid blocking users
      return { allowed: true };
    }
  }

  /**
   * Gets usage alerts for a user
   */
  static async getUsageAlerts(userId: string, maxAge: number = 86400000): Promise<UsageAlert[]> {
    const cutoff = new Date(Date.now() - maxAge);
    
    try {
      const { data, error } = await supabase
        .from('usage_alerts')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', cutoff.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to get usage alerts:', error);
        return [];
      }

      return (data || []).map(alert => ({
        type: alert.alert_type,
        level: alert.level,
        message: alert.message,
        currentValue: alert.current_value,
        limitValue: alert.limit_value,
        percentage: alert.percentage,
        timestamp: new Date(alert.created_at),
        metadata: alert.metadata
      }));

    } catch (error) {
      console.error('Error getting usage alerts:', error);
      return [];
    }
  }

  /**
   * Gets hourly usage statistics for visualization
   */
  static async getHourlyUsageStats(userId: string, hours: number = 24): Promise<Array<{
    hour: Date;
    requests: number;
    tokens: number;
    cost: number;
    serviceBreakdown: { [key: string]: { requests: number; tokens: number; cost: number } };
  }>> {
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - (hours * 60 * 60 * 1000));

    const { data, error } = await supabase
      .from('ai_usage')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', startTime.toISOString())
      .lte('created_at', endTime.toISOString())
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Failed to get hourly usage stats:', error);
      return [];
    }

    // Group by hour
    const hourlyStats: { [key: string]: any } = {};
    
    (data || []).forEach(record => {
      const hour = new Date(record.created_at);
      hour.setMinutes(0, 0, 0);
      const hourKey = hour.toISOString();

      if (!hourlyStats[hourKey]) {
        hourlyStats[hourKey] = {
          hour,
          requests: 0,
          tokens: 0,
          cost: 0,
          serviceBreakdown: {}
        };
      }

      const stats = hourlyStats[hourKey];
      stats.requests += 1;
      stats.tokens += record.total_tokens;
      stats.cost += record.cost_usd;

      if (!stats.serviceBreakdown[record.service_type]) {
        stats.serviceBreakdown[record.service_type] = {
          requests: 0,
          tokens: 0,
          cost: 0
        };
      }

      stats.serviceBreakdown[record.service_type].requests += 1;
      stats.serviceBreakdown[record.service_type].tokens += record.total_tokens;
      stats.serviceBreakdown[record.service_type].cost += record.cost_usd;
    });

    return Object.values(hourlyStats).sort((a, b) => a.hour.getTime() - b.hour.getTime());
  }

  /**
   * Calculates estimated cost for a request
   */
  private static calculateEstimatedCost(inputTokens: number, outputTokens: number): number {
    const inputCost = (inputTokens / 1000000) * 3;   // $3 per million input tokens
    const outputCost = (outputTokens / 1000000) * 15; // $15 per million output tokens
    return inputCost + outputCost;
  }

  /**
   * Gets user-specific limits (could be customized based on subscription)
   */
  private static async getUserLimits(userId: string): Promise<UsageLimits> {
    // For now, return default limits
    // In the future, this could check user subscription level
    return { ...this.DEFAULT_LIMITS };
  }

  /**
   * Calculates usage summary from raw records
   */
  private static calculateUsageSummary(records: any[]): UsageSummary {
    const summary: UsageSummary = {
      totalRequests: records.length,
      totalTokens: 0,
      totalCostUsd: 0,
      inputTokens: 0,
      outputTokens: 0,
      averageCostPerRequest: 0,
      serviceBreakdown: {}
    };

    records.forEach(record => {
      summary.totalTokens += record.total_tokens;
      summary.totalCostUsd += record.cost_usd;
      summary.inputTokens += record.input_tokens;
      summary.outputTokens += record.output_tokens;

      if (!summary.serviceBreakdown[record.service_type]) {
        summary.serviceBreakdown[record.service_type] = {
          requests: 0,
          tokens: 0,
          cost: 0
        };
      }

      summary.serviceBreakdown[record.service_type].requests += 1;
      summary.serviceBreakdown[record.service_type].tokens += record.total_tokens;
      summary.serviceBreakdown[record.service_type].cost += record.cost_usd;
    });

    summary.averageCostPerRequest = summary.totalRequests > 0 
      ? summary.totalCostUsd / summary.totalRequests 
      : 0;

    return summary;
  }

  /**
   * Returns empty usage summary
   */
  private static getEmptyUsageSummary(): UsageSummary {
    return {
      totalRequests: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      inputTokens: 0,
      outputTokens: 0,
      averageCostPerRequest: 0,
      serviceBreakdown: {}
    };
  }

  /**
   * Checks for usage alerts and creates them if necessary
   */
  private static async checkUsageAlerts(
    userId: string,
    serviceType: string,
    costUsd: number,
    tokens: number
  ): Promise<void> {
    try {
      const limits = await this.getUserLimits(userId);
      const dailyUsage = await this.getDailyUsage(userId);
      const monthlyUsage = await this.getMonthlyUsage(userId);

      const alerts: UsageAlert[] = [];

      // Check daily cost alerts
      const dailyCostPercentage = (dailyUsage.totalCostUsd / limits.dailyCostLimitUsd) * 100;
      if (dailyCostPercentage >= 80 && dailyCostPercentage < 100) {
        alerts.push({
          type: 'approaching_limit',
          level: 'warning',
          message: `Daily cost usage is at ${dailyCostPercentage.toFixed(1)}% of limit`,
          currentValue: dailyUsage.totalCostUsd,
          limitValue: limits.dailyCostLimitUsd,
          percentage: dailyCostPercentage,
          timestamp: new Date(),
          metadata: { period: 'daily', metric: 'cost' }
        });
      } else if (dailyCostPercentage >= 100) {
        alerts.push({
          type: 'limit_exceeded',
          level: 'critical',
          message: `Daily cost limit exceeded: $${dailyUsage.totalCostUsd.toFixed(4)}`,
          currentValue: dailyUsage.totalCostUsd,
          limitValue: limits.dailyCostLimitUsd,
          percentage: dailyCostPercentage,
          timestamp: new Date(),
          metadata: { period: 'daily', metric: 'cost' }
        });
      }

      // Check monthly cost alerts
      const monthlyCostPercentage = (monthlyUsage.totalCostUsd / limits.monthlyCostLimitUsd) * 100;
      if (monthlyCostPercentage >= 80 && monthlyCostPercentage < 100) {
        alerts.push({
          type: 'approaching_limit',
          level: 'warning',
          message: `Monthly cost usage is at ${monthlyCostPercentage.toFixed(1)}% of limit`,
          currentValue: monthlyUsage.totalCostUsd,
          limitValue: limits.monthlyCostLimitUsd,
          percentage: monthlyCostPercentage,
          timestamp: new Date(),
          metadata: { period: 'monthly', metric: 'cost' }
        });
      }

      // Check for cost spikes (single request > $1)
      if (costUsd > 1.0) {
        alerts.push({
          type: 'cost_spike',
          level: 'warning',
          message: `High cost request detected: $${costUsd.toFixed(4)} for ${serviceType}`,
          currentValue: costUsd,
          limitValue: 1.0,
          percentage: (costUsd / 1.0) * 100,
          timestamp: new Date(),
          metadata: { service: serviceType, tokens }
        });
      }

      // Save alerts to database
      for (const alert of alerts) {
        await this.saveUsageAlert(userId, alert);
      }

    } catch (error) {
      console.error('Error checking usage alerts:', error);
    }
  }

  /**
   * Saves usage alert to database
   */
  private static async saveUsageAlert(userId: string, alert: UsageAlert): Promise<void> {
    try {
      // Check if similar alert already exists in the last hour
      const oneHourAgo = new Date(Date.now() - 3600000);
      const { data: existingAlerts } = await supabase
        .from('usage_alerts')
        .select('id')
        .eq('user_id', userId)
        .eq('alert_type', alert.type)
        .eq('level', alert.level)
        .gte('created_at', oneHourAgo.toISOString());

      if (existingAlerts && existingAlerts.length > 0) {
        // Don't create duplicate alerts
        return;
      }

      const { error } = await supabase
        .from('usage_alerts')
        .insert({
          user_id: userId,
          alert_type: alert.type,
          level: alert.level,
          message: alert.message,
          current_value: alert.currentValue,
          limit_value: alert.limitValue,
          percentage: alert.percentage,
          metadata: alert.metadata
        });

      if (error) {
        console.error('Failed to save usage alert:', error);
      }

    } catch (error) {
      console.error('Error saving usage alert:', error);
    }
  }

  /**
   * Gets next day reset time
   */
  private static getNextDayReset(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Gets next month reset time
   */
  private static getNextMonthReset(): Date {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(0, 0, 0, 0);
    return nextMonth;
  }
}