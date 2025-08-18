#!/usr/bin/env tsx

/**
 * RLS Issue Debug Script
 * 
 * This script debugs the Row Level Security issue where projects are returning
 * with undefined title and user_id fields.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

// Test with anon key (same as client)
const supabaseAnon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Test with service role key (bypasses RLS)
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function testAnonAccess() {
  console.log('🔍 Testing anon key access (same as dashboard)...');
  
  const { data, error } = await supabaseAnon
    .from('projects')
    .select('*')
    .eq('user_id', 'c77c4391-960f-4db8-a06c-cd5d26d6254a')
    .order('updated_at', { ascending: false });
    
  console.log('📊 Anon query result:', {
    success: !error,
    error: error?.message,
    dataCount: data?.length || 0,
    sampleData: data?.[0] ? {
      id: data[0].id,
      title: data[0].title,
      user_id: data[0].user_id,
      hasTitle: data[0].title !== undefined,
      hasUserId: data[0].user_id !== undefined
    } : 'No data'
  });
  
  return { data, error };
}

async function testAdminAccess() {
  console.log('\n🔑 Testing admin key access...');
  
  const { data, error } = await supabaseAdmin
    .from('projects')
    .select('*')
    .eq('user_id', 'c77c4391-960f-4db8-a06c-cd5d26d6254a')
    .order('updated_at', { ascending: false });
    
  console.log('📊 Admin query result:', {
    success: !error,
    error: error?.message,
    dataCount: data?.length || 0,
    sampleData: data?.[0] ? {
      id: data[0].id,
      title: data[0].title,
      user_id: data[0].user_id,
      hasTitle: data[0].title !== undefined,
      hasUserId: data[0].user_id !== undefined
    } : 'No data'
  });
  
  return { data, error };
}

async function testRLSPolicies() {
  console.log('\n🛡️ Testing RLS policies...');
  
  // Test without user context
  const { data: withoutAuth, error: errorWithoutAuth } = await supabaseAnon
    .from('projects')
    .select('*')
    .limit(1);
    
  console.log('📋 Query without auth context:', {
    success: !errorWithoutAuth,
    error: errorWithoutAuth?.message,
    dataCount: withoutAuth?.length || 0
  });
  
  // Check auth status
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser();
  console.log('👤 Auth status:', {
    hasUser: !!user,
    userId: user?.id,
    error: authError?.message
  });
}

async function main() {
  console.log('🚀 Starting RLS debug analysis...\n');
  
  try {
    // Test 1: Anon access (same as dashboard)
    const anonResult = await testAnonAccess();
    
    // Test 2: Admin access (bypasses RLS)
    const adminResult = await testAdminAccess();
    
    // Test 3: RLS policies
    await testRLSPolicies();
    
    // Analysis
    console.log('\n📋 ANALYSIS');
    console.log('='.repeat(50));
    
    if (adminResult.data?.length > 0 && anonResult.data?.length === 0) {
      console.log('❌ RLS BLOCKING: Admin can see data, anon cannot');
      console.log('💡 SOLUTION: Need to authenticate user or fix RLS policies');
    } else if (anonResult.data?.length > 0 && anonResult.data[0].title === undefined) {
      console.log('❌ FIELD FILTERING: Data returned but fields are undefined');
      console.log('💡 SOLUTION: RLS policies are filtering specific columns');
    } else if (anonResult.data?.length > 0 && anonResult.data[0].title !== undefined) {
      console.log('✅ DATA ACCESS OK: Issue might be in dashboard auth context');
    } else {
      console.log('❌ NO DATA: Neither admin nor anon can access data');
    }
    
  } catch (error) {
    console.error('❌ Script failed:', error.message);
  }
}

main();