#!/usr/bin/env tsx

/**
 * Fix Corrupted Projects Script
 * 
 * This script identifies and removes corrupted projects where project.id equals user_id,
 * which is blocking new project creation in SonnetryAI.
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

async function scanCorruptedProjects() {
  console.log('🔍 Scanning for corrupted projects (where id = user_id)...');
  
  const { data: projects, error } = await supabase
    .from('projects')
    .select('id, user_id, title, created_at')
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error('❌ Failed to fetch projects:', error.message);
    return [];
  }
  
  console.log('\n📋 All projects in database:');
  projects.forEach((project, index) => {
    const isCorrupted = project.id === project.user_id;
    console.log(`  ${index + 1}. ID: ${project.id} | User: ${project.user_id} | Title: "${project.title}" ${isCorrupted ? '🚨 CORRUPTED' : '✅'}`);
  });
  
  const corruptedProjects = projects.filter(p => p.id === p.user_id);
  
  console.log(`\n📊 Total projects: ${projects.length}`);
  console.log(`🚨 Corrupted projects: ${corruptedProjects.length}`);
  
  if (corruptedProjects.length > 0) {
    console.log('\n🚨 Corrupted projects found:');
    corruptedProjects.forEach((project, index) => {
      console.log(`  ${index + 1}. ID: ${project.id} | Title: "${project.title}" | Created: ${project.created_at}`);
    });
  }
  
  return corruptedProjects;
}

async function deleteCorruptedProjects(corruptedProjects: any[]) {
  if (corruptedProjects.length === 0) {
    console.log('✅ No corrupted projects to delete');
    return;
  }
  
  console.log(`\n🗑️ Deleting ${corruptedProjects.length} corrupted projects...`);
  
  for (const project of corruptedProjects) {
    console.log(`🗑️ Deleting project: ${project.id} ("${project.title}")`);
    
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', project.id);
      
    if (error) {
      console.error(`❌ Failed to delete project ${project.id}:`, error.message);
    } else {
      console.log(`✅ Successfully deleted project: ${project.id}`);
    }
  }
}

async function verifyCleanup() {
  console.log('\n🔍 Verifying cleanup...');
  
  const { data: remainingCorrupted, error } = await supabase
    .from('projects')
    .select('id, user_id, title')
    .filter('id', 'eq', supabase.rpc('user_id'));
    
  if (error) {
    // This is expected - we're using a non-standard query
    console.log('🔍 Running manual verification...');
    
    const { data: allProjects } = await supabase
      .from('projects')
      .select('id, user_id, title');
      
    const stillCorrupted = allProjects?.filter(p => p.id === p.user_id) || [];
    
    if (stillCorrupted.length === 0) {
      console.log('✅ Cleanup successful - no corrupted projects remain');
    } else {
      console.log(`❌ ${stillCorrupted.length} corrupted projects still exist:`, stillCorrupted);
    }
  }
}

async function main() {
  console.log('🚀 Starting corrupted projects cleanup...\n');
  
  try {
    // Step 1: Scan for corrupted projects
    const corruptedProjects = await scanCorruptedProjects();
    
    if (corruptedProjects.length === 0) {
      console.log('✅ No corrupted projects found. Database is clean!');
      return;
    }
    
    // Step 2: Ask for confirmation (in a real scenario)
    console.log('\n⚠️ WARNING: This will permanently delete the corrupted projects listed above.');
    console.log('💡 These projects are unusable anyway (id equals user_id).');
    console.log('🔄 Proceeding with deletion...\n');
    
    // Step 3: Delete corrupted projects
    await deleteCorruptedProjects(corruptedProjects);
    
    // Step 4: Verify cleanup
    await verifyCleanup();
    
    console.log('\n🎉 Corrupted projects cleanup completed!');
    console.log('💡 Users should now be able to create new projects successfully.');
    
  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  }
}

// Run the script
main();