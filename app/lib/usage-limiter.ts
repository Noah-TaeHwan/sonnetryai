import { subscriptionGuard } from './subscription-guard';
import { subscriptionNotificationService } from './subscription-notifications';

export interface UsageLimitResult {
  allowed: boolean;
  reason?: string;
  remainingUsage?: number;
  upgradeRequired?: boolean;
  resetTime?: Date;
}

export interface CostEstimate {
  estimatedTokens: number;
  estimatedCostCents: number;
  isWithinBudget: boolean;
  dailyBudgetCents?: number;
  monthlyBudgetCents?: number;
}

export class UsageLimiter {
  private static instance: UsageLimiter;
  
  // 비용 계산 상수 (Claude 3.5 Sonnet 기준)
  private static readonly COST_PER_INPUT_TOKEN = 0.003 / 1000; // $3 per million tokens
  private static readonly COST_PER_OUTPUT_TOKEN = 0.015 / 1000; // $15 per million tokens
  
  // 일일 비용 제한 (센트 단위)
  private static readonly DAILY_BUDGET_CENTS = 1000; // $10/day
  private static readonly MONTHLY_BUDGET_CENTS = 20000; // $200/month
  
  private constructor() {}
  
  public static getInstance(): UsageLimiter {
    if (!UsageLimiter.instance) {
      UsageLimiter.instance = new UsageLimiter();
    }
    return UsageLimiter.instance;
  }

  /**
   * Ghost Text 사용 가능 여부 확인
   */
  async checkGhostTextUsage(userId: string, estimatedTokens: number = 50): Promise<UsageLimitResult> {
    const canUse = await subscriptionGuard.canUseFeature(userId, 'ghost_text');
    
    if (!canUse) {
      const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
      
      return {
        allowed: false,
        reason: subscriptionGuard.getUpgradeMessage('ghost_text'),
        remainingUsage: featureAccess.remainingGhostTextRequests,
        upgradeRequired: !featureAccess.isProSubscriber,
        resetTime: this.getNextResetTime()
      };
    }

    // Pro 사용자의 경우 비용 확인
    const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
    if (featureAccess.isProSubscriber) {
      const costCheck = await this.checkCostLimits(userId, estimatedTokens, estimatedTokens * 0.3);
      
      if (!costCheck.isWithinBudget) {
        return {
          allowed: false,
          reason: 'Daily cost limit reached. Usage will reset tomorrow.',
          resetTime: this.getNextResetTime()
        };
      }
    }

    return { allowed: true };
  }

