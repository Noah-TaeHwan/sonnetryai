import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { X, AlertTriangle, Clock, CreditCard } from 'lucide-react';
import { useSubscriptionGuard } from '~/lib/subscription-guard';
import { subscriptionNotificationService } from '~/lib/subscription-notifications';
import { useAuth } from '~/lib/auth-context';
import type { SubscriptionNotification } from '~/lib/subscription-notifications';

export function SubscriptionBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { featureAccess, isProSubscriber } = useSubscriptionGuard();
  
  const [notifications, setNotifications] = useState<SubscriptionNotification[]>([]);
  const [dismissedNotifications, setDismissedNotifications] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;

    const loadNotifications = async () => {
      const userNotifications = await subscriptionNotificationService.getUserNotifications(user.id, 5);
      const unreadNotifications = userNotifications.filter(n => !n.is_read);
      setNotifications(unreadNotifications);
    };

    loadNotifications();
  }, [user]);

  const handleDismissNotification = async (notificationId: string) => {
    setDismissedNotifications(prev => new Set(prev).add(notificationId));
    await subscriptionNotificationService.markNotificationAsRead(notificationId);
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const handleUpgrade = () => {
    navigate('/subscription');
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'subscription_expiring':
        return <Clock className="h-4 w-4" />;
      case 'subscription_expired':
        return <AlertTriangle className="h-4 w-4" />;
      case 'payment_failed':
        return <CreditCard className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getNotificationVariant = (type: string): 'default' | 'destructive' => {
    switch (type) {
      case 'subscription_expired':
      case 'payment_failed':
        return 'destructive';
      default:
        return 'default';
    }
  };

  // 사용량 제한 경고 표시
  const showUsageLimitWarning = () => {
    if (isProSubscriber || !featureAccess) return null;

    const warnings = [];

    if (featureAccess.remainingGhostTextRequests <= 5 && featureAccess.remainingGhostTextRequests > 0) {
      warnings.push(`${featureAccess.remainingGhostTextRequests} Ghost Text requests remaining today`);
    }

    if (featureAccess.remainingAIChatRequests <= 2 && featureAccess.remainingAIChatRequests > 0) {
      warnings.push(`${featureAccess.remainingAIChatRequests} AI Chat requests remaining today`);
    }

    if (featureAccess.remainingSmartImportRequests === 0) {
      warnings.push('Smart Import limit reached for today');
    }

    if (warnings.length === 0) return null;

    return (
      <Alert className="mb-4 border-yellow-200 bg-yellow-50">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="flex items-center justify-between">
          <div>
            <div className="font-medium text-yellow-800 mb-1">Usage Limit Warning</div>
            <div className="text-sm text-yellow-700">
              {warnings.join(' • ')}
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleUpgrade}
            className="ml-4 bg-yellow-600 hover:bg-yellow-700"
          >
            Upgrade to Pro
          </Button>
        </AlertDescription>
      </Alert>
    );
  };

  // 구독 알림 표시
  const visibleNotifications = notifications.filter(n => !dismissedNotifications.has(n.id));

  return (
    <div className="space-y-2">
      {/* 사용량 제한 경고 */}
      {showUsageLimitWarning()}

      {/* 구독 관련 알림들 */}
      {visibleNotifications.map((notification) => (
        <Alert
          key={notification.id}
          variant={getNotificationVariant(notification.type)}
          className="relative"
        >
          {getNotificationIcon(notification.type)}
          <AlertDescription className="flex items-center justify-between pr-8">
            <div>
              <div className="font-medium mb-1">{notification.title}</div>
              <div className="text-sm">{notification.message}</div>
            </div>
            <div className="flex items-center space-x-2">
              {(notification.type === 'subscription_expiring' || notification.type === 'subscription_expired') && (
                <Button
                  size="sm"
                  onClick={handleUpgrade}
                  variant={notification.type === 'subscription_expired' ? 'default' : 'outline'}
                >
                  {notification.type === 'subscription_expired' ? 'Resubscribe' : 'Renew Now'}
                </Button>
              )}
              {notification.type === 'payment_failed' && (
                <Button
                  size="sm"
                  onClick={() => navigate('/subscription')}
                  variant="outline"
                >
                  Update Payment
                </Button>
              )}
            </div>
          </AlertDescription>
          <Button
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2 h-6 w-6 p-0"
            onClick={() => handleDismissNotification(notification.id)}
          >
            <X className="h-4 w-4" />
          </Button>
        </Alert>
      ))}

      {/* 무료 플랜 사용자를 위한 업그레이드 배너 */}
      {!isProSubscriber && visibleNotifications.length === 0 && (
        <Alert className="border-indigo-200 bg-indigo-50">
          <CreditCard className="h-4 w-4 text-indigo-600" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <div className="font-medium text-indigo-800 mb-1">
                {t('subscription.freePlan.title')}
              </div>
              <div className="text-sm text-indigo-700">
                Upgrade to Pro for unlimited AI features, advanced analytics, and priority support
              </div>
            </div>
            <Button
              size="sm"
              onClick={handleUpgrade}
              className="ml-4 bg-indigo-600 hover:bg-indigo-700"
            >
              Upgrade to Pro
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Pro 구독자를 위한 상태 표시 */}
      {isProSubscriber && visibleNotifications.length === 0 && (
        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <Badge className="bg-green-500">Pro</Badge>
            <span className="text-sm text-green-800 font-medium">
              All Pro features active
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/subscription')}
            className="text-green-700 hover:text-green-800"
          >
            Manage Subscription
          </Button>
        </div>
      )}
    </div>
  );
}