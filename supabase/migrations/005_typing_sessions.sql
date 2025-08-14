-- Create typing_sessions table
CREATE TABLE typing_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration INTEGER NOT NULL DEFAULT 0, -- in seconds
  characters_typed INTEGER NOT NULL DEFAULT 0,
  words_typed INTEGER NOT NULL DEFAULT 0,
  backspaces INTEGER NOT NULL DEFAULT 0,
  pauses JSONB DEFAULT '[]'::jsonb, -- array of pause objects
  average_wpm INTEGER NOT NULL DEFAULT 0,
  peak_wpm INTEGER NOT NULL DEFAULT 0,
  consistency INTEGER NOT NULL DEFAULT 0, -- 0-100 score
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_typing_sessions_user_id ON typing_sessions(user_id);
CREATE INDEX idx_typing_sessions_project_id ON typing_sessions(project_id);
CREATE INDEX idx_typing_sessions_document_id ON typing_sessions(document_id);
CREATE INDEX idx_typing_sessions_start_time ON typing_sessions(start_time);
CREATE INDEX idx_typing_sessions_average_wpm ON typing_sessions(average_wpm);

-- Enable RLS
ALTER TABLE typing_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own typing sessions"
  ON typing_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own typing sessions"
  ON typing_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own typing sessions"
  ON typing_sessions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own typing sessions"
  ON typing_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Create updated_at trigger
CREATE TRIGGER update_typing_sessions_updated_at
  BEFORE UPDATE ON typing_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();