import type { ActionFunctionArgs } from 'react-router';
import { lemonSqueezyService } from '~/lib/lemon-squeezy';
import { subscriptionService } from '~/lib/subscription-service';
import { supabase } from '~/lib/supabase';

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    // 요청 본문 읽기
    const body = await request.text();
    const signature = request.headers.get('x-signature');

    if (!signature) {
      console.error('Missing webhook signature');
      return Response.json({ error: 'Missing signature' }, { status: 400 });
    }

    // 웹훅 서명 검증
    const isValid = lemonSqueezyService.verifyWebhookSignature(body, signature);
    if (!isValid) {
      console.error('Invalid webhook signature');
      return Response.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // JSON 파싱
    const event = JSON.parse(body);
    const eventType = event.meta?.event_name;
    const eventData = event.data;

    if (!eventType || !eventData) {
      console.error('Invalid webhook payload');
      return Response.json({ error: 'Invalid payload' }, { status: 400 });
    }

    console.log(`Processing Lemon Squeezy webhook: ${eventType}`);

    // 이벤트 타입별 처리
    switch (eventType) {
      case 'subscription_created':
        await handleSubscriptionCreated(eventData);
        break;
      
      case 'subscription_updated':
        await handleSubscriptionUpdated(eventData);
        break;
      
      case 'subscription_cancelled':
        await handleSubscriptionCancelled(eventData);
        break;
      
      case 'subscription_resumed':
        await handleSubscriptionResumed(eventData);
        break;
      
      case 'subscription_expired':
        await handleSubscriptionExpired(eventData);
        break;
      
      case 'subscription_paused':
        await handleSubscriptionPaused(eventData);
        break;
      
      case 'subscription_unpaused':
        await handleSubscriptionUnpaused(eventData);
        break;
      
      case 'order_created':
        await handleOrderCreated(eventData);
        break;
      
      default:
        console.log(`Unhandled webhook event: ${eventType}`);
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handleSubscriptionCreated(data: any) {
  try {
    const attributes = data.attributes;
    const customData = attributes.custom_data || {};
    
    const userId = customData.user_id;
    const planId = customData.plan_id;

    if (!userId || !planId) {
      console.error('Missing user_id or plan_id in subscription webhook');
      return;
    }

    // 구독 정보 저장/업데이트
    await subscriptionService.upsertUserSubscription({
      user_id: userId,
      plan_id: planId,
      lemon_squeezy_subscription_id: data.id,
      lemon_squeezy_customer_id: attributes.customer_id.toString(),
      status: mapLemonSqueezyStatus(attributes.status),
      current_period_start: attributes.created_at,
      current_period_end: attributes.renews_at,
      trial_start: attributes.trial_ends_at ? attributes.created_at : undefined,
      trial_end: attributes.trial_ends_at || undefined,
      cancel_at_period_end: false,
    });

    console.log(`Subscription created for user ${userId}`);
  } catch (error) {
    console.error('Error handling subscription_created:', error);
  }
}

async function handleSubscriptionUpdated(data: any) {
  try {
    const attributes = data.attributes;
    const subscriptionId = data.id;

    // 기존 구독 정보 조회
    const { data: existingSubscription } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('lemon_squeezy_subscription_id', subscriptionId)
      .single();

    if (!existingSubscription) {
      console.error(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // 구독 정보 업데이트
    await subscriptionService.upsertUserSubscription({
      id: existingSubscription.id,
      status: mapLemonSqueezyStatus(attributes.status),
      current_period_start: attributes.created_at,
      current_period_end: attributes.renews_at,
      trial_start: attributes.trial_ends_at ? attributes.created_at : undefined,
      trial_end: attributes.trial_ends_at || undefined,
      cancel_at_period_end: attributes.cancelled || false,
      cancelled_at: attributes.cancelled ? attributes.updated_at : undefined,
    });

    console.log(`Subscription updated: ${subscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription_updated:', error);
  }
}

async function handleSubscriptionCancelled(data: any) {
  try {
    const subscriptionId = data.id;
    const attributes = data.attributes;

    // 기존 구독 정보 조회
    const { data: existingSubscription } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('lemon_squeezy_subscription_id', subscriptionId)
      .single();

    if (!existingSubscription) {
      console.error(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // 구독 취소 처리
    await subscriptionService.upsertUserSubscription({
      id: existingSubscription.id,
      status: 'cancelled',
      cancel_at_period_end: true,
      cancelled_at: attributes.updated_at,
    });

    console.log(`Subscription cancelled: ${subscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription_cancelled:', error);
  }
}

async function handleSubscriptionResumed(data: any) {
  try {
    const subscriptionId = data.id;
    const attributes = data.attributes;

    // 기존 구독 정보 조회
    const { data: existingSubscription } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('lemon_squeezy_subscription_id', subscriptionId)
      .single();

    if (!existingSubscription) {
      console.error(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // 구독 재개 처리
    await subscriptionService.upsertUserSubscription({
      id: existingSubscription.id,
      status: 'active',
      cancel_at_period_end: false,
      cancelled_at: undefined,
    });

    console.log(`Subscription resumed: ${subscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription_resumed:', error);
  }
}

async function handleSubscriptionExpired(data: any) {
  try {
    const subscriptionId = data.id;

    // 기존 구독 정보 조회
    const { data: existingSubscription } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('lemon_squeezy_subscription_id', subscriptionId)
      .single();

    if (!existingSubscription) {
      console.error(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // 구독 만료 처리
    await subscriptionService.upsertUserSubscription({
      id: existingSubscription.id,
      status: 'inactive',
    });

    console.log(`Subscription expired: ${subscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription_expired:', error);
  }
}

async function handleSubscriptionPaused(data: any) {
  try {
    const subscriptionId = data.id;

    // 기존 구독 정보 조회
    const { data: existingSubscription } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('lemon_squeezy_subscription_id', subscriptionId)
      .single();

    if (!existingSubscription) {
      console.error(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // 구독 일시정지 처리
    await subscriptionService.upsertUserSubscription({
      id: existingSubscription.id,
      status: 'inactive', // 일시정지는 inactive로 처리
    });

    console.log(`Subscription paused: ${subscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription_paused:', error);
  }
}

async function handleSubscriptionUnpaused(data: any) {
  try {
    const subscriptionId = data.id;

    // 기존 구독 정보 조회
    const { data: existingSubscription } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('lemon_squeezy_subscription_id', subscriptionId)
      .single();

    if (!existingSubscription) {
      console.error(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // 구독 재개 처리
    await subscriptionService.upsertUserSubscription({
      id: existingSubscription.id,
      status: 'active',
    });

    console.log(`Subscription unpaused: ${subscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription_unpaused:', error);
  }
}

async function handleOrderCreated(data: any) {
  try {
    const attributes = data.attributes;
    const customData = attributes.custom_data || {};
    
    const userId = customData.user_id;

    if (!userId) {
      console.error('Missing user_id in order webhook');
      return;
    }

    // 결제 기록 저장
    await subscriptionService.recordPayment({
      user_id: userId,
      lemon_squeezy_order_id: data.id,
      amount: attributes.total,
      currency: attributes.currency,
      status: mapOrderStatus(attributes.status),
      payment_method: attributes.payment_method || 'card',
    });

    console.log(`Order created for user ${userId}: ${data.id}`);
  } catch (error) {
    console.error('Error handling order_created:', error);
  }
}

function mapLemonSqueezyStatus(status: string): 'active' | 'inactive' | 'cancelled' | 'past_due' | 'unpaid' {
  switch (status.toLowerCase()) {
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

function mapOrderStatus(status: string): 'pending' | 'paid' | 'failed' | 'refunded' {
  switch (status.toLowerCase()) {
    case 'paid':
      return 'paid';
    case 'pending':
      return 'pending';
    case 'failed':
      return 'failed';
    case 'refunded':
      return 'refunded';
    default:
      return 'pending';
  }
}