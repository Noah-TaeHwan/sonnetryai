#!/usr/bin/env tsx

/**
 * Project Creation Test Script
 * 
 * This script tests the complete project creation flow to ensure
 * the dashboard can create and display projects correctly.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables. Please check .env file.');
  console.error('Required: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Create Supabase client with service role key (bypasses RLS)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function createTestUser() {
  console.log('👤 Creating test user...');
  
  const testUser = {
    id: crypto.randomUUID(),
    email: 'test@sonnetryai.com',
    full_name: 'Test User',
    subscription_status: 'free'
  };
  
  // Insert user into profiles table
  const { data: profile, error } = await supabase
    .from('profiles')
    .insert(testUser)
    .select()
    .single();
    
  if (error && !error.message.includes('duplicate')) {
    console.error('❌ Failed to create test user:', error.message);
    return null;
  }
  
  if (error && error.message.includes('duplicate')) {
    console.log('ℹ️ Test user already exists, using existing user');
    const { data: existingUser } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', testUser.email)
      .single();
    return existingUser;
  }
  
  console.log('✅ Test user created:', profile.id);
  return profile;
}

async function testProjectCreation(userId: string) {
  console.log('📝 Testing project creation...');
  
  const testProject = {
    title: `Test Project ${Date.now()}`,
    description: 'This is a test project created by the automated test script',
    project_type: 'novel',
    genre: 'fantasy',
    target_word_count: 50000,
    user_id: userId
  };
  
  console.log('📋 Project data:', {
    title: testProject.title,
    project_type: testProject.project_type,
    genre: testProject.genre,
    user_id: testProject.user_id
  });
  
  // Create project
  const { data: project, error } = await supabase
    .from('projects')
    .insert(testProject)
    .select()
    .single();
    
  if (error) {
    console.error('❌ Failed to create project:', error.message);
    return null;
  }
  
  console.log('✅ Project created successfully:', {
    id: project.id,
    title: project.title,
    user_id: project.user_id
  });
  
  // Verify project ID is not equal to user ID (data corruption check)
  if (project.id === project.user_id) {
    console.error('🚨 CRITICAL: Project ID equals User ID - data corruption detected!');
    return null;
  }
  
  console.log('✅ Data integrity check passed (project.id !== user_id)');
  return project;
}

async function testProjectRetrieval(userId: string) {
  console.log('📥 Testing project retrieval...');
  
  // Get user projects (simulating what the dashboard does)
  const { data: projects, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
    
  if (error) {
    console.error('❌ Failed to retrieve projects:', error.message);
    return [];
  }
  
  console.log(`✅ Retrieved ${projects.length} project(s) for user ${userId}`);
  
  projects.forEach((project, index) => {
    console.log(`  ${index + 1}. ${project.title} (ID: ${project.id})`);
  });
  
  return projects;
}

async function cleanupTestData(userId: string) {
  console.log('🧹 Cleaning up test data...');
  
  // Delete test projects
  const { error: projectsError } = await supabase
    .from('projects')
    .delete()
    .eq('user_id', userId);
    
  if (projectsError) {
    console.error('⚠️ Failed to cleanup test projects:', projectsError.message);
  } else {
    console.log('✅ Test projects cleaned up');
  }
  
  // Delete test user
  const { error: userError } = await supabase
    .from('profiles')
    .delete()
    .eq('id', userId);
    
  if (userError) {
    console.error('⚠️ Failed to cleanup test user:', userError.message);
  } else {
    console.log('✅ Test user cleaned up');
  }
}

async function main() {
  console.log('🚀 Starting project creation test...\n');
  
  let testUserId: string | null = null;
  
  try {
    // Step 1: Create test user
    const testUser = await createTestUser();
    if (!testUser) {
      throw new Error('Failed to create test user');
    }
    testUserId = testUser.id;
    
    // Step 2: Test project creation
    const project = await testProjectCreation(testUserId);
    if (!project) {
      throw new Error('Failed to create test project');
    }
    
    // Step 3: Test project retrieval
    const projects = await testProjectRetrieval(testUserId);
    
    // Step 4: Verify end-to-end flow
    const createdProject = projects.find(p => p.id === project.id);
    if (!createdProject) {
      throw new Error('Created project not found in retrieval test');
    }
    
    console.log('\n🎉 All tests passed!');
    console.log('✅ Project creation flow is working correctly');
    console.log('✅ Data integrity is maintained');
    console.log('✅ Dashboard should be able to create and display projects');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  } finally {
    // Cleanup test data
    if (testUserId) {
      await cleanupTestData(testUserId);
    }
  }
}

// Run the test
main();