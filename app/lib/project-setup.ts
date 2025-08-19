import { useState, useEffect } from 'react';
import { documentService } from './database';
import type { DocumentType } from './database.types';

export interface DefaultProjectStructure {
  parts: Array<{
    title: string;
    chapters: Array<{
      title: string;
      content?: string;
    }>;
  }>;
}

export const DEFAULT_NOVEL_STRUCTURE: DefaultProjectStructure = {
  parts: [
    {
      title: "Part I: The Beginning",
      chapters: [
        { title: "Chapter 1: The Call to Adventure", content: "" },
        { title: "Chapter 2: Crossing the Threshold", content: "" },
        { title: "Chapter 3: The First Challenge", content: "" }
      ]
    },
    {
      title: "Part II: The Journey",
      chapters: [
        { title: "Chapter 4: Allies and Enemies", content: "" },
        { title: "Chapter 5: The Ordeal", content: "" },
        { title: "Chapter 6: The Revelation", content: "" }
      ]
    },
    {
      title: "Part III: The Return",
      chapters: [
        { title: "Chapter 7: The Final Battle", content: "" },
        { title: "Chapter 8: The Resolution", content: "" },
        { title: "Chapter 9: The New Beginning", content: "" }
      ]
    }
  ]
};

export const DEFAULT_SHORT_STORY_STRUCTURE: DefaultProjectStructure = {
  parts: [
    {
      title: "Main Story",
      chapters: [
        { title: "Opening", content: "" },
        { title: "Development", content: "" },
        { title: "Climax", content: "" },
        { title: "Resolution", content: "" }
      ]
    }
  ]
};

export class ProjectSetupManager {
  static async createMinimalStructure(projectId: string): Promise<{ partId: string; chapterId: string } | null> {
    try {
      console.log(`🚀 [PROJECT_SETUP] Creating minimal structure for ${projectId}`);
      
      // 중복 생성 방지: 생성 전 문서 존재 여부 재확인
      const existingDocs = await documentService.getProjectDocuments(projectId);
      if (existingDocs && existingDocs.length > 0) {
        console.log(`⚠️ [PROJECT_SETUP] Documents already exist for ${projectId}, skipping creation:`, {
          existingCount: existingDocs.length,
          existingDocs: existingDocs.map(d => ({ id: d.id, title: d.title, type: d.document_type }))
        });
        
        // 이미 존재하는 문서에서 part와 chapter 찾기
        const existingPart = existingDocs.find(d => d.document_type === 'part');
        const existingChapter = existingDocs.find(d => d.document_type === 'chapter');
        
        if (existingPart && existingChapter) {
          return { partId: existingPart.id, chapterId: existingChapter.id };
        }
      }
      
      // Part 1 생성
      const part = await documentService.createDocument({
        project_id: projectId,
        parent_id: null,
        title: 'Part 1',
        content: '',
        document_type: 'part' as DocumentType,
        order_index: 1,
        metadata: {}
      });

      if (!part) {
        throw new Error('Failed to create Part 1');
      }

      // Chapter 1 생성
      const chapter = await documentService.createDocument({
        project_id: projectId,
        parent_id: part.id,
        title: 'Chapter 1',
        content: '',
        document_type: 'chapter' as DocumentType,
        order_index: 1,
        metadata: {}
      });

      if (!chapter) {
        throw new Error('Failed to create Chapter 1');
      }

      console.log(`✅ [PROJECT_SETUP] Minimal structure created successfully:`, {
        partId: part.id,
        chapterId: chapter.id
      });
      
      return { partId: part.id, chapterId: chapter.id };
    } catch (error) {
      console.error('❌ [PROJECT_SETUP] Failed to create minimal structure:', error);
      return null;
    }
  }

