import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { subscriptionService } from '~/lib/subscription-service';
import { useAuth } from '~/lib/auth-context';

export default function SubscriptionSuccessPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    verifySubscription();
  }, [user, navigate]);

  const verifySubscription = async () => {
    try {
      setLoading(true);
      setError(null);

      // URL 파라미터에서 결제 정보 확인
      const checkoutId = searchParams.get('checkout_id');
      const subscriptionId = searchParams.get('subscription_id');

      if (!checkoutId && !subscriptionId) {
        setError(t('subscription.success.noPaymentInfo'));
        return;
      }

      // 구독 상태 동기화
      await subscriptionService.syncSubscriptionStatus(user!.id);
      
      // 최신 구독 정보 확인
      const subscription = await subscriptionService.getUserSubscription(user!.id);
      
      if (subscription && subscription.status === 'active') {
        setSuccess(true);
      } else {
        setError(t('subscription.success.verificationFailed'));
      }
    } catch (err) {
      console.error('Error verifying subscription:', err);
      setError(t('subscription.success.verificationError'));
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    navigate('/dashboard');
  };

  const handleViewSubscription = () => {
    navigate('/subscription');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-12 w-12 animate-spin text-indigo-600 mb-4" />
              <h2 className="text-xl font-semibold mb-2">
                {t('subscription.success.verifying')}
              </h2>
              <p className="text-gray-600 text-center">
                {t('subscription.success.verifyingDescription')}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <CardTitle className="text-xl text-red-600">
                {t('subscription.success.errorTitle')}
              </CardTitle>
              <CardDescription>
                {error}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {t('subscription.success.errorHelp')}
                </AlertDescription>
              </Alert>
              
              <div className="flex space-x-2">
                <Button onClick={() => window.location.reload()} className="flex-1">
                  {t('subscription.success.retry')}
                </Button>
                <Button variant="outline" onClick={handleViewSubscription} className="flex-1">
                  {t('subscription.success.viewSubscription')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <CardTitle className="text-2xl text-green-600">
                {t('subscription.success.title')}
              </CardTitle>
              <CardDescription>
                {t('subscription.success.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 구독 혜택 안내 */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-semibold text-green-800 mb-2">
                  {t('subscription.success.benefits.title')}
                </h3>
                <ul className="text-sm text-green-700 space-y-1">
                  <li>• {t('subscription.success.benefits.unlimitedGhostText')}</li>
                  <li>• {t('subscription.success.benefits.unlimitedAIChat')}</li>
                  <li>• {t('subscription.success.benefits.unlimitedSmartImport')}</li>
                  <li>• {t('subscription.success.benefits.advancedAnalytics')}</li>
                  <li>• {t('subscription.success.benefits.prioritySupport')}</li>
                </ul>
              </div>

              {/* 다음 단계 안내 */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-800">
                  {t('subscription.success.nextSteps.title')}
                </h3>
                <div className="text-sm text-gray-600 space-y-2">
                  <p>1. {t('subscription.success.nextSteps.step1')}</p>
                  <p>2. {t('subscription.success.nextSteps.step2')}</p>
                  <p>3. {t('subscription.success.nextSteps.step3')}</p>
                </div>
              </div>

              {/* 액션 버튼들 */}
              <div className="flex space-x-2">
                <Button onClick={handleContinue} className="flex-1">
                  {t('subscription.success.startWriting')}
                </Button>
                <Button variant="outline" onClick={handleViewSubscription} className="flex-1">
                  {t('subscription.success.viewSubscription')}
                </Button>
              </div>

              {/* 지원 정보 */}
              <div className="text-center text-sm text-gray-500">
                <p>
                  {t('subscription.success.support')}{' '}
                  <a href="mailto:support@sonnetryai.com" className="text-indigo-600 hover:underline">
                    support@sonnetryai.com
                  </a>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return null;
}