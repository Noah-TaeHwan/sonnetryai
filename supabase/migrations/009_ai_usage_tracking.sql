-- Enhanced AI Usage Tracking System
-- This migration adds tables for detailed AI usage tracking with actual token counts

-- Update existing ai_usage table to include input/output token breakdown
ALTER TABLE ai_usage 
ADD COLUMN IF NOT EXISTS input_tokens INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS output_tokens INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS cost_usd DECIMAL(10, 6) DEFAULT 0;

-- Update existing records to have proper token breakdown (estimate from total)
UPDATE ai_usage 
SET 
  input_tokens = COALESCE(tokens_used * 0.3, 0)::INTEGER,
  output_tokens = COALESCE(tokens_used * 0.7, 0)::INTEGER,
  cost_usd = COALESCE(cost_cents / 100.0, 0)
WHERE input_tokens = 0 AND output_tokens = 0;

-- Create usage alerts table
CREATE TABLE IF NOT EXISTS usage_alerts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('approaching_limit', 'limit_exceeded', 'cost_spike', 'unusual_usage')),
  level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'critical')),
  message TEXT NOT NULL,
  current_value DECIMAL(10, 6) NOT NULL,
  limit_value DECIMAL(10, 6) NOT NULL,
  percentage DECIMAL(5, 2) NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  acknowledged_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_usage_alerts_user_id ON usage_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_alerts_created_at ON usage_alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_usage_alerts_type_level ON usage_alerts(alert_type, level);

-- Create index on ai_usage for better query performance
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_service_date ON ai_usage(user_id, service_type, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_cost ON ai_usage(cost_usd);

-- Enable RLS on usage_alerts
ALTER TABLE usage_alerts ENABLE ROW LEVEL SECURITY;

-- RLS policies for usage_alerts
CREATE POLICY "Users can view their own usage alerts" ON usage_alerts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can acknowledge their own usage alerts" ON usage_alerts
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to get daily usage summary
CREATE OR REPLACE FUNCTION get_daily_usage_summary(target_user_id UUID, target_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  total_requests BIGINT,
  total_tokens BIGINT,
  total_cost_usd DECIMAL(10, 6),
  input_tokens BIGINT,
  output_tokens BIGINT,
  service_breakdown JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT as total_requests,
    COALESCE(SUM(au.tokens_used), 0)::BIGINT as total_tokens,
    COALESCE(SUM(au.cost_usd), 0)::DECIMAL(10, 6) as total_cost_usd,
    COALESCE(SUM(au.input_tokens), 0)::BIGINT as input_tokens,
    COALESCE(SUM(au.output_tokens), 0)::BIGINT as output_tokens,
    COALESCE(
      jsonb_object_agg(
        au.service_type,
        jsonb_build_object(
          'requests', COUNT(*),
          'tokens', SUM(au.tokens_used),
          'cost', SUM(au.cost_usd)
        )
      ),
      '{}'::jsonb
    ) as service_breakdown
  FROM ai_usage au
  WHERE au.user_id = target_user_id
    AND DATE(au.created_at) = target_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get monthly usage summary
CREATE OR REPLACE FUNCTION get_monthly_usage_summary(target_user_id UUID, target_year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, target_month INTEGER DEFAULT EXTRACT(MONTH FROM CURRENT_DATE)::INTEGER)
RETURNS TABLE (
  total_requests BIGINT,
  total_tokens BIGINT,
  total_cost_usd DECIMAL(10, 6),
  input_tokens BIGINT,
  output_tokens BIGINT,
  service_breakdown JSONB,
  daily_breakdown JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT as total_requests,
    COALESCE(SUM(au.tokens_used), 0)::BIGINT as total_tokens,
    COALESCE(SUM(au.cost_usd), 0)::DECIMAL(10, 6) as total_cost_usd,
    COALESCE(SUM(au.input_tokens), 0)::BIGINT as input_tokens,
    COALESCE(SUM(au.output_tokens), 0)::BIGINT as output_tokens,
    COALESCE(
      jsonb_object_agg(
        au.service_type,
        jsonb_build_object(
          'requests', COUNT(*),
          'tokens', SUM(au.tokens_used),
          'cost', SUM(au.cost_usd)
        )
      ),
      '{}'::jsonb
    ) as service_breakdown,
    COALESCE(
      (
        SELECT jsonb_object_agg(
          DATE(created_at)::TEXT,
          jsonb_build_object(
            'requests', COUNT(*),
            'tokens', SUM(tokens_used),
            'cost', SUM(cost_usd)
          )
        )
        FROM ai_usage
        WHERE user_id = target_user_id
          AND EXTRACT(YEAR FROM created_at) = target_year
          AND EXTRACT(MONTH FROM created_at) = target_month
        GROUP BY DATE(created_at)
      ),
      '{}'::jsonb
    ) as daily_breakdown
  FROM ai_usage au
  WHERE au.user_id = target_user_id
    AND EXTRACT(YEAR FROM au.created_at) = target_year
    AND EXTRACT(MONTH FROM au.created_at) = target_month;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_daily_usage_summary(UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION get_monthly_usage_summary(UUID, INTEGER, INTEGER) TO authenticated;