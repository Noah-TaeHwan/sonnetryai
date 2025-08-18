#!/usr/bin/env npx tsx

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// Load environment variables manually
const envPath = resolve(process.cwd(), '.env');
const envContent = readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};

envContent.split('\n').forEach(line => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const [key, ...valueParts] = trimmed.split('=');
    if (key && valueParts.length > 0) {
      envVars[key.trim()] = valueParts.join('=').trim();
    }
  }
});

const supabaseUrl = envVars.VITE_SUPABASE_URL;
const serviceRoleKey = envVars.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

// Create Supabase client with service role key (bypasses RLS)
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function checkDatabaseState() {
  console.log('🔍 Checking Supabase database state...\n');
  console.log('URL:', supabaseUrl);
  console.log('---\n');

  try {
    // 1. Check all projects in the database
    console.log('📦 All projects in database:');
    const { data: allProjects, error: projectsError } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (projectsError) {
      console.error('❌ Error fetching projects:', projectsError);
    } else {
      console.log(`Found ${allProjects?.length || 0} projects total`);
      
      if (allProjects && allProjects.length > 0) {
        allProjects.forEach((project, index) => {
          console.log(`\n  Project ${index + 1}:`);
          console.log(`    ID: ${project.id}`);
          console.log(`    Title: ${project.title || '(undefined)'}`);
          console.log(`    User ID: ${project.user_id || '(undefined)'}`);
          console.log(`    Created: ${project.created_at}`);
          console.log(`    Type: ${project.project_type}`);
          console.log(`    Genre: ${project.genre}`);
          console.log(`    Word Count: ${project.current_word_count || 0}`);
          
          // Check for corrupted data
          if (!project.title || !project.user_id) {
            console.log(`    ⚠️  CORRUPTED: Missing ${!project.title ? 'title' : ''} ${!project.user_id ? 'user_id' : ''}`);
          }
          if (project.id === project.user_id) {
            console.log(`    ⚠️  CORRUPTED: ID matches user_id (${project.id})`);
          }
        });
      }
    }

    // 2. Check all users
    console.log('\n\n👤 All users in auth.users:');
    const { data: allUsers, error: usersError } = await supabase
      .from('auth.users')
      .select('id, email, created_at')
      .order('created_at', { ascending: false });

    if (usersError) {
      // auth.users might not be accessible, try profiles instead
      console.log('Cannot access auth.users, checking profiles table...');
      
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (profilesError) {
        console.error('❌ Error fetching profiles:', profilesError);
      } else {
        console.log(`Found ${profiles?.length || 0} profiles`);
        profiles?.forEach((profile, index) => {
          console.log(`\n  Profile ${index + 1}:`);
          console.log(`    ID: ${profile.id}`);
          console.log(`    Email: ${profile.email}`);
          console.log(`    Name: ${profile.full_name || '(not set)'}`);
          console.log(`    Created: ${profile.created_at}`);
        });
      }
    } else {
      console.log(`Found ${allUsers?.length || 0} users`);
      allUsers?.forEach((user, index) => {
        console.log(`\n  User ${index + 1}:`);
        console.log(`    ID: ${user.id}`);
        console.log(`    Email: ${user.email}`);
        console.log(`    Created: ${user.created_at}`);
      });
    }

    // 3. Check for specific user's projects
    const targetUserId = 'c77c4391-960f-4db8-a06c-cd5d26d6254a';
    console.log(`\n\n🎯 Projects for user ${targetUserId}:`);
    
    const { data: userProjects, error: userProjectsError } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false });

    if (userProjectsError) {
      console.error('❌ Error fetching user projects:', userProjectsError);
    } else {
      console.log(`Found ${userProjects?.length || 0} projects for this user`);
      
      if (userProjects && userProjects.length > 0) {
        userProjects.forEach((project, index) => {
          console.log(`\n  Project ${index + 1}:`);
          console.log(`    ID: ${project.id}`);
          console.log(`    Title: ${project.title}`);
          console.log(`    Created: ${project.created_at}`);
        });
      }
    }

    // 4. Test RLS policies
    console.log('\n\n🔒 Testing RLS policies:');
    console.log('(Using service role key - RLS is bypassed)');
    console.log('To test RLS, you would need to use the anon key with a valid user session');

    // 5. Check for orphaned or corrupted entries
    console.log('\n\n⚠️  Data integrity check:');
    
    const { data: corruptedProjects } = await supabase
      .from('projects')
      .select('*')
      .or('title.is.null,user_id.is.null');
    
    if (corruptedProjects && corruptedProjects.length > 0) {
      console.log(`❌ Found ${corruptedProjects.length} projects with null title or user_id`);
      corruptedProjects.forEach(p => {
        console.log(`  - ID: ${p.id}, Title: ${p.title || 'NULL'}, User: ${p.user_id || 'NULL'}`);
      });
    } else {
      console.log('✅ No projects with null title or user_id');
    }

    // Check for projects where id equals user_id
    if (allProjects) {
      const idMatchesUserId = allProjects.filter(p => p.id === p.user_id);
      if (idMatchesUserId.length > 0) {
        console.log(`\n❌ Found ${idMatchesUserId.length} projects where id === user_id (data corruption):`);
        idMatchesUserId.forEach(p => {
          console.log(`  - ID/User: ${p.id}, Title: ${p.title}`);
        });
      } else {
        console.log('\n✅ No projects where id === user_id');
      }
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error);
  }

  console.log('\n✅ Database state check complete');
}

// Run the check
checkDatabaseState().catch(console.error);