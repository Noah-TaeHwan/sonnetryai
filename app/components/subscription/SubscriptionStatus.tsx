import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Calendar, CreditCard, AlertTriangle } from 'lucide-react';
import type { UserSubscription } from '~/lib/subscription-service';

interface SubscriptionStatusProps {
  subscription: UserSubscription | null;
  onManageSubscription?: () => void;
  onCancelSubscription?: () => void;
  isLoading?: boolean;
}

export function SubscriptionStatus({ 
  subscription, 
  onManageSubscription, 
  onCancelSubscription,
  isLoading 
}: SubscriptionStatusProps) {
  const { t } = useTranslation();

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CreditCard className="h-5 w-5" />
            <span>{t('subscription.status.title')}</span>
          </CardTitle>
          <CardDescription>
            {t('subscription.status.noSubscription')}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-500">{t('subscription.status.active')}</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">{t('subscription.status.cancelled')}</Badge>;
      case 'past_due':
        return <Badge className="bg-yellow-500">{t('subscription.status.pastDue')}</Badge>;
      case 'unpaid':
        return <Badge variant="destructive">{t('subscription.status.unpaid')}</Badge>;
      default:
        return <Badge variant="secondary">{t('subscription.status.inactive')}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const isActive = subscription.status === 'active';
  const willCancelAtPeriodEnd = subscription.cancel_at_period_end;
  const currentPeriodEnd = subscription.current_period_end;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CreditCard className="h-5 w-5" />
            <span>{t('subscription.status.title')}</span>
          </div>
          {getStatusBadge(subscription.status)}
        </CardTitle>
        <CardDescription>
          {subscription.plan?.name} - {subscription.plan?.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 구독 정보 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-700">
              {t('subscription.status.plan')}
            </div>
            <div className="text-lg font-semibold">
              {subscription.plan?.name}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-700">
              {t('subscription.status.price')}
            </div>
            <div className="text-lg font-semibold">
              ${(subscription.plan?.price_monthly || 0) / 100}/월
            </div>
          </div>
        </div>

        {/* 기간 정보 */}
        {currentPeriodEnd && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm font-medium text-gray-700">
              <Calendar className="h-4 w-4" />
              <span>
                {willCancelAtPeriodEnd 
                  ? t('subscription.status.endsOn') 
                  : t('subscription.status.renewsOn')
                }
              </span>
            </div>
            <div className="text-sm text-gray-600">
              {formatDate(currentPeriodEnd)}
            </div>
          </div>
        )}

        {/* 취소 예정 알림 */}
        {willCancelAtPeriodEnd && (
          <div className="flex items-start space-x-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div className="text-sm text-yellow-800">
              {t('subscription.status.cancelledNotice')}
            </div>
          </div>
        )}

        {/* 액션 버튼들 */}
        <div className="flex space-x-2 pt-4">
          {onManageSubscription && (
            <Button
              variant="outline"
              onClick={onManageSubscription}
              disabled={isLoading}
            >
              {t('subscription.manage')}
            </Button>
          )}

          {isActive && !willCancelAtPeriodEnd && onCancelSubscription && (
            <Button
              variant="destructive"
              onClick={onCancelSubscription}
              disabled={isLoading}
            >
              {t('subscription.cancel')}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}