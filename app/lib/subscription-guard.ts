import { subscriptionService } from './subscription-service';
import { useAuth } from './auth-context';
import { useEffect, useState } from 'react';

export interface FeatureAccess {
  canUseGhostText: boolean;
  canUseAIChat: boolean;
  canUseSmartImport: boolean;
  canCreateUnlimitedProjects: boolean;
  canExportAdvanced: boolean;
  canAccessAnalytics: boolean;
  remainingGhostTextRequests: number;
  remainingAIChatRequests: number;
  remainingSmartImportRequests: number;
  isProSubscriber: boolean;
  subscriptionStatus: string | null;
}

export interface UsageLimits {
  ghostTextDaily: number;
  aiChatDaily: number;
  smartImportDaily: number;
  maxProjects: number;
}

// 무료 사용자 제한
export const FREE_LIMITS: UsageLimits = {
  ghostTextDaily: 50,
  aiChatDaily: 10,
  smartImportDaily: 1,
  maxProjects: 3,
};

// Pro 사용자 제한 (무제한)
export const PRO_LIMITS: UsageLimits = {
  ghostTextDaily: -1, // -1은 무제한을 의미
  aiChatDaily: -1,
  smartImportDaily: -1,
  maxProjects: -1,
};

export class SubscriptionGuard {
  private static instance: SubscriptionGuard;
  
  private constructor() {}
  
  public static getInstance(): SubscriptionGuard {
    if (!SubscriptionGuard.instance) {
      SubscriptionGuard.instance = new SubscriptionGuard();
    }
    return SubscriptionGuard.instance;
  }

  /**
   * 사용자의 기능 접근 권한 확인
   */
  async checkFeatureAccess(userId: string): Promise<FeatureAccess> {
    const [subscription, usageLimits] = await Promise.all([
      subscriptionService.getUserSubscription(userId),
      subscriptionService.checkUsageLimits(userId)
    ]);

    const isProSubscriber = subscription?.status === 'active';
    const limits = isProSubscriber ? PRO_LIMITS : FREE_LIMITS;

    return {
      canUseGhostText: usageLimits.canUseGhostText,
      canUseAIChat: usageLimits.canUseAIChat,
      canUseSmartImport: usageLimits.canUseSmartImport,
      canCreateUnlimitedProjects: isProSubscriber,
      canExportAdvanced: isProSubscriber,
      canAccessAnalytics: isProSubscriber,
      remainingGhostTextRequests: this.calculateRemaining(
        usageLimits.dailyUsage?.ghost_text_requests || 0,
        limits.ghostTextDaily
      ),
      remainingAIChatRequests: this.calculateRemaining(
        usageLimits.dailyUsage?.chat_requests || 0,
        limits.aiChatDaily
      ),
      remainingSmartImportRequests: this.calculateRemaining(
        usageLimits.dailyUsage?.smart_import_requests || 0,
        limits.smartImportDaily
      ),
      isProSubscriber,
      subscriptionStatus: subscription?.status || null,
    };
  }

  /**
   * 특정 기능 사용 가능 여부 확인
   */
  async canUseFeature(userId: string, feature: 'ghost_text' | 'ai_chat' | 'smart_import'): Promise<boolean> {
    const access = await this.checkFeatureAccess(userId);
    
    switch (feature) {
      case 'ghost_text':
        return access.canUseGhostText;
      case 'ai_chat':
        return access.canUseAIChat;
      case 'smart_import':
        return access.canUseSmartImport;
      default:
        return false;
    }
  }

  /**
   * 프로젝트 생성 가능 여부 확인
   */
  async canCreateProject(userId: string): Promise<{ canCreate: boolean; reason?: string }> {
    const subscription = await subscriptionService.getUserSubscription(userId);
    const isProSubscriber = subscription?.status === 'active';

    if (isProSubscriber) {
      return { canCreate: true };
    }

    // 무료 사용자의 경우 프로젝트 개수 확인
    const { data: projectCount } = await subscriptionService.supabase
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    const currentProjects = projectCount || 0;

    if (currentProjects >= FREE_LIMITS.maxProjects) {
      return {
        canCreate: false,
        reason: `Free plan is limited to ${FREE_LIMITS.maxProjects} projects. Upgrade to Pro for unlimited projects.`
      };
    }

    return { canCreate: true };
  }

