import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { PricingCard } from '~/components/subscription/PricingCard';
import { SubscriptionStatus } from '~/components/subscription/SubscriptionStatus';
import { subscriptionService } from '~/lib/subscription-service';
import { useAuth } from '~/lib/auth-context';
import { Loader2, AlertCircle } from 'lucide-react';
import type { SubscriptionPlan, UserSubscription } from '~/lib/subscription-service';

export default function SubscriptionPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    loadSubscriptionData();
  }, [user, navigate]);

  const loadSubscriptionData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [plansData, subscriptionData] = await Promise.all([
        subscriptionService.getSubscriptionPlans(),
        subscriptionService.getUserSubscription(user!.id)
      ]);

      setPlans(plansData);
      setCurrentSubscription(subscriptionData);
    } catch (err) {
      console.error('Error loading subscription data:', err);
      setError(t('subscription.errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    if (!user) return;

    try {
      const { checkoutUrl } = await subscriptionService.createCheckoutSession(
        user.id,
        planId,
        user.email || '',
        user.user_metadata?.full_name
      );

      // Lemon Squeezy 결제 페이지로 리다이렉트
      window.location.href = checkoutUrl;
    } catch (err) {
      console.error('Error creating checkout session:', err);
      setError(t('subscription.errors.checkoutFailed'));
    }
  };

  const handleCancelSubscription = async () => {
    if (!user || !currentSubscription) return;

    const confirmed = window.confirm(t('subscription.confirmCancel'));
    if (!confirmed) return;

    try {
      await subscriptionService.cancelSubscription(user.id);
      await loadSubscriptionData(); // 데이터 새로고침
    } catch (err) {
      console.error('Error cancelling subscription:', err);
      setError(t('subscription.errors.cancelFailed'));
    }
  };

  const handleManageSubscription = () => {
    // Lemon Squeezy 고객 포털로 리다이렉트 (구현 필요)
    window.open('https://app.lemonsqueezy.com/my-orders', '_blank');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          {t('subscription.title')}
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          {t('subscription.description')}
        </p>
      </div>

      {error && (
        <Alert className="mb-6" variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* 현재 구독 상태 */}
      <div className="mb-8">
        <SubscriptionStatus
          subscription={currentSubscription}
          onManageSubscription={handleManageSubscription}
          onCancelSubscription={handleCancelSubscription}
          isLoading={loading}
        />
      </div>

      {/* 구독 플랜들 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {plans.map((plan) => (
          <PricingCard
            key={plan.id}
            plan={plan}
            isCurrentPlan={currentSubscription?.plan_id === plan.id && currentSubscription?.status === 'active'}
            onSubscribe={handleSubscribe}
            isLoading={loading}
          />
        ))}
      </div>

      {/* 무료 플랜 정보 */}
      <Card className="bg-gray-50">
        <CardHeader>
          <CardTitle>{t('subscription.freePlan.title')}</CardTitle>
          <CardDescription>
            {t('subscription.freePlan.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="font-medium text-gray-700 mb-1">
                {t('subscription.freePlan.ghostText')}
              </div>
              <div className="text-gray-600">
                {t('subscription.freePlan.ghostTextLimit')}
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-700 mb-1">
                {t('subscription.freePlan.aiChat')}
              </div>
              <div className="text-gray-600">
                {t('subscription.freePlan.aiChatLimit')}
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-700 mb-1">
                {t('subscription.freePlan.smartImport')}
              </div>
              <div className="text-gray-600">
                {t('subscription.freePlan.smartImportLimit')}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FAQ 섹션 */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold text-center mb-8">
          {t('subscription.faq.title')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('subscription.faq.q1.question')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                {t('subscription.faq.q1.answer')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('subscription.faq.q2.question')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                {t('subscription.faq.q2.answer')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('subscription.faq.q3.question')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                {t('subscription.faq.q3.answer')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('subscription.faq.q4.question')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                {t('subscription.faq.q4.answer')}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}