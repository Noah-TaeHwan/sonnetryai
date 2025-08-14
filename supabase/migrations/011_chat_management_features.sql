-- Chat Management Features Migration
-- Adds support for search, tags, bookmarks, and archiving

-- Add new columns to chat_sessions table
ALTER TABLE chat_sessions 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS is_bookmarked BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS category VARCHAR(50),
ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Add new columns to chat_messages table for better search
ALTER TABLE chat_messages
ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create indexes for better search performance
CREATE INDEX IF NOT EXISTS idx_chat_sessions_search_vector ON chat_sessions USING gin(search_vector);
CREATE INDEX IF NOT EXISTS idx_chat_messages_search_vector ON chat_messages USING gin(search_vector);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_tags ON chat_sessions USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_bookmarked ON chat_sessions (is_bookmarked) WHERE is_bookmarked = TRUE;
CREATE INDEX IF NOT EXISTS idx_chat_sessions_archived ON chat_sessions (is_archived, archived_at);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_category ON chat_sessions (category);

-- Function to update search vectors for chat sessions
CREATE OR REPLACE FUNCTION update_chat_session_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('korean', 
    COALESCE(NEW.title, '') || ' ' || 
    COALESCE(NEW.mode, '') || ' ' ||
    COALESCE(NEW.category, '') || ' ' ||
    COALESCE(array_to_string(NEW.tags, ' '), '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update search vectors for chat messages
CREATE OR REPLACE FUNCTION update_chat_message_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('korean', COALESCE(NEW.content, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to automatically update search vectors
DROP TRIGGER IF EXISTS trigger_update_chat_session_search_vector ON chat_sessions;
CREATE TRIGGER trigger_update_chat_session_search_vector
  BEFORE INSERT OR UPDATE ON chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_chat_session_search_vector();

DROP TRIGGER IF EXISTS trigger_update_chat_message_search_vector ON chat_messages;
CREATE TRIGGER trigger_update_chat_message_search_vector
  BEFORE INSERT OR UPDATE ON chat_messages
  FOR EACH ROW EXECUTE FUNCTION update_chat_message_search_vector();

-- Update existing records with search vectors
UPDATE chat_sessions SET 
  search_vector = to_tsvector('korean', 
    COALESCE(title, '') || ' ' || 
    COALESCE(mode, '') || ' ' ||
    COALESCE(category, '') || ' ' ||
    COALESCE(array_to_string(tags, ' '), '')
  )
WHERE search_vector IS NULL;

UPDATE chat_messages SET 
  search_vector = to_tsvector('korean', COALESCE(content, ''))
WHERE search_vector IS NULL;

-- Create table for chat exports
CREATE TABLE IF NOT EXISTS chat_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  export_type VARCHAR(20) NOT NULL CHECK (export_type IN ('markdown', 'pdf', 'json')),
  file_url TEXT,
  file_size INTEGER,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '7 days'
);

-- Create indexes for chat exports
CREATE INDEX IF NOT EXISTS idx_chat_exports_session_id ON chat_exports (session_id);
CREATE INDEX IF NOT EXISTS idx_chat_exports_user_id ON chat_exports (user_id);
CREATE INDEX IF NOT EXISTS idx_chat_exports_status ON chat_exports (status);
CREATE INDEX IF NOT EXISTS idx_chat_exports_expires_at ON chat_exports (expires_at);

-- RLS policies for chat exports
ALTER TABLE chat_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own chat exports" ON chat_exports
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own chat exports" ON chat_exports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own chat exports" ON chat_exports
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own chat exports" ON chat_exports
  FOR DELETE USING (auth.uid() = user_id);

-- Function to clean up expired exports
CREATE OR REPLACE FUNCTION cleanup_expired_chat_exports()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM chat_exports 
  WHERE expires_at < NOW() AND status = 'completed';
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to clean up expired exports (if pg_cron is available)
-- This would typically be set up separately in production
-- SELECT cron.schedule('cleanup-chat-exports', '0 2 * * *', 'SELECT cleanup_expired_chat_exports();');

-- Add comments for documentation
COMMENT ON COLUMN chat_sessions.tags IS 'Array of tags for categorizing chat sessions';
COMMENT ON COLUMN chat_sessions.is_bookmarked IS 'Whether the session is bookmarked by the user';
COMMENT ON COLUMN chat_sessions.is_archived IS 'Whether the session is archived';
COMMENT ON COLUMN chat_sessions.archived_at IS 'When the session was archived';
COMMENT ON COLUMN chat_sessions.category IS 'Category for organizing sessions (writing_help, brainstorming, research, etc.)';
COMMENT ON COLUMN chat_sessions.search_vector IS 'Full-text search vector for session metadata';
COMMENT ON COLUMN chat_messages.search_vector IS 'Full-text search vector for message content';
COMMENT ON TABLE chat_exports IS 'Tracks chat session export requests and files';