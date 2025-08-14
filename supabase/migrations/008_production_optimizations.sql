-- Production Database Optimizations
-- This migration adds performance indexes, monitoring views, and production-ready configurations

-- =============================================
-- PERFORMANCE INDEXES
-- =============================================

-- Projects table indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_user_created ON projects(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_genre ON projects(genre);

-- Documents table indexes
CREATE INDEX IF NOT EXISTS idx_documents_project_id ON documents(project_id);
CREATE INDEX IF NOT EXISTS idx_documents_project_order ON documents(project_id, order_index);
CREATE INDEX IF NOT EXISTS idx_documents_updated_at ON documents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_word_count ON documents(word_count);

-- Characters table indexes
CREATE INDEX IF NOT EXISTS idx_characters_project_id ON characters(project_id);
CREATE INDEX IF NOT EXISTS idx_characters_name ON characters(name);
CREATE INDEX IF NOT EXISTS idx_characters_role ON characters(role);

-- Locations table indexes
CREATE INDEX IF NOT EXISTS idx_locations_project_id ON locations(project_id);
CREATE INDEX IF NOT EXISTS idx_locations_name ON locations(name);

-- Chat sessions indexes
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_project_id ON chat_sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_created_at ON chat_sessions(created_at DESC);

-- Chat messages indexes
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at DESC);

-- Authorship segments indexes
CREATE INDEX IF NOT EXISTS idx_authorship_document_id ON authorship_segments(document_id);
CREATE INDEX IF NOT EXISTS idx_authorship_document_position ON authorship_segments(document_id, start_position);
CREATE INDEX IF NOT EXISTS idx_authorship_author_type ON authorship_segments(author_type);

-- Focus sessions indexes
CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_id ON focus_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_project_id ON focus_sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_started_at ON focus_sessions(started_at DESC);

-- Typing sessions indexes
CREATE INDEX IF NOT EXISTS idx_typing_sessions_user_id ON typing_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_typing_sessions_document_id ON typing_sessions(document_id);
CREATE INDEX IF NOT EXISTS idx_typing_sessions_started_at ON typing_sessions(started_at DESC);

-- Profiles indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at DESC);

-- =============================================
-- MONITORING VIEWS
-- =============================================

-- Project statistics view
CREATE OR REPLACE VIEW project_stats AS
SELECT 
    p.id,
    p.title,
    p.user_id,
    p.genre,
    p.target_word_count,
    COUNT(d.id) as document_count,
    COALESCE(SUM(d.word_count), 0) as total_words,
    COALESCE(AVG(d.word_count), 0) as avg_document_length,
    MAX(d.updated_at) as last_document_update,
    p.created_at,
    p.updated_at,
    CASE 
        WHEN p.target_word_count > 0 THEN 
            ROUND((COALESCE(SUM(d.word_count), 0)::float / p.target_word_count * 100), 2)
        ELSE 0 
    END as progress_percentage
FROM projects p
LEFT JOIN documents d ON p.id = d.project_id
GROUP BY p.id, p.title, p.user_id, p.genre, p.target_word_count, p.created_at, p.updated_at;

-- User activity view
CREATE OR REPLACE VIEW user_activity AS
SELECT 
    u.id as user_id,
    u.email,
    pr.display_name,
    COUNT(DISTINCT p.id) as project_count,
    COALESCE(SUM(d.word_count), 0) as total_words,
    COUNT(DISTINCT cs.id) as chat_session_count,
    COUNT(DISTINCT fs.id) as focus_session_count,
    MAX(p.updated_at) as last_project_activity,
    MAX(cs.created_at) as last_chat_activity,
    MAX(fs.started_at) as last_focus_activity,
    pr.created_at as user_created_at
FROM auth.users u
LEFT JOIN profiles pr ON u.id = pr.id
LEFT JOIN projects p ON u.id = p.user_id
LEFT JOIN documents d ON p.id = d.project_id
LEFT JOIN chat_sessions cs ON u.id = cs.user_id
LEFT JOIN focus_sessions fs ON u.id = fs.user_id
GROUP BY u.id, u.email, pr.display_name, pr.created_at;

-- System health metrics view
CREATE OR REPLACE VIEW system_health AS
SELECT 
    'total_users' as metric,
    COUNT(*)::text as value,
    'count' as unit,
    NOW() as measured_at
