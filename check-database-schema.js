// Check if database schema is properly set up
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lmbdrpoqjrpgfomwxred.supabase.co';
const supabaseServiceKey = 'REDACTED-JWT';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkSchema() {
  try {
    console.log('Checking database schema...');
    
    // Check if profiles table exists
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (profilesError) {
      console.error('❌ Profiles table error:', profilesError);
    } else {
      console.log('✅ Profiles table exists');
    }
    
    // Check if projects table exists
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select('*')
      .limit(1);
    
    if (projectsError) {
      console.error('❌ Projects table error:', projectsError);
    } else {
      console.log('✅ Projects table exists');
    }
    
    // Check if documents table exists
    const { data: documents, error: documentsError } = await supabase
      .from('documents')
      .select('*')
      .limit(1);
    
    if (documentsError) {
      console.error('❌ Documents table error:', documentsError);
    } else {
      console.log('✅ Documents table exists');
    }
    
    console.log('Schema check completed');
    
  } catch (error) {
    console.error('Schema check failed:', error);
  }
}

checkSchema();