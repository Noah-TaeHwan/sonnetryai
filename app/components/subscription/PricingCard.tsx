import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Check, Loader2 } from 'lucide-react';
import type { SubscriptionPlan } from '~/lib/subscription-service';

interface PricingCardProps {
  plan: SubscriptionPlan;
  isCurrentPlan?: boolean;
  onSubscribe: (planId: string) => Promise<void>;
  isLoading?: boolean;
}

export function PricingCard({ plan, isCurrentPlan, onSubscribe, isLoading }: PricingCardProps) {
  const { t } = useTranslation();
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async () => {
    if (subscribing || isCurrentPlan) return;

    setSubscribing(true);
    try {
      await onSubscribe(plan.id);
    } catch (error) {
      console.error('Subscription error:', error);
    } finally {
      setSubscribing(false);
    }
  };

  const formatPrice = (priceInCents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(priceInCents / 100);
  };

  return (
    <Card className={`relative ${isCurrentPlan ? 'ring-2 ring-indigo-500' : ''}`}>
      {isCurrentPlan && (
        <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-indigo-500">
          {t('subscription.currentPlan')}
        </Badge>
      )}
      
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
        <CardDescription className="text-sm text-gray-600">
          {plan.description}
        </CardDescription>
        <div className="mt-4">
          <span className="text-4xl font-bold">{formatPrice(plan.price_monthly)}</span>
          <span className="text-gray-600 ml-1">/{t('subscription.month')}</span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-3">
          {plan.features.map((feature, index) => (
            <div key={index} className="flex items-start space-x-3">
              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
              <span className="text-sm text-gray-700">{feature}</span>
            </div>
          ))}
        </div>
      </CardContent>

      <CardFooter>
        <Button
          onClick={handleSubscribe}
          disabled={subscribing || isCurrentPlan || isLoading}
          className="w-full"
          size="lg"
        >
          {subscribing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t('subscription.processing')}
            </>
          ) : isCurrentPlan ? (
            t('subscription.currentPlan')
          ) : (
            t('subscription.subscribe')
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}