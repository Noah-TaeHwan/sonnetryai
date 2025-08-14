// Setup profile auto-creation trigger
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lmbdrpoqjrpgfomwxred.supabase.co';
const supabaseServiceKey = 'REDACTED-JWT';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const triggerSQL = `
-- Create a function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, subscription_status, preferences, writing_stats)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'free',
    '{"language": "ko", "theme": "dark", "autoSave": true}'::jsonb,
    '{"totalWords": 0, "dailyWords": 0, "streak": 0, "lastWritingDate": null}'::jsonb
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles table
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO anon, authenticated;
`;

async function setupTrigger() {
  try {
    console.log('Setting up profile auto-creation trigger...');
    
    const { data, error } = await supabase.rpc('exec_sql', { 
      sql: triggerSQL 
    });
    
    if (error) {
      console.error('❌ Trigger setup failed:', error);
      
      // Try alternative method - execute SQL directly
      console.log('Trying alternative method...');
      const { error: altError } = await supabase
        .from('profiles')
        .select('id')
        .limit(0); // This will fail but we can check the error
        
      console.log('Alternative method result:', altError);
    } else {
      console.log('✅ Profile trigger setup successful');
    }
    
  } catch (error) {
    console.error('Setup failed:', error);
  }
}

setupTrigger();