  /**
   * 기능 사용량 증가
   */
  async incrementUsage(userId: string, feature: 'ghost_text' | 'ai_chat' | 'smart_import', tokens?: number): Promise<void> {
    const usage = {
      ghost_text_requests: feature === 'ghost_text' ? 1 : 0,
      ghost_text_tokens: feature === 'ghost_text' ? (tokens || 0) : 0,
      chat_requests: feature === 'ai_chat' ? 1 : 0,
      chat_tokens: feature === 'ai_chat' ? (tokens || 0) : 0,
      smart_import_requests: feature === 'smart_import' ? 1 : 0,
      smart_import_tokens: feature === 'smart_import' ? (tokens || 0) : 0,
    };

    await subscriptionService.trackAIUsage(userId, usage);
  }

  /**
   * 사용량 제한 도달 시 업그레이드 메시지 생성
   */
  getUpgradeMessage(feature: 'ghost_text' | 'ai_chat' | 'smart_import'): string {
    const messages = {
      ghost_text: `You've reached your daily limit of ${FREE_LIMITS.ghostTextDaily} Ghost Text requests. Upgrade to Pro for unlimited AI writing assistance.`,
      ai_chat: `You've reached your daily limit of ${FREE_LIMITS.aiChatDaily} AI Chat requests. Upgrade to Pro for unlimited AI conversations.`,
      smart_import: `You've reached your daily limit of ${FREE_LIMITS.smartImportDaily} Smart Import requests. Upgrade to Pro for unlimited manuscript analysis.`,
    };

    return messages[feature];
  }

  /**
   * 기능별 제한 정보 반환
   */
  getFeatureLimits(isProSubscriber: boolean): UsageLimits {
    return isProSubscriber ? PRO_LIMITS : FREE_LIMITS;
  }

  /**
   * 남은 사용량 계산
   */
  private calculateRemaining(used: number, limit: number): number {
    if (limit === -1) return -1; // 무제한
    return Math.max(0, limit - used);
  }
}

/**
 * React Hook: 구독 상태 및 기능 접근 권한 확인
 */
export function useSubscriptionGuard() {
  const { user } = useAuth();
  const [featureAccess, setFeatureAccess] = useState<FeatureAccess | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setFeatureAccess(null);
      setLoading(false);
      return;
    }

    const checkAccess = async () => {
      try {
        const guard = SubscriptionGuard.getInstance();
        const access = await guard.checkFeatureAccess(user.id);
        setFeatureAccess(access);
      } catch (error) {
        console.error('Error checking feature access:', error);
        setFeatureAccess(null);
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [user]);

  const refreshAccess = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const guard = SubscriptionGuard.getInstance();
      const access = await guard.checkFeatureAccess(user.id);
      setFeatureAccess(access);
    } catch (error) {
      console.error('Error refreshing feature access:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    featureAccess,
    loading,
    refreshAccess,
    isProSubscriber: featureAccess?.isProSubscriber || false,
  };
}

/**
 * React Hook: 특정 기능 사용 가능 여부 확인
 */
export function useFeatureGuard(feature: 'ghost_text' | 'ai_chat' | 'smart_import') {
  const { user } = useAuth();
  const [canUse, setCanUse] = useState(false);
  const [loading, setLoading] = useState(true);
  const [upgradeMessage, setUpgradeMessage] = useState<string>('');

  useEffect(() => {
    if (!user) {
      setCanUse(false);
      setLoading(false);
      return;
    }

    const checkFeature = async () => {
      try {
        const guard = SubscriptionGuard.getInstance();
        const canUseFeature = await guard.canUseFeature(user.id, feature);
        setCanUse(canUseFeature);
        
        if (!canUseFeature) {
          setUpgradeMessage(guard.getUpgradeMessage(feature));
        }
      } catch (error) {
        console.error(`Error checking ${feature} access:`, error);
        setCanUse(false);
      } finally {
        setLoading(false);
      }
    };

    checkFeature();
  }, [user, feature]);

  const incrementUsage = async (tokens?: number) => {
    if (!user) return;
    
    const guard = SubscriptionGuard.getInstance();
    await guard.incrementUsage(user.id, feature, tokens);
    
    // 사용량 증가 후 다시 확인
    const canUseFeature = await guard.canUseFeature(user.id, feature);
    setCanUse(canUseFeature);
    
    if (!canUseFeature) {
      setUpgradeMessage(guard.getUpgradeMessage(feature));
    }
  };

  return {
    canUse,
    loading,
    upgradeMessage,
    incrementUsage,
  };
}

export const subscriptionGuard = SubscriptionGuard.getInstance();