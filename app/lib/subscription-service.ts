import { supabase } from './supabase';
import { lemonSqueezyService } from './lemon-squeezy';

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price_monthly: number;
  price_yearly?: number;
  features: string[];
  lemon_squeezy_product_id: string;
  lemon_squeezy_variant_id: string;
  is_active: boolean;
}

export interface UserSubscription {
  id: string;
  user_id: string;
  plan_id: string;
  lemon_squeezy_subscription_id?: string;
  lemon_squeezy_customer_id?: string;
  status: 'active' | 'inactive' | 'cancelled' | 'past_due' | 'unpaid';
  current_period_start?: string;
  current_period_end?: string;
  cancel_at_period_end: boolean;
  cancelled_at?: string;
  trial_start?: string;
  trial_end?: string;
  created_at: string;
  updated_at: string;
  plan?: SubscriptionPlan;
}

export interface PaymentRecord {
  id: string;
  user_id: string;
  subscription_id?: string;
  lemon_squeezy_order_id?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  created_at: string;
}

export interface AIUsageTracking {
  id: string;
  user_id: string;
  date: string;
  ghost_text_requests: number;
  ghost_text_tokens: number;
  chat_requests: number;
  chat_tokens: number;
  smart_import_requests: number;
  smart_import_tokens: number;
  total_cost_cents: number;
}

export class SubscriptionService {
  private static instance: SubscriptionService;
  
  private constructor() {}
  
  public static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  /**
   * 모든 활성 구독 플랜 조회
   */
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('price_monthly', { ascending: true });

    if (error) {
      console.error('Error fetching subscription plans:', error);
      throw new Error('Failed to fetch subscription plans');
    }