  static async createDefaultStructure(
    projectId: string,
    structure: DefaultProjectStructure = DEFAULT_NOVEL_STRUCTURE
  ): Promise<boolean> {
    try {
      // Create parts and chapters in sequence to maintain order
      for (let partIndex = 0; partIndex < structure.parts.length; partIndex++) {
        const partData = structure.parts[partIndex];
        
        // Create part
        const part = await documentService.createDocument({
          project_id: projectId,
          parent_id: null,
          title: partData.title,
          content: '',
          document_type: 'part' as DocumentType,
          order_index: partIndex + 1,
          metadata: {}
        });

        if (!part) {
          throw new Error(`Failed to create part: ${partData.title}`);
        }

        // Create chapters for this part
        for (let chapterIndex = 0; chapterIndex < partData.chapters.length; chapterIndex++) {
          const chapterData = partData.chapters[chapterIndex];
          
          const chapter = await documentService.createDocument({
            project_id: projectId,
            parent_id: part.id,
            title: chapterData.title,
            content: chapterData.content || '',
            document_type: 'chapter' as DocumentType,
            order_index: chapterIndex + 1,
            metadata: {}
          });

          if (!chapter) {
            throw new Error(`Failed to create chapter: ${chapterData.title}`);
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Failed to create default project structure:', error);
      return false;
    }
  }

  static async hasExistingStructure(projectId: string): Promise<boolean> {
    try {
      console.log(`🔍 [PROJECT_SETUP] Checking existing structure for project: ${projectId}`);
      
      const documents = await documentService.getProjectDocuments(projectId);
      
      console.log(`📊 [PROJECT_SETUP] Found ${documents.length} documents`);
      
      // 더 엄격한 검사: 기본 구조체 요소가 있는지 확인
      if (documents.length === 0) {
        console.log(`📭 [PROJECT_SETUP] No documents found for project ${projectId}`);
        return false;
      }

      // 기본 Part 구조가 있는지 확인 (Part I, Part II, Part III 중 하나라도 있으면 초기화됨으로 간주)
      const parts = documents.filter(doc => doc.document_type === 'part');
      const defaultPartTitles = [
        "Part I: The Beginning",
        "Part II: The Journey", 
        "Part III: The Return",
        "Main Story" // SHORT_STORY용
      ];
      
      const hasDefaultParts = parts.some(part => 
        defaultPartTitles.includes(part.title)
      );

      console.log(`🏗️ [PROJECT_SETUP] Found ${parts.length} parts, has default parts: ${hasDefaultParts}`);
      
      // Part가 있거나 기본 구조체가 감지되면 초기화됨으로 간주
      const hasStructure = documents.length > 0 && (parts.length > 0 || hasDefaultParts);
      
      console.log(`✅ [PROJECT_SETUP] Project ${projectId} has existing structure: ${hasStructure}`);
      return hasStructure;
      
    } catch (error) {
      console.error(`❌ [PROJECT_SETUP] Failed to check existing structure for ${projectId}:`, error);
      
      // 오류 발생 시 안전하게 true 반환하여 중복 생성 방지
      // 실제 문서가 없다면 사용자가 수동으로 생성할 수 있음
      console.warn(`⚠️ [PROJECT_SETUP] Returning true to prevent duplicate creation due to error`);
      return true;
    }
  }

  static async initializeProjectIfNeeded(
    projectId: string,
    projectType: 'novel' | 'short_story' | 'other' = 'novel'
  ): Promise<boolean> {
    try {
      console.log(`🔧 [PROJECT_SETUP] initializeProjectIfNeeded called for ${projectId} (${projectType})`);
      
      const hasStructure = await this.hasExistingStructure(projectId);
      
      if (!hasStructure) {
        console.log(`📋 [PROJECT_SETUP] Empty project detected for ${projectId} - creating minimal structure`);
        
        // 구조체 생성 직전에 한 번 더 확인 (race condition 방지)
        const doubleCheck = await this.hasExistingStructure(projectId);
        if (doubleCheck) {
          console.log(`⚠️ [PROJECT_SETUP] Structure detected during double-check, skipping creation for ${projectId}`);
          return true;
        }
        
        // 최소 구조 생성 (Part 1 + Chapter 1)
        const result = await this.createMinimalStructure(projectId);
        
        if (result) {
          console.log(`✅ [PROJECT_SETUP] Minimal structure created successfully for ${projectId}:`, result);
          return true;
        } else {
          console.error(`❌ [PROJECT_SETUP] Failed to create minimal structure for ${projectId}`);
          return false;
        }
      }
      
      console.log(`✅ [PROJECT_SETUP] Existing structure found for ${projectId}, initialization complete`);
      return true;
    } catch (error) {
      console.error(`❌ [PROJECT_SETUP] Failed to initialize project ${projectId}:`, error);
      return false;
    }
  }
}

// 전역 초기화 상태 추적 (메모리 기반, 세션 동안 유지)
const initializationState = new Map<string, {
  status: 'pending' | 'initializing' | 'completed' | 'failed';
  timestamp: number;
}>();

// Hook for initializing project structure
export function useProjectInitialization(projectId: string, projectType?: string) {
  const [initialized, setInitialized] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;

    const stateKey = `${projectId}-${projectType || 'novel'}`;
    const currentState = initializationState.get(stateKey);
    
    // 이미 초기화 중이거나 완료된 경우 스킵
    if (currentState?.status === 'initializing') {
      console.log(`⏳ [PROJECT_INIT] Project ${projectId} is already initializing, skipping`);
      setInitializing(true);
      return;
    }
    
    if (currentState?.status === 'completed') {
      console.log(`✅ [PROJECT_INIT] Project ${projectId} already initialized, skipping`);
      setInitialized(true);
      return;
    }

    // 5분 이내에 실패한 경우 재시도 방지 (너무 빈번한 재시도 방지)
    if (currentState?.status === 'failed' && 
        Date.now() - currentState.timestamp < 5 * 60 * 1000) {
      console.log(`🚫 [PROJECT_INIT] Project ${projectId} failed recently, skipping retry`);
      setError('Project initialization failed recently. Please refresh the page to retry.');
      return;
    }

    const initializeProject = async () => {
      console.log(`🚀 [PROJECT_INIT] Starting initialization for project: ${projectId}`);
      
      // 초기화 시작 마킹
      initializationState.set(stateKey, {
        status: 'initializing',
        timestamp: Date.now()
      });
      
      setInitializing(true);
      setError(null);

      try {
        const success = await ProjectSetupManager.initializeProjectIfNeeded(
          projectId,
          projectType as any
        );

        if (success) {
          console.log(`✅ [PROJECT_INIT] Project ${projectId} initialized successfully`);
          initializationState.set(stateKey, {
            status: 'completed',
            timestamp: Date.now()
          });
          setInitialized(true);
        } else {
          console.error(`❌ [PROJECT_INIT] Project ${projectId} initialization failed`);
          initializationState.set(stateKey, {
            status: 'failed',
            timestamp: Date.now()
          });
          setError('Failed to initialize project structure');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        console.error(`❌ [PROJECT_INIT] Project ${projectId} initialization error:`, errorMessage);
        
        initializationState.set(stateKey, {
          status: 'failed',
          timestamp: Date.now()
        });
        setError(errorMessage);
      } finally {
        setInitializing(false);
      }
    };

    initializeProject();
  }, [projectId, projectType]);

  return { initialized, initializing, error };
}