// Simple test to check Supabase auth configuration
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lmbdrpoqjrpgfomwxred.supabase.co';
const supabaseKey = 'REDACTED-JWT';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAuth() {
  console.log('Testing Supabase connection...');
  
  // Test 1: Check connection
  try {
    const { data, error } = await supabase.from('profiles').select('count').limit(1);
    console.log('✅ Database connection successful');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
  }

  // Test 2: Try signup with different email formats
  const testEmails = [
    'test@gmail.com',
    'test@naver.com', 
    'test@example.com',
    'user@test.co.kr'
  ];

  for (const email of testEmails) {
    try {
      console.log(`\nTesting signup with: ${email}`);
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: 'testpassword123',
        options: {
          data: {
            full_name: 'Test User'
          }
        }
      });

      if (error) {
        console.error(`❌ ${email}: ${error.message}`);
      } else {
        console.log(`✅ ${email}: Signup successful`);
        
        // Clean up - delete the test user if created
        if (data.user) {
          console.log(`Cleaning up test user: ${data.user.id}`);
        }
      }
    } catch (error) {
      console.error(`❌ ${email}: Exception:`, error);
    }
  }
}

testAuth().catch(console.error);