    return data || [];
  }

  /**
   * 사용자의 현재 구독 정보 조회
   */
  async getUserSubscription(userId: string): Promise<UserSubscription | null> {
    const { data, error } = await supabase
      .from('user_subscriptions')
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No subscription found
        return null;
      }
      console.error('Error fetching user subscription:', error);
      throw new Error('Failed to fetch user subscription');
    }

    return data;
  }

  /**
   * 구독 생성 또는 업데이트
   */
  async upsertUserSubscription(subscription: Partial<UserSubscription>): Promise<UserSubscription> {
    const { data, error } = await supabase
      .from('user_subscriptions')
      .upsert(subscription, {
        onConflict: 'user_id',
        ignoreDuplicates: false
      })
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .single();

    if (error) {
      console.error('Error upserting user subscription:', error);
      throw new Error('Failed to update user subscription');
    }

    return data;
  }

  /**
   * 결제 체크아웃 세션 생성
   */
  async createCheckoutSession(userId: string, planId: string, userEmail: string, userName?: string): Promise<{ checkoutUrl: string }> {
    // 플랜 정보 조회
    const { data: plan, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError || !plan) {
      throw new Error('Invalid subscription plan');
    }

    // Lemon Squeezy 체크아웃 세션 생성
    const { checkoutUrl } = await lemonSqueezyService.createCheckoutSession({
      productId: plan.lemon_squeezy_product_id,
      variantId: plan.lemon_squeezy_variant_id,
      customerEmail: userEmail,
      customerName: userName,
      customData: {
        user_id: userId,
        plan_id: planId,
      },
      redirectUrl: `${process.env.VITE_APP_URL || 'http://localhost:5173'}/subscription/success`,
    });

    return { checkoutUrl };
  }

  /**
   * 구독 취소
   */
  async cancelSubscription(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);
    
    if (!subscription || !subscription.lemon_squeezy_subscription_id) {
      throw new Error('No active subscription found');
    }

    // Lemon Squeezy에서 구독 취소
    const success = await lemonSqueezyService.cancelSubscriptionById(subscription.lemon_squeezy_subscription_id);
    
    if (success) {
      // 로컬 데이터베이스 업데이트
      await this.upsertUserSubscription({
        id: subscription.id,
        cancel_at_period_end: true,
        cancelled_at: new Date().toISOString(),
      });
    }

    return success;
  }

  /**
   * 구독 상태 동기화 (Lemon Squeezy에서 최신 정보 가져오기)
   */
  async syncSubscriptionStatus(userId: string): Promise<UserSubscription | null> {
    const subscription = await this.getUserSubscription(userId);
    
    if (!subscription || !subscription.lemon_squeezy_subscription_id) {
      return null;
    }

    // Lemon Squeezy에서 최신 구독 정보 조회
    const lemonSqueezyData = await lemonSqueezyService.getSubscriptionData(subscription.lemon_squeezy_subscription_id);
    
    if (!lemonSqueezyData) {
      return subscription;
    }

    // 로컬 데이터베이스 업데이트
    const updatedSubscription = await this.upsertUserSubscription({
      id: subscription.id,
      status: this.mapLemonSqueezyStatus(lemonSqueezyData.status),
      current_period_start: lemonSqueezyData.currentPeriodStart,
      current_period_end: lemonSqueezyData.currentPeriodEnd,
      trial_start: lemonSqueezyData.trialStart,
      trial_end: lemonSqueezyData.trialEnd,
      cancelled_at: lemonSqueezyData.cancelledAt,
    });

    return updatedSubscription;
  }

  /**
   * 결제 기록 저장
   */
  async recordPayment(payment: Omit<PaymentRecord, 'id' | 'created_at'>): Promise<PaymentRecord> {
    const { data, error } = await supabase
      .from('payment_records')
      .insert(payment)
      .select()
      .single();

    if (error) {
      console.error('Error recording payment:', error);
      throw new Error('Failed to record payment');
    }

    return data;
  }

  /**
   * 사용자의 결제 기록 조회
   */
  async getUserPaymentHistory(userId: string, limit: number = 10): Promise<PaymentRecord[]> {
    const { data, error } = await supabase
      .from('payment_records')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching payment history:', error);
      throw new Error('Failed to fetch payment history');
    }

    return data || [];
  }

  /**
   * AI 사용량 추적
   */
  async trackAIUsage(userId: string, usage: {
    ghost_text_requests?: number;
    ghost_text_tokens?: number;
    chat_requests?: number;
    chat_tokens?: number;
    smart_import_requests?: number;
    smart_import_tokens?: number;
    cost_cents?: number;
  }): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    const { error } = await supabase
      .from('ai_usage_tracking')
      .upsert({
        user_id: userId,
        date: today,
        ghost_text_requests: usage.ghost_text_requests || 0,
        ghost_text_tokens: usage.ghost_text_tokens || 0,
        chat_requests: usage.chat_requests || 0,
        chat_tokens: usage.chat_tokens || 0,
        smart_import_requests: usage.smart_import_requests || 0,
        smart_import_tokens: usage.smart_import_tokens || 0,
        total_cost_cents: usage.cost_cents || 0,
      }, {
        onConflict: 'user_id,date',
        ignoreDuplicates: false
      });

    if (error) {
      console.error('Error tracking AI usage:', error);
    }
  }

  /**
   * 사용자의 일일 AI 사용량 조회
   */
  async getDailyAIUsage(userId: string, date?: string): Promise<AIUsageTracking | null> {
    const targetDate = date || new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('ai_usage_tracking')
      .select('*')
      .eq('user_id', userId)
      .eq('date', targetDate)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No usage data found
        return null;
      }
      console.error('Error fetching AI usage:', error);
      return null;
    }

    return data;
  }

  /**
   * 사용자의 월간 AI 사용량 조회
   */
  async getMonthlyAIUsage(userId: string, year: number, month: number): Promise<AIUsageTracking[]> {
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]; // 해당 월의 마지막 날

    const { data, error } = await supabase
      .from('ai_usage_tracking')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });

    if (error) {
      console.error('Error fetching monthly AI usage:', error);
      return [];
    }

    return data || [];
  }

  /**
   * 사용자가 Pro 구독자인지 확인
   */
  async isProSubscriber(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);
    return subscription?.status === 'active';
  }

  /**
   * 사용량 제한 확인
   */
  async checkUsageLimits(userId: string): Promise<{
    canUseGhostText: boolean;
    canUseAIChat: boolean;
    canUseSmartImport: boolean;
    dailyUsage: AIUsageTracking | null;
    isProSubscriber: boolean;
  }> {
    const [isProSubscriber, dailyUsage] = await Promise.all([
      this.isProSubscriber(userId),
      this.getDailyAIUsage(userId)
    ]);

    // Pro 구독자는 무제한 사용 가능
    if (isProSubscriber) {
      return {
        canUseGhostText: true,
        canUseAIChat: true,
        canUseSmartImport: true,
        dailyUsage,
        isProSubscriber: true,
      };
    }

    // 무료 사용자 제한 (예시)
    const FREE_DAILY_LIMITS = {
      ghost_text_requests: 50,
      chat_requests: 10,
      smart_import_requests: 1,
    };

    return {
      canUseGhostText: !dailyUsage || dailyUsage.ghost_text_requests < FREE_DAILY_LIMITS.ghost_text_requests,
      canUseAIChat: !dailyUsage || dailyUsage.chat_requests < FREE_DAILY_LIMITS.chat_requests,
      canUseSmartImport: !dailyUsage || dailyUsage.smart_import_requests < FREE_DAILY_LIMITS.smart_import_requests,
      dailyUsage,
      isProSubscriber: false,
    };
  }

  /**
   * Lemon Squeezy 상태를 내부 상태로 매핑
   */
  private mapLemonSqueezyStatus(lemonSqueezyStatus: string): UserSubscription['status'] {
    switch (lemonSqueezyStatus.toLowerCase()) {
      case 'active':
        return 'active';
      case 'cancelled':
        return 'cancelled';
      case 'expired':
        return 'inactive';
      case 'past_due':
        return 'past_due';
      case 'unpaid':
        return 'unpaid';
      default:
        return 'inactive';
    }
  }
}

export const subscriptionService = SubscriptionService.getInstance();