  /**
   * AI Chat 사용 가능 여부 확인
   */
  async checkAIChatUsage(userId: string, estimatedInputTokens: number = 100, estimatedOutputTokens: number = 200): Promise<UsageLimitResult> {
    const canUse = await subscriptionGuard.canUseFeature(userId, 'ai_chat');
    
    if (!canUse) {
      const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
      
      return {
        allowed: false,
        reason: subscriptionGuard.getUpgradeMessage('ai_chat'),
        remainingUsage: featureAccess.remainingAIChatRequests,
        upgradeRequired: !featureAccess.isProSubscriber,
        resetTime: this.getNextResetTime()
      };
    }

    // Pro 사용자의 경우 비용 확인
    const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
    if (featureAccess.isProSubscriber) {
      const costCheck = await this.checkCostLimits(userId, estimatedInputTokens, estimatedOutputTokens);
      
      if (!costCheck.isWithinBudget) {
        return {
          allowed: false,
          reason: 'Daily cost limit reached. Usage will reset tomorrow.',
          resetTime: this.getNextResetTime()
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Smart Import 사용 가능 여부 확인
   */
  async checkSmartImportUsage(userId: string, estimatedTokens: number = 5000): Promise<UsageLimitResult> {
    const canUse = await subscriptionGuard.canUseFeature(userId, 'smart_import');
    
    if (!canUse) {
      const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
      
      return {
        allowed: false,
        reason: subscriptionGuard.getUpgradeMessage('smart_import'),
        remainingUsage: featureAccess.remainingSmartImportRequests,
        upgradeRequired: !featureAccess.isProSubscriber,
        resetTime: this.getNextResetTime()
      };
    }

    // Pro 사용자의 경우 비용 확인
    const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
    if (featureAccess.isProSubscriber) {
      const costCheck = await this.checkCostLimits(userId, estimatedTokens, estimatedTokens * 0.5);
      
      if (!costCheck.isWithinBudget) {
        return {
          allowed: false,
          reason: 'Daily cost limit reached. Usage will reset tomorrow.',
          resetTime: this.getNextResetTime()
        };
      }
    }

    return { allowed: true };
  }

  /**
   * 비용 제한 확인 (Pro 사용자용)
   */
  async checkCostLimits(userId: string, inputTokens: number, outputTokens: number): Promise<CostEstimate> {
    const estimatedCostCents = this.calculateCost(inputTokens, outputTokens);
    
    // 현재 일일 사용량 확인
    const { subscriptionService } = await import('./subscription-service');
    const dailyUsage = await subscriptionService.getDailyAIUsage(userId);
    const currentDailyCostCents = dailyUsage?.total_cost_cents || 0;
    
    // 월간 사용량 확인
    const now = new Date();
    const monthlyUsage = await subscriptionService.getMonthlyAIUsage(userId, now.getFullYear(), now.getMonth() + 1);
    const currentMonthlyCostCents = monthlyUsage.reduce((sum, day) => sum + day.total_cost_cents, 0);

    const isWithinDailyBudget = (currentDailyCostCents + estimatedCostCents) <= UsageLimiter.DAILY_BUDGET_CENTS;
    const isWithinMonthlyBudget = (currentMonthlyCostCents + estimatedCostCents) <= UsageLimiter.MONTHLY_BUDGET_CENTS;

    return {
      estimatedTokens: inputTokens + outputTokens,
      estimatedCostCents,
      isWithinBudget: isWithinDailyBudget && isWithinMonthlyBudget,
      dailyBudgetCents: UsageLimiter.DAILY_BUDGET_CENTS,
      monthlyBudgetCents: UsageLimiter.MONTHLY_BUDGET_CENTS
    };
  }

  /**
   * 사용량 기록 및 제한 업데이트
   */
  async recordUsage(
    userId: string, 
    feature: 'ghost_text' | 'ai_chat' | 'smart_import',
    actualInputTokens: number,
    actualOutputTokens: number = 0
  ): Promise<void> {
    const totalTokens = actualInputTokens + actualOutputTokens;
    const costCents = this.calculateCost(actualInputTokens, actualOutputTokens);

    // Record usage in new AI usage tracker
    const { AIUsageTracker } = await import('./ai-usage-tracker');
    await AIUsageTracker.recordUsage(
      userId,
      feature,
      actualInputTokens,
      actualOutputTokens,
      {
        timestamp: new Date().toISOString(),
        feature
      }
    );

    // 사용량 기록 (기존 시스템과 호환성 유지)
    await subscriptionGuard.incrementUsage(userId, feature, totalTokens);

    // 비용 기록 (기존 시스템과 호환성 유지)
    const { subscriptionService } = await import('./subscription-service');
    await subscriptionService.trackAIUsage(userId, {
      [`${feature}_requests`]: 1,
      [`${feature}_tokens`]: totalTokens,
      cost_cents: costCents
    });

    // 사용량이 높을 때 알림 생성
    await this.checkAndCreateUsageAlerts(userId, feature, costCents);
  }

  /**
   * 사용량 알림 확인 및 생성
   */
  private async checkAndCreateUsageAlerts(userId: string, feature: string, costCents: number): Promise<void> {
    const featureAccess = await subscriptionGuard.checkFeatureAccess(userId);
    
    // 무료 사용자 제한 경고
    if (!featureAccess.isProSubscriber) {
      const remainingUsage = this.getRemainingUsage(feature, featureAccess);
      
      if (remainingUsage <= 5 && remainingUsage > 0) {
        await this.createUsageWarningNotification(userId, feature, remainingUsage);
      } else if (remainingUsage === 0) {
        await this.createUsageLimitReachedNotification(userId, feature);
      }
    }

    // Pro 사용자 비용 경고
    if (featureAccess.isProSubscriber && costCents > 100) { // $1 이상 사용 시
      const { subscriptionService } = await import('./subscription-service');
      const dailyUsage = await subscriptionService.getDailyAIUsage(userId);
      const dailyCostCents = dailyUsage?.total_cost_cents || 0;
      
      if (dailyCostCents > UsageLimiter.DAILY_BUDGET_CENTS * 0.8) { // 일일 예산의 80% 초과 시
        await this.createCostWarningNotification(userId, dailyCostCents);
      }
    }
  }

  /**
   * 비용 계산
   */
  private calculateCost(inputTokens: number, outputTokens: number): number {
    const inputCost = inputTokens * UsageLimiter.COST_PER_INPUT_TOKEN;
    const outputCost = outputTokens * UsageLimiter.COST_PER_OUTPUT_TOKEN;
    return Math.round((inputCost + outputCost) * 100); // 센트 단위로 변환
  }

  /**
   * 다음 리셋 시간 계산
   */
  private getNextResetTime(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * 남은 사용량 계산
   */
  private getRemainingUsage(feature: string, featureAccess: any): number {
    switch (feature) {
      case 'ghost_text':
        return featureAccess.remainingGhostTextRequests;
      case 'ai_chat':
        return featureAccess.remainingAIChatRequests;
      case 'smart_import':
        return featureAccess.remainingSmartImportRequests;
      default:
        return 0;
    }
  }

  /**
   * 사용량 경고 알림 생성
   */
  private async createUsageWarningNotification(userId: string, feature: string, remaining: number): Promise<void> {
    const featureNames = {
      ghost_text: 'Ghost Text',
      ai_chat: 'AI Chat',
      smart_import: 'Smart Import'
    };

    // 중복 알림 방지를 위해 오늘 이미 같은 알림이 있는지 확인
    const notifications = await subscriptionNotificationService.getUserNotifications(userId, 10);
    const today = new Date().toDateString();
    const hasWarningToday = notifications.some(n => 
      n.type === 'usage_warning' && 
      new Date(n.created_at).toDateString() === today &&
      n.message.includes(featureNames[feature as keyof typeof featureNames])
    );

    if (!hasWarningToday) {
      // 실제로는 subscription-notifications.ts에 usage_warning 타입을 추가해야 함
      console.log(`Usage warning for ${userId}: ${remaining} ${featureNames[feature as keyof typeof featureNames]} requests remaining`);
    }
  }

  /**
   * 사용량 한도 도달 알림 생성
   */
  private async createUsageLimitReachedNotification(userId: string, feature: string): Promise<void> {
    const featureNames = {
      ghost_text: 'Ghost Text',
      ai_chat: 'AI Chat',
      smart_import: 'Smart Import'
    };

    console.log(`Usage limit reached for ${userId}: ${featureNames[feature as keyof typeof featureNames]} daily limit exceeded`);
  }

  /**
   * 비용 경고 알림 생성
   */
  private async createCostWarningNotification(userId: string, dailyCostCents: number): Promise<void> {
    const costDollars = dailyCostCents / 100;
    console.log(`Cost warning for ${userId}: Daily usage cost is $${costDollars.toFixed(2)}`);
  }

  /**
   * 토큰 수 추정 (텍스트 길이 기반)
   */
  static estimateTokens(text: string): number {
    // 대략적인 토큰 추정: 영어는 4자당 1토큰, 한국어는 2자당 1토큰
    const englishChars = text.match(/[a-zA-Z\s]/g)?.length || 0;
    const koreanChars = text.match(/[가-힣]/g)?.length || 0;
    const otherChars = text.length - englishChars - koreanChars;
    
    return Math.ceil(englishChars / 4 + koreanChars / 2 + otherChars / 3);
  }

  /**
   * 사용량 제한 상태 확인
   */
  async getUsageLimitStatus(userId: string): Promise<{
    ghostText: UsageLimitResult;
    aiChat: UsageLimitResult;
    smartImport: UsageLimitResult;
  }> {
    const [ghostText, aiChat, smartImport] = await Promise.all([
      this.checkGhostTextUsage(userId),
      this.checkAIChatUsage(userId),
      this.checkSmartImportUsage(userId)
    ]);

    return { ghostText, aiChat, smartImport };
  }
}

export const usageLimiter = UsageLimiter.getInstance();