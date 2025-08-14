-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.text_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Projects policies
CREATE POLICY "Users can view own projects" ON public.projects
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own projects" ON public.projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own projects" ON public.projects
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own projects" ON public.projects
  FOR DELETE USING (auth.uid() = user_id);

-- Documents policies
CREATE POLICY "Users can view documents of own projects" ON public.documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = documents.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create documents in own projects" ON public.documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = documents.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update documents in own projects" ON public.documents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = documents.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete documents in own projects" ON public.documents
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = documents.project_id 
      AND projects.user_id = auth.uid()
    )
  );

-- Characters policies
CREATE POLICY "Users can view characters of own projects" ON public.characters
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = characters.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create characters in own projects" ON public.characters
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = characters.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update characters in own projects" ON public.characters
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = characters.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete characters in own projects" ON public.characters
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = characters.project_id 
      AND projects.user_id = auth.uid()
    )
  );

-- Character relationships policies
CREATE POLICY "Users can view character relationships of own projects" ON public.character_relationships
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = character_relationships.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create character relationships in own projects" ON public.character_relationships
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = character_relationships.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update character relationships in own projects" ON public.character_relationships
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = character_relationships.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete character relationships in own projects" ON public.character_relationships
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = character_relationships.project_id 
      AND projects.user_id = auth.uid()
    )
  );

-- Locations policies
CREATE POLICY "Users can view locations of own projects" ON public.locations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = locations.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create locations in own projects" ON public.locations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = locations.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update locations in own projects" ON public.locations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = locations.project_id 
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete locations in own projects" ON public.locations
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE projects.id = locations.project_id 
      AND projects.user_id = auth.uid()
    )
  );

-- Text segments policies
CREATE POLICY "Users can view text segments of own documents" ON public.text_segments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.projects p ON d.project_id = p.id
      WHERE d.id = text_segments.document_id 
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create text segments in own documents" ON public.text_segments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.projects p ON d.project_id = p.id
      WHERE d.id = text_segments.document_id 
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update text segments in own documents" ON public.text_segments
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.projects p ON d.project_id = p.id
      WHERE d.id = text_segments.document_id 
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete text segments in own documents" ON public.text_segments
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.projects p ON d.project_id = p.id
      WHERE d.id = text_segments.document_id 
      AND p.user_id = auth.uid()
    )
  );

-- Import jobs policies
CREATE POLICY "Users can view own import jobs" ON public.import_jobs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own import jobs" ON public.import_jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own import jobs" ON public.import_jobs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own import jobs" ON public.import_jobs
  FOR DELETE USING (auth.uid() = user_id);

-- AI usage policies
CREATE POLICY "Users can view own AI usage" ON public.ai_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own AI usage records" ON public.ai_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Chat sessions policies
CREATE POLICY "Users can view own chat sessions" ON public.chat_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own chat sessions" ON public.chat_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chat sessions" ON public.chat_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chat sessions" ON public.chat_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Chat messages policies
CREATE POLICY "Users can view messages in own chat sessions" ON public.chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.chat_sessions 
      WHERE chat_sessions.id = chat_messages.session_id 
      AND chat_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in own chat sessions" ON public.chat_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.chat_sessions 
      WHERE chat_sessions.id = chat_messages.session_id 
      AND chat_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update messages in own chat sessions" ON public.chat_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.chat_sessions 
      WHERE chat_sessions.id = chat_messages.session_id 
      AND chat_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete messages in own chat sessions" ON public.chat_messages
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.chat_sessions 
      WHERE chat_sessions.id = chat_messages.session_id 
      AND chat_sessions.user_id = auth.uid()
    )
  );