// Simple test to check Supabase connection
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lmbdrpoqjrpgfomwxred.supabase.co';
const supabaseKey = 'REDACTED-JWT';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  try {
    console.log('Testing Supabase connection...');
    
    // Test basic connection
    const { data, error } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (error) {
      console.error('Connection error:', error);
      return false;
    }
    
    console.log('✅ Supabase connection successful');
    
    // Test auth
    const { data: authData, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.error('Auth error:', authError);
    } else {
      console.log('✅ Auth service accessible');
    }
    
    return true;
  } catch (error) {
    console.error('Test failed:', error);
    return false;
  }
}

testConnection();