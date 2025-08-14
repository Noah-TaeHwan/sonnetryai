-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create custom types
CREATE TYPE project_type AS ENUM ('novel', 'short_story', 'serial', 'screenplay', 'poetry');
CREATE TYPE project_genre AS ENUM (
  'fantasy', 'romance', 'mystery', 'thriller', 'sci_fi', 'horror', 
  'historical', 'contemporary', 'young_adult', 'literary', 'adventure',
  'comedy', 'drama', 'action', 'slice_of_life', 'other'
);
CREATE TYPE document_type AS ENUM ('part', 'chapter', 'scene', 'note');
CREATE TYPE character_role AS ENUM ('protagonist', 'antagonist', 'supporting', 'minor');
CREATE TYPE authorship_type AS ENUM ('human', 'ai_assisted', 'ai_generated');

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  subscription_status TEXT DEFAULT 'free' CHECK (subscription_status IN ('free', 'pro')),
  subscription_expires_at TIMESTAMPTZ,
  preferences JSONB DEFAULT '{}',
  writing_stats JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table
CREATE TABLE public.projects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  project_type project_type NOT NULL DEFAULT 'novel',
  genre project_genre NOT NULL DEFAULT 'other',
  target_word_count INTEGER DEFAULT 50000,
  current_word_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'archived')),
  cover_image_url TEXT,
  metadata JSONB DEFAULT '{}',
  worldbuilding JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Documents table (hierarchical structure)
CREATE TABLE public.documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  parent_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  document_type document_type NOT NULL DEFAULT 'chapter',
  order_index INTEGER NOT NULL DEFAULT 0,
  word_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Characters table