FROM auth.users
UNION ALL
SELECT 
    'active_users_7d' as metric,
    COUNT(DISTINCT user_id)::text as value,
    'count' as unit,
    NOW() as measured_at
FROM projects 
WHERE updated_at > NOW() - INTERVAL '7 days'
UNION ALL
SELECT 
    'total_projects' as metric,
    COUNT(*)::text as value,
    'count' as unit,
    NOW() as measured_at
FROM projects
UNION ALL
SELECT 
    'total_documents' as metric,
    COUNT(*)::text as value,
    'count' as unit,
    NOW() as measured_at
FROM documents
UNION ALL
SELECT 
    'total_words' as metric,
    COALESCE(SUM(word_count), 0)::text as value,
    'words' as unit,
    NOW() as measured_at
FROM documents
UNION ALL
SELECT 
    'avg_project_size' as metric,
    ROUND(AVG(total_words))::text as value,
    'words' as unit,
    NOW() as measured_at
FROM project_stats
UNION ALL
SELECT 
    'chat_sessions_7d' as metric,
    COUNT(*)::text as value,
    'count' as unit,
    NOW() as measured_at
FROM chat_sessions 
WHERE created_at > NOW() - INTERVAL '7 days'
UNION ALL
SELECT 
    'focus_sessions_7d' as metric,
    COUNT(*)::text as value,
    'count' as unit,
    NOW() as measured_at
FROM focus_sessions 
WHERE started_at > NOW() - INTERVAL '7 days';

-- Daily usage statistics view
CREATE OR REPLACE VIEW daily_usage_stats AS
SELECT 
    DATE(created_at) as date,
    'new_users' as metric,
    COUNT(*)::text as value
FROM profiles
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
UNION ALL
SELECT 
    DATE(created_at) as date,
    'new_projects' as metric,
    COUNT(*)::text as value
FROM projects
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
UNION ALL
SELECT 
    DATE(updated_at) as date,
    'active_projects' as metric,
    COUNT(DISTINCT id)::text as value
FROM projects
WHERE updated_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(updated_at)
UNION ALL
SELECT 
    DATE(started_at) as date,
    'focus_sessions' as metric,
    COUNT(*)::text as value
FROM focus_sessions
WHERE started_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(started_at)
ORDER BY date DESC;

-- =============================================
-- PERFORMANCE FUNCTIONS
-- =============================================

-- Function to get user's writing statistics
CREATE OR REPLACE FUNCTION get_user_writing_stats(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_projects', COUNT(DISTINCT p.id),
        'total_words', COALESCE(SUM(d.word_count), 0),
        'total_documents', COUNT(DISTINCT d.id),
        'avg_words_per_document', COALESCE(AVG(d.word_count), 0),
        'most_productive_day', (
            SELECT DATE(updated_at)
            FROM documents d2
            JOIN projects p2 ON d2.project_id = p2.id
            WHERE p2.user_id = user_uuid
            GROUP BY DATE(updated_at)
            ORDER BY SUM(d2.word_count) DESC
            LIMIT 1
        ),
        'writing_streak', (
            SELECT COUNT(DISTINCT DATE(updated_at))
            FROM documents d3
            JOIN projects p3 ON d3.project_id = p3.id
            WHERE p3.user_id = user_uuid
            AND updated_at > NOW() - INTERVAL '30 days'
        ),
        'favorite_genre', (
            SELECT genre
            FROM projects p4
            WHERE p4.user_id = user_uuid
            GROUP BY genre
            ORDER BY COUNT(*) DESC
            LIMIT 1
        )
    ) INTO result
    FROM projects p
    LEFT JOIN documents d ON p.id = d.project_id
    WHERE p.user_id = user_uuid;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get project analytics
