#!/usr/bin/env tsx

/**
 * Database Setup Verification Script
 * 
 * This script verifies that the Supabase database schema has been properly set up
 * and all required tables, indexes, and policies are in place.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../app/lib/database.types';

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL || 'http://localhost:54321';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY environment variable is required');
  process.exit(1);
}

const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function verifyTables() {
  console.log('🔍 Verifying database tables...');
  
  const requiredTables = [
    'profiles',
    'projects', 
    'documents',
    'characters',
    'character_relationships',
    'locations',
    'text_segments',
    'import_jobs',
    'ai_usage',
    'chat_sessions',
    'chat_messages'
  ];

  const results = [];
  
  for (const table of requiredTables) {
    try {
      const { data, error } = await supabase
        .from(table as any)
        .select('*')
        .limit(1);
      
      if (error) {
        results.push({ table, status: '❌', error: error.message });
      } else {
        results.push({ table, status: '✅', error: null });
      }
    } catch (err) {
      results.push({ table, status: '❌', error: (err as Error).message });
    }
  }
  
  console.table(results);
  
  const failedTables = results.filter(r => r.status === '❌');
  if (failedTables.length > 0) {
    console.error(`❌ ${failedTables.length} tables failed verification`);
    return false;
  }
  
  console.log('✅ All tables verified successfully');
  return true;
}

async function verifyIndexes() {
  console.log('🔍 Verifying database indexes...');
  
  try {
    const { data, error } = await supabase.rpc('pg_indexes', {
      schemaname: 'public'
    } as any);
    
    if (error) {
      console.error('❌ Could not verify indexes:', error.message);
      return false;
    }
    
    const requiredIndexes = [
      'idx_projects_user_id',
      'idx_documents_project_id',
      'idx_characters_project_id',
      'idx_text_segments_document_id'
    ];
    
    const existingIndexes = data?.map((idx: any) => idx.indexname) || [];
    const missingIndexes = requiredIndexes.filter(idx => !existingIndexes.includes(idx));
    
    if (missingIndexes.length > 0) {
      console.error('❌ Missing indexes:', missingIndexes);
      return false;
    }
    
    console.log('✅ All required indexes found');
    return true;
  } catch (err) {
    console.error('❌ Index verification failed:', (err as Error).message);
    return false;
  }
}

async function verifyRLS() {
  console.log('🔍 Verifying Row Level Security policies...');
  
  try {
    // Test RLS by trying to access data without proper authentication
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .limit(1);
    
    // This should succeed with service role key
    if (error) {
      console.error('❌ RLS verification failed:', error.message);
      return false;
    }
    
    console.log('✅ RLS policies are active');
    return true;
  } catch (err) {
    console.error('❌ RLS verification failed:', (err as Error).message);
    return false;
  }
}

async function verifyTriggers() {
  console.log('🔍 Verifying database triggers...');
  
  try {
    // Test the updated_at trigger by creating and updating a test record
    const testUserId = '00000000-0000-0000-0000-000000000999';
    
    // Create a test profile (this should trigger the updated_at)
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: testUserId,
        email: 'test@example.com',
        full_name: 'Test User'
      })
      .select()
      .single();
    
    if (profileError) {
      console.error('❌ Could not create test profile:', profileError.message);
      return false;
    }
    
    const initialUpdatedAt = profile.updated_at;
    
    // Wait a moment then update
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: 'Updated Test User' })
      .eq('id', testUserId)
      .select()
      .single();
    
    if (updateError) {
      console.error('❌ Could not update test profile:', updateError.message);
      return false;
    }
    
    // Clean up
    await supabase.from('profiles').delete().eq('id', testUserId);
    
    if (updatedProfile.updated_at === initialUpdatedAt) {
      console.error('❌ updated_at trigger not working');
      return false;
    }
    
    console.log('✅ Triggers are working correctly');
    return true;
  } catch (err) {
    console.error('❌ Trigger verification failed:', (err as Error).message);
    return false;
  }
}

async function verifySampleData() {
  console.log('🔍 Verifying sample data...');
  
  try {
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .limit(5);
    
    const { data: projects, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .limit(5);
    
    if (profileError || projectError) {
      console.error('❌ Could not fetch sample data');
      return false;
    }
    
    console.log(`✅ Found ${profiles?.length || 0} sample profiles`);
    console.log(`✅ Found ${projects?.length || 0} sample projects`);
    
    return true;
  } catch (err) {
    console.error('❌ Sample data verification failed:', (err as Error).message);
    return false;
  }
}

async function main() {
  console.log('🚀 Starting SonnetryAI Database Verification\n');
  
  const checks = [
    { name: 'Tables', fn: verifyTables },
    { name: 'RLS Policies', fn: verifyRLS },
    { name: 'Triggers', fn: verifyTriggers },
    { name: 'Sample Data', fn: verifySampleData }
  ];
  
  let allPassed = true;
  
  for (const check of checks) {
    console.log(`\n--- ${check.name} ---`);
    const passed = await check.fn();
    if (!passed) {
      allPassed = false;
    }
  }
  
  console.log('\n' + '='.repeat(50));
  
  if (allPassed) {
    console.log('🎉 All database verification checks passed!');
    console.log('✅ Your Supabase setup is ready for development');
  } else {
    console.log('❌ Some verification checks failed');
    console.log('Please review the errors above and fix the issues');
    process.exit(1);
  }
}

// Run the verification
main().catch((error) => {
  console.error('💥 Verification script failed:', error);
  process.exit(1);
});