#!/usr/bin/env tsx

/**
 * Database Connection Check Script
 * 
 * This script validates environment variables and tests the Supabase database connection
 * to ensure the dashboard can properly load projects.
 */

import { createClient } from '@supabase/supabase-js';

// Environment variables check
const ENV_VARS = {
  VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  VITE_BYPASS_AUTH_FOR_TESTING: process.env.VITE_BYPASS_AUTH_FOR_TESTING
};

function checkEnvironmentVariables() {
  console.log('🔧 Checking environment variables...\n');
  
  let hasErrors = false;
  
  // Check VITE_SUPABASE_URL
  if (!ENV_VARS.VITE_SUPABASE_URL) {
    console.error('❌ VITE_SUPABASE_URL is missing');
    hasErrors = true;
  } else if (!ENV_VARS.VITE_SUPABASE_URL.startsWith('https://')) {
    console.error('❌ VITE_SUPABASE_URL should start with https://');
    hasErrors = true;
  } else {
    console.log('✅ VITE_SUPABASE_URL:', ENV_VARS.VITE_SUPABASE_URL);
  }
  
  // Check VITE_SUPABASE_ANON_KEY
  if (!ENV_VARS.VITE_SUPABASE_ANON_KEY) {
    console.error('❌ VITE_SUPABASE_ANON_KEY is missing');
    hasErrors = true;
  } else if (ENV_VARS.VITE_SUPABASE_ANON_KEY === 'your_supabase_anon_key') {
    console.error('❌ VITE_SUPABASE_ANON_KEY is using placeholder value');
    hasErrors = true;
  } else {
    console.log('✅ VITE_SUPABASE_ANON_KEY: [REDACTED - Present]');
  }
  
  // Check SUPABASE_SERVICE_ROLE_KEY
  if (!ENV_VARS.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('⚠️ SUPABASE_SERVICE_ROLE_KEY is missing (needed for admin operations)');
  } else if (ENV_VARS.SUPABASE_SERVICE_ROLE_KEY === 'your_supabase_service_role_key') {
    console.warn('⚠️ SUPABASE_SERVICE_ROLE_KEY is using placeholder value');
  } else {
    console.log('✅ SUPABASE_SERVICE_ROLE_KEY: [REDACTED - Present]');
  }
  
  // Check test mode
  if (ENV_VARS.VITE_BYPASS_AUTH_FOR_TESTING === 'true') {
    console.log('🧪 VITE_BYPASS_AUTH_FOR_TESTING: Enabled (test mode)');
  } else {
    console.log('🔒 VITE_BYPASS_AUTH_FOR_TESTING: Disabled (production mode)');
  }
  
  console.log('');
  
  if (hasErrors) {
    console.error('❌ Environment validation failed. Please check your .env file.');
    return false;
  }
  
  console.log('✅ Environment variables validation passed');
  return true;
}

