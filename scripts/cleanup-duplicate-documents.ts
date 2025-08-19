#!/usr/bin/env node

/**
 * 중복 문서 정리 스크립트
 * 프로젝트별로 중복된 Part와 Chapter를 찾아서 정리합니다.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface Document {
  id: string;
  project_id: string;
  title: string;
  document_type: 'part' | 'chapter';
  order_index: number;
  parent_id?: string;
  created_at: string;
  word_count: number;
}

/**
 * 프로젝트별 중복 문서 찾기
 */
async function findDuplicateDocuments(projectId: string): Promise<{
  duplicateParts: Document[][];
  duplicateChapters: Document[][];
}> {
  console.log(`🔍 [${projectId}] Analyzing documents for duplicates...`);
  
  const { data: documents, error } = await supabase
    .from('documents')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch documents: ${error.message}`);
  }

  const parts = documents?.filter(d => d.document_type === 'part') || [];
  const chapters = documents?.filter(d => d.document_type === 'chapter') || [];

  // Part 중복 찾기 (같은 title을 가진 것들)
  const partGroups = new Map<string, Document[]>();
  parts.forEach(part => {
    if (!partGroups.has(part.title)) {
      partGroups.set(part.title, []);
    }
    partGroups.get(part.title)!.push(part);
  });

  const duplicateParts = Array.from(partGroups.values()).filter(group => group.length > 1);

  // Chapter 중복 찾기 (같은 title을 가진 것들)
  const chapterGroups = new Map<string, Document[]>();
  chapters.forEach(chapter => {
    if (!chapterGroups.has(chapter.title)) {
      chapterGroups.set(chapter.title, []);
    }
    chapterGroups.get(chapter.title)!.push(chapter);
  });

  const duplicateChapters = Array.from(chapterGroups.values()).filter(group => group.length > 1);

  console.log(`📊 [${projectId}] Found ${duplicateParts.length} duplicate part groups, ${duplicateChapters.length} duplicate chapter groups`);
  
  return { duplicateParts, duplicateChapters };
}

/**
 * 중복 문서 정리 (가장 오래된 것 하나만 남기고 나머지 삭제)
 */
async function cleanupDuplicates(projectId: string, dryRun: boolean = true): Promise<void> {
  const { duplicateParts, duplicateChapters } = await findDuplicateDocuments(projectId);

  let totalDeleted = 0;

  // Part 중복 정리
  for (const group of duplicateParts) {
    const [keep, ...toDelete] = group.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    console.log(`📝 [${projectId}] Part "${keep.title}": keeping ${keep.id}, deleting ${toDelete.length} duplicates`);
    
    for (const doc of toDelete) {
      console.log(`  🗑️  Deleting Part: ${doc.id} (created: ${doc.created_at})`);
      
      if (!dryRun) {
        // 해당 Part의 자식 Chapter들도 함께 삭제
        const { error: deleteChildrenError } = await supabase
          .from('documents')
          .delete()
          .eq('parent_id', doc.id);

        if (deleteChildrenError) {
          console.error(`❌ Failed to delete children of part ${doc.id}:`, deleteChildrenError);
        } else {
          console.log(`  📝 Deleted children of Part: ${doc.id}`);
        }

        // Part 자체 삭제
        const { error: deleteError } = await supabase
          .from('documents')
          .delete()
          .eq('id', doc.id);

        if (deleteError) {
          console.error(`❌ Failed to delete part ${doc.id}:`, deleteError);
        } else {
          totalDeleted++;
        }
      }
    }
  }

  // Chapter 중복 정리
  for (const group of duplicateChapters) {
    const [keep, ...toDelete] = group.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    console.log(`📄 [${projectId}] Chapter "${keep.title}": keeping ${keep.id}, deleting ${toDelete.length} duplicates`);
    
    for (const doc of toDelete) {
      console.log(`  🗑️  Deleting Chapter: ${doc.id} (created: ${doc.created_at})`);
      
      if (!dryRun) {
        const { error } = await supabase
          .from('documents')
          .delete()
          .eq('id', doc.id);

        if (error) {
          console.error(`❌ Failed to delete chapter ${doc.id}:`, error);
        } else {
          totalDeleted++;
        }
      }
    }
  }

  if (dryRun) {
    console.log(`🔍 DRY RUN: Would delete ${duplicateParts.reduce((sum, group) => sum + group.length - 1, 0) + duplicateChapters.reduce((sum, group) => sum + group.length - 1, 0)} documents`);
  } else {
    console.log(`✅ Successfully deleted ${totalDeleted} duplicate documents`);
  }
}

/**
 * 모든 프로젝트에서 중복 문서 정리
 */
async function cleanupAllProjects(dryRun: boolean = true): Promise<void> {
  console.log('🚀 Starting duplicate document cleanup...');
  console.log(`📋 Mode: ${dryRun ? 'DRY RUN' : 'LIVE CLEANUP'}`);

  // 모든 프로젝트 가져오기
  const { data: projects, error } = await supabase
    .from('projects')
    .select('id, title')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch projects: ${error.message}`);
  }

  if (!projects || projects.length === 0) {
    console.log('📭 No projects found');
    return;
  }

  console.log(`📊 Found ${projects.length} projects to analyze`);

  for (const project of projects) {
    console.log(`\n🔍 Processing project: ${project.title} (${project.id})`);
    try {
      await cleanupDuplicates(project.id, dryRun);
    } catch (error) {
      console.error(`❌ Error processing project ${project.id}:`, error);
    }
  }

  console.log('\n✅ Cleanup completed!');
}

/**
 * 특정 프로젝트만 정리
 */
async function cleanupSpecificProject(projectId: string, dryRun: boolean = true): Promise<void> {
  console.log(`🚀 Starting cleanup for project: ${projectId}`);
  console.log(`📋 Mode: ${dryRun ? 'DRY RUN' : 'LIVE CLEANUP'}`);

  await cleanupDuplicates(projectId, dryRun);
  
  console.log('\n✅ Cleanup completed!');
}

// CLI 실행
async function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--execute');
  const projectId = args.find(arg => arg.startsWith('--project='))?.split('=')[1];

  console.log('🧹 Duplicate Document Cleanup Script');
  console.log('=====================================\n');

  try {
    if (projectId) {
      await cleanupSpecificProject(projectId, dryRun);
    } else {
      await cleanupAllProjects(dryRun);
    }
  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  }
}

// 스크립트가 직접 실행될 때만 main 함수 호출
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { cleanupAllProjects, cleanupSpecificProject, findDuplicateDocuments };