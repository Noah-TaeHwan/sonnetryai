-- 구독 알림 시스템 테이블 생성

-- 구독 알림 테이블
CREATE TABLE subscription_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('subscription_expiring', 'subscription_expired', 'payment_failed', 'subscription_cancelled')),
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 사용자 알림 설정 테이블
CREATE TABLE user_notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    email_notifications BOOLEAN DEFAULT true,
    subscription_reminders BOOLEAN DEFAULT true,
    payment_failures BOOLEAN DEFAULT true,
    feature_updates BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX idx_subscription_notifications_user_id ON subscription_notifications(user_id);
CREATE INDEX idx_subscription_notifications_type ON subscription_notifications(type);
CREATE INDEX idx_subscription_notifications_is_read ON subscription_notifications(is_read);
CREATE INDEX idx_subscription_notifications_created_at ON subscription_notifications(created_at);
CREATE INDEX idx_user_notification_preferences_user_id ON user_notification_preferences(user_id);

-- RLS 정책 설정
ALTER TABLE subscription_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_preferences ENABLE ROW LEVEL SECURITY;

-- 사용자는 자신의 알림만 접근 가능
CREATE POLICY "Users can read own notifications" ON subscription_notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON subscription_notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- 사용자는 자신의 알림 설정만 접근 가능
CREATE POLICY "Users can read own notification preferences" ON user_notification_preferences
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own notification preferences" ON user_notification_preferences
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own notification preferences" ON user_notification_preferences
    FOR UPDATE USING (auth.uid() = user_id);

-- 업데이트 트리거 생성
CREATE TRIGGER update_subscription_notifications_updated_at 
    BEFORE UPDATE ON subscription_notifications 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_notification_preferences_updated_at 
    BEFORE UPDATE ON user_notification_preferences 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 만료된 알림 자동 삭제를 위한 함수
CREATE OR REPLACE FUNCTION cleanup_expired_notifications()
RETURNS void AS $$
BEGIN
    DELETE FROM subscription_notifications 
    WHERE expires_at IS NOT NULL 
    AND expires_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- 구독 만료 예정자 확인 함수
CREATE OR REPLACE FUNCTION check_expiring_subscriptions()
RETURNS void AS $$
DECLARE
    subscription_record RECORD;
    days_until_expiry INTEGER;
BEGIN
    -- 3일 이내 만료 예정인 활성 구독들 확인
    FOR subscription_record IN 
        SELECT user_id, current_period_end
        FROM user_subscriptions 
        WHERE status = 'active' 
        AND current_period_end IS NOT NULL
        AND current_period_end::date BETWEEN CURRENT_DATE + INTERVAL '1 day' AND CURRENT_DATE + INTERVAL '3 days'
    LOOP
        days_until_expiry := (subscription_record.current_period_end::date - CURRENT_DATE);
        
        -- 중복 알림 방지를 위해 기존 알림 확인
        IF NOT EXISTS (
            SELECT 1 FROM subscription_notifications 
            WHERE user_id = subscription_record.user_id 
            AND type = 'subscription_expiring'
            AND created_at::date = CURRENT_DATE
        ) THEN
            INSERT INTO subscription_notifications (user_id, type, title, message, expires_at)
            VALUES (
                subscription_record.user_id,
                'subscription_expiring',
                CASE 
                    WHEN days_until_expiry = 1 THEN 'Subscription expires tomorrow'
                    ELSE 'Subscription expires in ' || days_until_expiry || ' days'
                END,
                CASE 
                    WHEN days_until_expiry = 1 THEN 'Your SonnetryAI Pro subscription expires tomorrow. Renew now to continue enjoying unlimited AI features.'
                    ELSE 'Your SonnetryAI Pro subscription expires in ' || days_until_expiry || ' days. Don''t lose access to your Pro features.'
                END,
                subscription_record.current_period_end
            );
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 구독 만료 처리 함수
CREATE OR REPLACE FUNCTION handle_expired_subscriptions()
RETURNS void AS $$
DECLARE
    subscription_record RECORD;
BEGIN
    -- 만료된 구독들 확인 및 상태 업데이트
    FOR subscription_record IN 
        SELECT id, user_id
        FROM user_subscriptions 
        WHERE status = 'active' 
        AND current_period_end IS NOT NULL
        AND current_period_end::date < CURRENT_DATE
    LOOP
        -- 구독 상태를 inactive로 변경
        UPDATE user_subscriptions 
        SET status = 'inactive'
        WHERE id = subscription_record.id;
        
        -- 만료 알림 생성 (중복 방지)
        IF NOT EXISTS (
            SELECT 1 FROM subscription_notifications 
            WHERE user_id = subscription_record.user_id 
            AND type = 'subscription_expired'
            AND created_at::date = CURRENT_DATE
        ) THEN
            INSERT INTO subscription_notifications (user_id, type, title, message)
            VALUES (
                subscription_record.user_id,
                'subscription_expired',
                'Subscription expired',
                'Your SonnetryAI Pro subscription has expired. You now have access to free plan features only. Resubscribe to restore Pro features.'
            );
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;