CREATE OR REPLACE FUNCTION get_project_analytics(project_uuid UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'document_count', COUNT(d.id),
        'total_words', COALESCE(SUM(d.word_count), 0),
        'character_count', (SELECT COUNT(*) FROM characters WHERE project_id = project_uuid),
        'location_count', (SELECT COUNT(*) FROM locations WHERE project_id = project_uuid),
        'last_updated', MAX(d.updated_at),
        'creation_date', MIN(d.created_at),
        'avg_words_per_document', COALESCE(AVG(d.word_count), 0),
        'longest_document', MAX(d.word_count),
        'authorship_breakdown', (
            SELECT json_build_object(
                'human_percentage', ROUND(
                    COUNT(CASE WHEN author_type = 'human' THEN 1 END)::float / 
                    NULLIF(COUNT(*), 0) * 100, 2
                ),
                'ai_assisted_percentage', ROUND(
                    COUNT(CASE WHEN author_type = 'ai_assisted' THEN 1 END)::float / 
                    NULLIF(COUNT(*), 0) * 100, 2
                ),
                'ai_generated_percentage', ROUND(
                    COUNT(CASE WHEN author_type = 'ai_generated' THEN 1 END)::float / 
                    NULLIF(COUNT(*), 0) * 100, 2
                )
            )
            FROM authorship_segments a
            WHERE a.document_id IN (
                SELECT id FROM documents WHERE project_id = project_uuid
            )
        )
    ) INTO result
    FROM documents d
    WHERE d.project_id = project_uuid;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- CLEANUP FUNCTIONS
-- =============================================

-- Function to clean up old chat sessions
CREATE OR REPLACE FUNCTION cleanup_old_chat_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Delete chat messages older than 90 days
    DELETE FROM chat_messages 
    WHERE created_at < NOW() - INTERVAL '90 days';
    
    -- Delete empty chat sessions
    DELETE FROM chat_sessions 
    WHERE id NOT IN (SELECT DISTINCT session_id FROM chat_messages)
    AND created_at < NOW() - INTERVAL '7 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old typing sessions
CREATE OR REPLACE FUNCTION cleanup_old_typing_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Delete typing sessions older than 30 days
    DELETE FROM typing_sessions 
    WHERE started_at < NOW() - INTERVAL '30 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- AUTOMATED CLEANUP JOBS (requires pg_cron extension)
-- =============================================

-- Note: These would need to be set up manually in production
-- as they require the pg_cron extension

-- Example cron job setup (run manually):
-- SELECT cron.schedule('cleanup-chat-sessions', '0 2 * * *', 'SELECT cleanup_old_chat_sessions();');
-- SELECT cron.schedule('cleanup-typing-sessions', '0 3 * * *', 'SELECT cleanup_old_typing_sessions();');

-- =============================================
-- SECURITY ENHANCEMENTS
-- =============================================

-- Enable RLS on all tables if not already enabled
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE authorship_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE typing_sessions ENABLE ROW LEVEL SECURITY;

-- Grant necessary permissions to authenticated users
GRANT SELECT ON project_stats TO authenticated;
GRANT SELECT ON user_activity TO authenticated;
GRANT SELECT ON system_health TO authenticated;
GRANT SELECT ON daily_usage_stats TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_user_writing_stats(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_project_analytics(UUID) TO authenticated;

-- =============================================
-- PERFORMANCE SETTINGS
-- =============================================

-- Update table statistics for better query planning
ANALYZE profiles;
ANALYZE projects;
ANALYZE documents;
ANALYZE characters;
ANALYZE locations;
ANALYZE chat_sessions;
ANALYZE chat_messages;
ANALYZE authorship_segments;
ANALYZE focus_sessions;
ANALYZE typing_sessions;

-- =============================================
-- COMMENTS FOR DOCUMENTATION
-- =============================================

COMMENT ON VIEW project_stats IS 'Aggregated statistics for all projects including word counts and progress';
COMMENT ON VIEW user_activity IS 'User activity metrics including project counts and last activity dates';
COMMENT ON VIEW system_health IS 'System-wide health metrics for monitoring dashboard';
COMMENT ON VIEW daily_usage_stats IS 'Daily usage statistics for the past 30 days';

COMMENT ON FUNCTION get_user_writing_stats(UUID) IS 'Returns comprehensive writing statistics for a specific user';
COMMENT ON FUNCTION get_project_analytics(UUID) IS 'Returns detailed analytics for a specific project';
COMMENT ON FUNCTION cleanup_old_chat_sessions() IS 'Cleans up old chat sessions and messages to maintain performance';
COMMENT ON FUNCTION cleanup_old_typing_sessions() IS 'Cleans up old typing session data to maintain performance';