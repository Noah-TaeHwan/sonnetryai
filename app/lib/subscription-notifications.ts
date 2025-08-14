import { supabase } from './supabase';
import { subscriptionService } from './subscription-service';

export interface NotificationPreferences {
  email_notifications: boolean;
  subscription_reminders: boolean;
  payment_failures: boolean;
  feature_updates: boolean;
}

export interface SubscriptionNotification {
  id: string;
  user_id: string;
  type: 'subscription_expiring' | 'subscription_expired' | 'payment_failed' | 'subscription_cancelled';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  expires_at?: string;
}

export class SubscriptionNotificationService {
  private static instance: SubscriptionNotificationService;
  
  private constructor() {}
  
  public static getInstance(): SubscriptionNotificationService {
    if (!SubscriptionNotificationService.instance) {
      SubscriptionNotificationService.instance = new SubscriptionNotificationService();
    }
    return SubscriptionNotificationService.instance;
  }

  /**
   * 구독 만료 예정 알림 생성
   */
  async createExpirationWarning(userId: string, daysUntilExpiration: number): Promise<void> {
    const subscription = await subscriptionService.getUserSubscription(userId);
    
    if (!subscription || subscription.status !== 'active') {
      return;
    }

    const notification: Omit<SubscriptionNotification, 'id' | 'created_at'> = {
      user_id: userId,
      type: 'subscription_expiring',
      title: daysUntilExpiration === 1 
        ? 'Subscription expires tomorrow'
        : `Subscription expires in ${daysUntilExpiration} days`,
      message: daysUntilExpiration === 1
        ? 'Your SonnetryAI Pro subscription expires tomorrow. Renew now to continue enjoying unlimited AI features.'
        : `Your SonnetryAI Pro subscription expires in ${daysUntilExpiration} days. Don't lose access to your Pro features.`,
      is_read: false,
      expires_at: subscription.current_period_end,
    };

    await this.createNotification(notification);
    
    // 이메일 알림도 전송 (사용자 설정에 따라)
    const preferences = await this.getUserNotificationPreferences(userId);
    if (preferences.email_notifications && preferences.subscription_reminders) {
      await this.sendEmailNotification(userId, notification);
    }
  }

  /**
   * 구독 만료 알림 생성
   */
  async createExpirationNotification(userId: string): Promise<void> {
    const notification: Omit<SubscriptionNotification, 'id' | 'created_at'> = {
      user_id: userId,
      type: 'subscription_expired',
      title: 'Subscription expired',
      message: 'Your SonnetryAI Pro subscription has expired. You now have access to free plan features only. Resubscribe to restore Pro features.',
      is_read: false,
    };

    await this.createNotification(notification);
    
    const preferences = await this.getUserNotificationPreferences(userId);
    if (preferences.email_notifications) {
      await this.sendEmailNotification(userId, notification);
    }
  }

  /**
   * 결제 실패 알림 생성
   */
  async createPaymentFailureNotification(userId: string, reason?: string): Promise<void> {
    const notification: Omit<SubscriptionNotification, 'id' | 'created_at'> = {
      user_id: userId,
      type: 'payment_failed',
      title: 'Payment failed',
      message: reason 
        ? `Your subscription payment failed: ${reason}. Please update your payment method to continue your Pro subscription.`
        : 'Your subscription payment failed. Please update your payment method to continue your Pro subscription.',
      is_read: false,
    };

    await this.createNotification(notification);
    
    const preferences = await this.getUserNotificationPreferences(userId);
    if (preferences.email_notifications && preferences.payment_failures) {
      await this.sendEmailNotification(userId, notification);
    }
  }

  /**
   * 구독 취소 확인 알림 생성
   */
  async createCancellationNotification(userId: string, endDate: string): Promise<void> {
    const notification: Omit<SubscriptionNotification, 'id' | 'created_at'> = {
      user_id: userId,
      type: 'subscription_cancelled',
      title: 'Subscription cancelled',
      message: `Your SonnetryAI Pro subscription has been cancelled. You'll continue to have Pro access until ${new Date(endDate).toLocaleDateString()}.`,
      is_read: false,
      expires_at: endDate,
    };

    await this.createNotification(notification);
    
    const preferences = await this.getUserNotificationPreferences(userId);
    if (preferences.email_notifications) {
      await this.sendEmailNotification(userId, notification);
    }
  }

