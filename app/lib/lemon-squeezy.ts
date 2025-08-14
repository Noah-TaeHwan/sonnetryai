import { lemonSqueezySetup, createCheckout, getSubscription, cancelSubscription, updateSubscription } from '@lemonsqueezy/lemonsqueezy.js';

// Lemon Squeezy 설정
lemonSqueezySetup({
  apiKey: process.env.LEMON_SQUEEZY_API_KEY!,
  onError: (error) => {
    console.error('Lemon Squeezy API Error:', error);
  },
});

export interface CheckoutOptions {
  productId: string;
  variantId: string;
  customerId?: string;
  customerEmail?: string;
  customerName?: string;
  redirectUrl?: string;
  discountCode?: string;
  customData?: Record<string, any>;
}

export interface SubscriptionData {
  id: string;
  status: string;
  customerId: string;
  productId: string;
  variantId: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  trialStart?: string;
  trialEnd?: string;
  cancelledAt?: string;
  pausedAt?: string;
  resumesAt?: string;
}

export class LemonSqueezyService {
  private static instance: LemonSqueezyService;
  
  private constructor() {}
  
  public static getInstance(): LemonSqueezyService {
    if (!LemonSqueezyService.instance) {
      LemonSqueezyService.instance = new LemonSqueezyService();
    }
    return LemonSqueezyService.instance;
  }

  /**
   * 결제 체크아웃 세션 생성
   */
  async createCheckoutSession(options: CheckoutOptions): Promise<{ checkoutUrl: string; checkoutId: string }> {
    try {
      const checkout = await createCheckout(options.variantId, {
        checkoutOptions: {
          embed: false,
          media: true,
          logo: true,
        },
        checkoutData: {
          email: options.customerEmail,
          name: options.customerName,
          custom: options.customData,
        },
        productOptions: {
          enabledVariants: [options.variantId],
          redirectUrl: options.redirectUrl || `${process.env.VITE_APP_URL || 'http://localhost:5173'}/subscription/success`,
          receiptButtonText: 'Go to Dashboard',
          receiptThankYouNote: 'Thank you for subscribing to SonnetryAI Pro!',
        },
        ...(options.discountCode && {
          discountCode: options.discountCode,
        }),
      });

      if (checkout.error) {
        throw new Error(`Checkout creation failed: ${checkout.error.message}`);
      }

      return {
        checkoutUrl: checkout.data?.attributes.url || '',
        checkoutId: checkout.data?.id || '',
      };
    } catch (error) {
      console.error('Error creating checkout session:', error);
      throw new Error('Failed to create checkout session');
    }
  }

  /**
   * 구독 정보 조회
   */
  async getSubscriptionData(subscriptionId: string): Promise<SubscriptionData | null> {
    try {
      const subscription = await getSubscription(subscriptionId);

      if (subscription.error) {
        throw new Error(`Subscription fetch failed: ${subscription.error.message}`);
      }

      const data = subscription.data;
      if (!data) return null;

      return {
        id: data.id,
        status: data.attributes.status,
        customerId: data.attributes.customer_id.toString(),
        productId: data.attributes.product_id.toString(),
        variantId: data.attributes.variant_id.toString(),
        currentPeriodStart: data.attributes.renews_at,
        currentPeriodEnd: data.attributes.ends_at || '',
        trialStart: data.attributes.trial_ends_at ? data.attributes.created_at : undefined,
        trialEnd: data.attributes.trial_ends_at || undefined,
        cancelledAt: data.attributes.cancelled ? data.attributes.updated_at : undefined,
        pausedAt: data.attributes.status === 'paused' ? data.attributes.updated_at : undefined,
        resumesAt: data.attributes.resumes_at || undefined,
      };
    } catch (error) {
      console.error('Error fetching subscription:', error);
      return null;
    }
  }

  /**
   * 구독 취소
   */
  async cancelSubscriptionById(subscriptionId: string): Promise<boolean> {
    try {
      const result = await cancelSubscription(subscriptionId);

      if (result.error) {
        throw new Error(`Subscription cancellation failed: ${result.error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      return false;
    }
  }

  /**
   * 구독 업데이트 (플랜 변경 등)
   */
  async updateSubscriptionById(subscriptionId: string, updates: {
    variantId?: string;
    billingAnchor?: number;
    proration?: boolean;
  }): Promise<boolean> {
    try {
      const result = await updateSubscription(subscriptionId, {
        ...(updates.variantId && { variantId: updates.variantId }),
        ...(updates.billingAnchor && { billingAnchor: updates.billingAnchor }),
        ...(updates.proration !== undefined && { proration: updates.proration }),
      });

      if (result.error) {
        throw new Error(`Subscription update failed: ${result.error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error updating subscription:', error);
      return false;
    }
  }

  /**
   * 웹훅 서명 검증
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    const crypto = require('crypto');
    const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;
    
    if (!secret) {
      console.error('LEMON_SQUEEZY_WEBHOOK_SECRET is not set');
      return false;
    }

    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(payload);
    const expectedSignature = hmac.digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  /**
   * 웹훅 이벤트 처리
   */
  async handleWebhookEvent(eventType: string, eventData: any): Promise<void> {
    console.log(`Processing webhook event: ${eventType}`, eventData);

    switch (eventType) {
      case 'subscription_created':
        await this.handleSubscriptionCreated(eventData);
        break;
      case 'subscription_updated':
        await this.handleSubscriptionUpdated(eventData);
        break;
      case 'subscription_cancelled':
        await this.handleSubscriptionCancelled(eventData);
        break;
      case 'subscription_resumed':
        await this.handleSubscriptionResumed(eventData);
        break;
      case 'subscription_expired':
        await this.handleSubscriptionExpired(eventData);
        break;
      case 'subscription_paused':
        await this.handleSubscriptionPaused(eventData);
        break;
      case 'subscription_unpaused':
        await this.handleSubscriptionUnpaused(eventData);
        break;
      case 'order_created':
        await this.handleOrderCreated(eventData);
        break;
      default:
        console.log(`Unhandled webhook event type: ${eventType}`);
    }
  }

  private async handleSubscriptionCreated(data: any): Promise<void> {
    // Supabase에 구독 정보 저장 로직은 별도 서비스에서 처리
    console.log('Subscription created:', data);
  }

  private async handleSubscriptionUpdated(data: any): Promise<void> {
    console.log('Subscription updated:', data);
  }

  private async handleSubscriptionCancelled(data: any): Promise<void> {
    console.log('Subscription cancelled:', data);
  }

  private async handleSubscriptionResumed(data: any): Promise<void> {
    console.log('Subscription resumed:', data);
  }

  private async handleSubscriptionExpired(data: any): Promise<void> {
    console.log('Subscription expired:', data);
  }

  private async handleSubscriptionPaused(data: any): Promise<void> {
    console.log('Subscription paused:', data);
  }

  private async handleSubscriptionUnpaused(data: any): Promise<void> {
    console.log('Subscription unpaused:', data);
  }

  private async handleOrderCreated(data: any): Promise<void> {
    console.log('Order created:', data);
  }
}

export const lemonSqueezyService = LemonSqueezyService.getInstance();