async function testSupabaseConnection() {
  console.log('🔌 Testing Supabase connection...\n');
  
  if (!ENV_VARS.VITE_SUPABASE_URL || !ENV_VARS.VITE_SUPABASE_ANON_KEY) {
    console.error('❌ Cannot test connection: missing environment variables');
    return false;
  }
  
  try {
    // Create Supabase client
    const supabase = createClient(ENV_VARS.VITE_SUPABASE_URL, ENV_VARS.VITE_SUPABASE_ANON_KEY);
    
    // Test 1: Basic connection test
    console.log('📡 Testing basic connection...');
    const { data: healthCheck, error: healthError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
      
    if (healthError && !healthError.message.includes('JWT')) {
      console.error('❌ Basic connection failed:', healthError.message);
      return false;
    }
    console.log('✅ Basic connection successful');
    
    // Test 2: Test projects table access
    console.log('📊 Testing projects table access...');
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select('id, title, user_id, created_at')
      .limit(5);
      
    if (projectsError && !projectsError.message.includes('JWT') && !projectsError.message.includes('RLS')) {
      console.error('❌ Projects table access failed:', projectsError.message);
      return false;
    }
    
    if (projectsError && (projectsError.message.includes('JWT') || projectsError.message.includes('RLS'))) {
      console.log('✅ Projects table exists (RLS protection active)');
    } else {
      console.log('✅ Projects table access successful');
      console.log(`📋 Found ${projects?.length || 0} projects in database`);
      
      if (projects && projects.length > 0) {
        console.log('📝 Sample projects:');
        projects.forEach((project, index) => {
          console.log(`  ${index + 1}. ${project.title} (ID: ${project.id})`);
        });
      }
    }
    
    // Test 3: Test with service role key if available
    if (ENV_VARS.SUPABASE_SERVICE_ROLE_KEY && ENV_VARS.SUPABASE_SERVICE_ROLE_KEY !== 'your_supabase_service_role_key') {
      console.log('🔑 Testing admin connection with service role key...');
      const adminSupabase = createClient(ENV_VARS.VITE_SUPABASE_URL, ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);
      
      const { data: adminProjects, error: adminError } = await adminSupabase
        .from('projects')
        .select('id, title, user_id, created_at')
        .limit(5);
        
      if (adminError) {
        console.error('❌ Admin connection failed:', adminError.message);
      } else {
        console.log('✅ Admin connection successful');
        console.log(`📋 Admin view: ${adminProjects?.length || 0} projects total`);
      }
    }
    
    console.log('\n✅ Supabase connection tests completed successfully');
    return true;
    
  } catch (error) {
    console.error('❌ Connection test failed with exception:', error.message);
    return false;
  }
}

async function testDataServiceAdapter() {
  console.log('🔧 Testing data service adapter...\n');
  
  try {
    // Dynamic import to avoid issues with ESM
    const { dataService } = await import('../app/lib/data-service-adapter.js');
    
    console.log('📦 Data service loaded successfully');
    
    // Wait for initialization
    await dataService.waitForInitialization();
    console.log('✅ Data service initialization completed');
    
    // Get adapter info
    const adapterInfo = dataService.getCurrentAdapterInfo();
    console.log('🔍 Current adapter info:', {
      name: adapterInfo.name,
      isOnline: adapterInfo.isOnline,
      supportsRealtime: adapterInfo.supportsRealtime
    });
    
    // Test getUserProjects with a test user ID
    if (ENV_VARS.VITE_BYPASS_AUTH_FOR_TESTING === 'true') {
      console.log('🧪 Testing getUserProjects in test mode...');
      const testUserId = 'test-user-id';
      
      try {
        const projects = await dataService.getUserProjects(testUserId);
        console.log(`✅ getUserProjects test successful: ${projects.length} projects`);
      } catch (error) {
        console.log('ℹ️ getUserProjects test expected to fail without real user (this is normal)');
      }
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Data service adapter test failed:', error.message);
    return false;
  }
}

async function generateDiagnosticsReport() {
  console.log('\n📋 DIAGNOSTICS REPORT');
  console.log('='.repeat(50));
  
  const report = {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    supabaseUrl: ENV_VARS.VITE_SUPABASE_URL || 'NOT_SET',
    hasAnonKey: !!ENV_VARS.VITE_SUPABASE_ANON_KEY,
    hasServiceKey: !!ENV_VARS.SUPABASE_SERVICE_ROLE_KEY,
    testMode: ENV_VARS.VITE_BYPASS_AUTH_FOR_TESTING === 'true',
    platform: process.platform,
    nodeVersion: process.version
  };
  
  console.log(JSON.stringify(report, null, 2));
  console.log('='.repeat(50));
  
  return report;
}

async function main() {
  console.log('🚀 Starting database connection check...\n');
  
  try {
    // Step 1: Check environment variables
    const envValid = checkEnvironmentVariables();
    if (!envValid) {
      console.log('\n💡 To fix environment issues:');
      console.log('1. Copy .env.example to .env');
      console.log('2. Update VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY with your Supabase project values');
      console.log('3. See docs/info.md for the correct values\n');
      process.exit(1);
    }
    
    // Step 2: Test Supabase connection
    const connectionValid = await testSupabaseConnection();
    
    // Step 3: Test data service adapter
    const adapterValid = await testDataServiceAdapter();
    
    // Step 4: Generate diagnostics report
    await generateDiagnosticsReport();
    
    // Final summary
    console.log('\n🎉 Database connection check completed!');
    
    if (connectionValid && adapterValid) {
      console.log('✅ All tests passed - your dashboard should work correctly');
      console.log('💡 If you\'re still having issues:');
      console.log('   - Check browser console for additional errors');
      console.log('   - Verify user authentication is working');
      console.log('   - Run this script again after making changes');
    } else {
      console.log('⚠️ Some tests failed - please review the errors above');
    }
    
  } catch (error) {
    console.error('❌ Script failed:', error.message);
    process.exit(1);
  }
}

// Check if running directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}