CREATE TABLE public.characters (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  aliases TEXT[] DEFAULT '{}',
  role character_role NOT NULL DEFAULT 'supporting',
  description TEXT,
  traits TEXT[] DEFAULT '{}',
  dialogue_style TEXT,
  first_appearance_document_id UUID REFERENCES public.documents(id),
  first_appearance_position INTEGER DEFAULT 0,
  mention_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Character relationships table
CREATE TABLE public.character_relationships (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  character_a_id UUID REFERENCES public.characters(id) ON DELETE CASCADE NOT NULL,
  character_b_id UUID REFERENCES public.characters(id) ON DELETE CASCADE NOT NULL,
  relationship_type TEXT NOT NULL,
  description TEXT,
  strength INTEGER DEFAULT 5 CHECK (strength >= 1 AND strength <= 10),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(character_a_id, character_b_id)
);

-- Locations table
CREATE TABLE public.locations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  location_type TEXT DEFAULT 'place',
  parent_location_id UUID REFERENCES public.locations(id),
  first_appearance_document_id UUID REFERENCES public.documents(id),
  first_appearance_position INTEGER DEFAULT 0,
  mention_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Text segments table (for authorship tracking)
CREATE TABLE public.text_segments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE NOT NULL,
  start_position INTEGER NOT NULL,
  end_position INTEGER NOT NULL,
  content TEXT NOT NULL,
  authorship_type authorship_type NOT NULL DEFAULT 'human',
  ai_model TEXT,
  ai_prompt TEXT,
  confidence_score DECIMAL(3,2),
  user_reviewed BOOLEAN DEFAULT FALSE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Smart Import jobs table
CREATE TABLE public.import_jobs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  progress_percentage INTEGER DEFAULT 0,
  current_stage TEXT DEFAULT 'uploading',
  error_message TEXT,
  analysis_result JSONB,
  project_id UUID REFERENCES public.projects(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI usage tracking table
CREATE TABLE public.ai_usage (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN ('ghost_text', 'chat_assistant', 'smart_import')),
  tokens_used INTEGER NOT NULL DEFAULT 0,
  cost_usd DECIMAL(10,4) NOT NULL DEFAULT 0,
  request_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat sessions table
CREATE TABLE public.chat_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT,
  mode TEXT DEFAULT 'general' CHECK (mode IN ('general', 'writing_help', 'brainstorming', 'research')),
  context JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages table
CREATE TABLE public.chat_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  context JSONB DEFAULT '{}',
  actions JSONB DEFAULT '[]',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance optimization
CREATE INDEX idx_projects_user_id ON public.projects(user_id);
CREATE INDEX idx_projects_updated_at ON public.projects(updated_at DESC);
CREATE INDEX idx_documents_project_id ON public.documents(project_id);
CREATE INDEX idx_documents_parent_id ON public.documents(parent_id);
CREATE INDEX idx_documents_order_index ON public.documents(project_id, order_index);
CREATE INDEX idx_characters_project_id ON public.characters(project_id);
CREATE INDEX idx_characters_name_trgm ON public.characters USING gin(name gin_trgm_ops);
CREATE INDEX idx_locations_project_id ON public.locations(project_id);
CREATE INDEX idx_locations_name_trgm ON public.locations USING gin(name gin_trgm_ops);
CREATE INDEX idx_text_segments_document_id ON public.text_segments(document_id);
CREATE INDEX idx_text_segments_position ON public.text_segments(document_id, start_position);
CREATE INDEX idx_import_jobs_user_id ON public.import_jobs(user_id);
CREATE INDEX idx_import_jobs_status ON public.import_jobs(status);
CREATE INDEX idx_ai_usage_user_id_date ON public.ai_usage(user_id, DATE(created_at));
CREATE INDEX idx_chat_sessions_project_id ON public.chat_sessions(project_id);
CREATE INDEX idx_chat_messages_session_id ON public.chat_messages(session_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_characters_updated_at BEFORE UPDATE ON public.characters FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_character_relationships_updated_at BEFORE UPDATE ON public.character_relationships FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON public.locations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_text_segments_updated_at BEFORE UPDATE ON public.text_segments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_import_jobs_updated_at BEFORE UPDATE ON public.import_jobs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chat_sessions_updated_at BEFORE UPDATE ON public.chat_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update word count when document content changes
CREATE OR REPLACE FUNCTION update_document_word_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update document word count
  NEW.word_count = array_length(string_to_array(trim(NEW.content), ' '), 1);
  
  -- Update project word count
  UPDATE public.projects 
  SET current_word_count = (
    SELECT COALESCE(SUM(word_count), 0) 
    FROM public.documents 
    WHERE project_id = NEW.project_id
  )
  WHERE id = NEW.project_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update word counts
CREATE TRIGGER update_document_word_count_trigger
  BEFORE INSERT OR UPDATE OF content ON public.documents
  FOR EACH ROW EXECUTE FUNCTION update_document_word_count();

-- Function to update character mention count
CREATE OR REPLACE FUNCTION update_character_mentions()
RETURNS TRIGGER AS $$
DECLARE
  char_record RECORD;
  mention_count INTEGER;
BEGIN
  -- Update mention counts for all characters in the project
  FOR char_record IN 
    SELECT id, name, aliases 
    FROM public.characters 
    WHERE project_id = NEW.project_id
  LOOP
    -- Count mentions of character name and aliases in all documents
    SELECT COUNT(*) INTO mention_count
    FROM public.documents d
    WHERE d.project_id = NEW.project_id
    AND (
      d.content ILIKE '%' || char_record.name || '%'
      OR EXISTS (
        SELECT 1 FROM unnest(char_record.aliases) AS alias
        WHERE d.content ILIKE '%' || alias || '%'
      )
    );
    
    -- Update character mention count
    UPDATE public.characters 
    SET mention_count = mention_count
    WHERE id = char_record.id;
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update character mentions when document content changes
CREATE TRIGGER update_character_mentions_trigger
  AFTER INSERT OR UPDATE OF content ON public.documents
  FOR EACH ROW EXECUTE FUNCTION update_character_mentions();