  /**
   * 사용자의 알림 목록 조회
   */
  async getUserNotifications(userId: string, limit: number = 20): Promise<SubscriptionNotification[]> {
    const { data, error } = await supabase
      .from('subscription_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }

    return data || [];
  }

  /**
   * 읽지 않은 알림 개수 조회
   */
  async getUnreadNotificationCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('subscription_notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('Error counting unread notifications:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * 알림을 읽음으로 표시
   */
  async markNotificationAsRead(notificationId: string): Promise<void> {
    const { error } = await supabase
      .from('subscription_notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * 모든 알림을 읽음으로 표시
   */
  async markAllNotificationsAsRead(userId: string): Promise<void> {
    const { error } = await supabase
      .from('subscription_notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  /**
   * 만료된 알림 삭제
   */
  async cleanupExpiredNotifications(): Promise<void> {
    const { error } = await supabase
      .from('subscription_notifications')
      .delete()
      .lt('expires_at', new Date().toISOString());

    if (error) {
      console.error('Error cleaning up expired notifications:', error);
    }
  }

  /**
   * 사용자 알림 설정 조회
   */
  async getUserNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    const { data, error } = await supabase
      .from('user_notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // 기본 설정 반환
      return {
        email_notifications: true,
        subscription_reminders: true,
        payment_failures: true,
        feature_updates: false,
      };
    }

    return data;
  }

  /**
   * 사용자 알림 설정 업데이트
   */
  async updateNotificationPreferences(userId: string, preferences: Partial<NotificationPreferences>): Promise<void> {
    const { error } = await supabase
      .from('user_notification_preferences')
      .upsert({
        user_id: userId,
        ...preferences,
      }, {
        onConflict: 'user_id'
      });

    if (error) {
      console.error('Error updating notification preferences:', error);
      throw new Error('Failed to update notification preferences');
    }
  }

  /**
   * 구독 만료 예정자 확인 및 알림 전송 (크론 작업용)
   */
  async checkAndNotifyExpiringSubscriptions(): Promise<void> {
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const oneDayFromNow = new Date();
    oneDayFromNow.setDate(oneDayFromNow.getDate() + 1);

    // 3일 후 만료 예정인 구독들
    const { data: expiring3Days } = await supabase
      .from('user_subscriptions')
      .select('user_id, current_period_end')
      .eq('status', 'active')
      .gte('current_period_end', threeDaysFromNow.toISOString().split('T')[0])
      .lt('current_period_end', new Date(threeDaysFromNow.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

    // 1일 후 만료 예정인 구독들
    const { data: expiring1Day } = await supabase
      .from('user_subscriptions')
      .select('user_id, current_period_end')
      .eq('status', 'active')
      .gte('current_period_end', oneDayFromNow.toISOString().split('T')[0])
      .lt('current_period_end', new Date(oneDayFromNow.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

    // 3일 전 알림 전송
    if (expiring3Days) {
      for (const subscription of expiring3Days) {
        await this.createExpirationWarning(subscription.user_id, 3);
      }
    }

    // 1일 전 알림 전송
    if (expiring1Day) {
      for (const subscription of expiring1Day) {
        await this.createExpirationWarning(subscription.user_id, 1);
      }
    }
  }

  /**
   * 알림 생성 (내부 메서드)
   */
  private async createNotification(notification: Omit<SubscriptionNotification, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('subscription_notifications')
      .insert(notification);

    if (error) {
      console.error('Error creating notification:', error);
    }
  }

  /**
   * 이메일 알림 전송 (내부 메서드)
   */
  private async sendEmailNotification(userId: string, notification: Omit<SubscriptionNotification, 'id' | 'created_at'>): Promise<void> {
    // 실제 이메일 전송 로직은 여기에 구현
    // 예: SendGrid, AWS SES, 또는 다른 이메일 서비스 사용
    console.log(`Sending email notification to user ${userId}:`, notification);
    
    // TODO: 실제 이메일 전송 구현
    // await emailService.send({
    //   to: userEmail,
    //   subject: notification.title,
    //   body: notification.message,
    //   template: 'subscription-notification'
    // });
  }
}

export const subscriptionNotificationService = SubscriptionNotificationService.getInstance();