-- 구독 시스템 테이블 생성

-- 구독 플랜 테이블
CREATE TABLE subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price_monthly INTEGER NOT NULL, -- 센트 단위
    price_yearly INTEGER, -- 센트 단위 (선택사항)
    features JSONB NOT NULL DEFAULT '[]',
    lemon_squeezy_product_id VARCHAR(50) NOT NULL,
    lemon_squeezy_variant_id VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 사용자 구독 테이블
CREATE TABLE user_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id),
    lemon_squeezy_subscription_id VARCHAR(50) UNIQUE,
    lemon_squeezy_customer_id VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'inactive', -- active, inactive, cancelled, past_due, unpaid
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    cancel_at_period_end BOOLEAN DEFAULT false,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    trial_start TIMESTAMP WITH TIME ZONE,
    trial_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id) -- 사용자당 하나의 활성 구독만 허용
);

-- 결제 기록 테이블
CREATE TABLE payment_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES user_subscriptions(id),
    lemon_squeezy_order_id VARCHAR(50),
    amount INTEGER NOT NULL, -- 센트 단위
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(20) NOT NULL, -- pending, paid, failed, refunded
    payment_method VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- AI 사용량 추적 테이블
CREATE TABLE ai_usage_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    ghost_text_requests INTEGER DEFAULT 0,
    ghost_text_tokens INTEGER DEFAULT 0,
    chat_requests INTEGER DEFAULT 0,
    chat_tokens INTEGER DEFAULT 0,
    smart_import_requests INTEGER DEFAULT 0,
    smart_import_tokens INTEGER DEFAULT 0,
    total_cost_cents INTEGER DEFAULT 0, -- 센트 단위
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, date) -- 사용자별 일일 사용량 추적
);

-- 인덱스 생성
CREATE INDEX idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX idx_user_subscriptions_status ON user_subscriptions(status);
CREATE INDEX idx_payment_records_user_id ON payment_records(user_id);
CREATE INDEX idx_ai_usage_tracking_user_date ON ai_usage_tracking(user_id, date);

-- RLS 정책 설정
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_tracking ENABLE ROW LEVEL SECURITY;

-- 구독 플랜은 모든 사용자가 읽기 가능
CREATE POLICY "Anyone can read subscription plans" ON subscription_plans
    FOR SELECT USING (is_active = true);

-- 사용자는 자신의 구독 정보만 접근 가능
CREATE POLICY "Users can read own subscriptions" ON user_subscriptions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own subscriptions" ON user_subscriptions
    FOR UPDATE USING (auth.uid() = user_id);

-- 사용자는 자신의 결제 기록만 접근 가능
CREATE POLICY "Users can read own payment records" ON payment_records
    FOR SELECT USING (auth.uid() = user_id);

-- 사용자는 자신의 사용량 정보만 접근 가능
CREATE POLICY "Users can read own usage tracking" ON ai_usage_tracking
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own usage tracking" ON ai_usage_tracking
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own usage tracking" ON ai_usage_tracking
    FOR UPDATE USING (auth.uid() = user_id);

-- 기본 Pro 플랜 데이터 삽입
INSERT INTO subscription_plans (name, description, price_monthly, features, lemon_squeezy_product_id, lemon_squeezy_variant_id) 
VALUES (
    'Pro Plan',
    'Full access to all SonnetryAI features including unlimited AI assistance, Smart Import, and advanced writing tools.',
    1000, -- $10.00
    '["Unlimited Ghost Text suggestions", "Unlimited AI Chat", "Smart Import (unlimited)", "Advanced writing analytics", "Export to multiple formats", "Priority support"]',
    'your_product_id', -- 실제 Lemon Squeezy 제품 ID로 교체 필요
    'your_variant_id'  -- 실제 Lemon Squeezy 변형 ID로 교체 필요
);

-- 업데이트 트리거 함수
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 업데이트 트리거 생성
CREATE TRIGGER update_subscription_plans_updated_at BEFORE UPDATE ON subscription_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_subscriptions_updated_at BEFORE UPDATE ON user_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_records_updated_at BEFORE UPDATE ON payment_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_usage_tracking_updated_at BEFORE UPDATE ON ai_usage_tracking FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();