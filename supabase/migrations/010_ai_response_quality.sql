-- AI Response Quality and Feedback System
-- This migration adds tables for storing AI response feedback and user quality preferences

-- AI Response Feedback table
CREATE TABLE IF NOT EXISTS ai_response_feedback (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    message_id UUID NOT NULL,
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rating TEXT NOT NULL CHECK (rating IN ('positive', 'negative')),
    feedback_text TEXT,
    context JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User AI Preferences table
CREATE TABLE IF NOT EXISTS user_ai_preferences (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    response_quality_settings JSONB DEFAULT '{
        "length": "detailed",
        "creativity": "balanced",
        "genre": "general",
        "userPreferences": {
            "formalityLevel": "professional",
            "includeExamples": true,
            "includeExplanations": true,
            "preferActionableAdvice": true
        }
    }',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_response_feedback_session_id ON ai_response_feedback(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_response_feedback_user_id ON ai_response_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_response_feedback_rating ON ai_response_feedback(rating);
CREATE INDEX IF NOT EXISTS idx_ai_response_feedback_created_at ON ai_response_feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_user_ai_preferences_user_id ON user_ai_preferences(user_id);

-- RLS Policies
ALTER TABLE ai_response_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_ai_preferences ENABLE ROW LEVEL SECURITY;

-- Users can only access their own feedback
CREATE POLICY "Users can view their own feedback" ON ai_response_feedback
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own feedback" ON ai_response_feedback
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own feedback" ON ai_response_feedback
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own feedback" ON ai_response_feedback
    FOR DELETE USING (auth.uid() = user_id);

-- Users can only access their own preferences
CREATE POLICY "Users can view their own preferences" ON user_ai_preferences
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences" ON user_ai_preferences
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" ON user_ai_preferences
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own preferences" ON user_ai_preferences
    FOR DELETE USING (auth.uid() = user_id);

-- Function to automatically set user_id for feedback
CREATE OR REPLACE FUNCTION set_feedback_user_id()
RETURNS TRIGGER AS $$
BEGIN
    NEW.user_id = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically set user_id
CREATE TRIGGER set_feedback_user_id_trigger
    BEFORE INSERT ON ai_response_feedback
    FOR EACH ROW
    EXECUTE FUNCTION set_feedback_user_id();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_ai_response_feedback_updated_at
    BEFORE UPDATE ON ai_response_feedback
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_ai_preferences_updated_at
    BEFORE UPDATE ON user_ai_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE ai_response_feedback IS 'Stores user feedback on AI responses for quality improvement';
COMMENT ON TABLE user_ai_preferences IS 'Stores user preferences for AI response quality settings';
COMMENT ON COLUMN ai_response_feedback.rating IS 'User rating: positive or negative';
COMMENT ON COLUMN ai_response_feedback.context IS 'Context information including mode, settings, and metrics';
COMMENT ON COLUMN user_ai_preferences.response_quality_settings IS 'JSON object containing user quality preferences';