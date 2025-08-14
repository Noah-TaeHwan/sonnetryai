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
          title: partData.title,
          content: '',
          document_type: 'part' as DocumentType,
          order_index: partIndex + 1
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
            order_index: chapterIndex + 1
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
      const documents = await documentService.getProjectDocuments(projectId);
      return documents.length > 0;
    } catch (error) {
      console.error('Failed to check existing structure:', error);
      return false;
    }
  }

  static async initializeProjectIfNeeded(
    projectId: string,
    projectType: 'novel' | 'short_story' | 'other' = 'novel'
  ): Promise<boolean> {
    try {
      const hasStructure = await this.hasExistingStructure(projectId);
      
      if (!hasStructure) {
        const structure = projectType === 'short_story' 
          ? DEFAULT_SHORT_STORY_STRUCTURE 
          : DEFAULT_NOVEL_STRUCTURE;
          
        return await this.createDefaultStructure(projectId, structure);
      }
      
      return true;
    } catch (error) {
      console.error('Failed to initialize project:', error);
      return false;
    }
  }
}

// Hook for initializing project structure
export function useProjectInitialization(projectId: string, projectType?: string) {
  const [initialized, setInitialized] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;

    const initializeProject = async () => {
      setInitializing(true);
      setError(null);

      try {
        const success = await ProjectSetupManager.initializeProjectIfNeeded(
          projectId,
          projectType as any
        );

        if (success) {
          setInitialized(true);
        } else {
          setError('Failed to initialize project structure');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setInitializing(false);
      }
    };

    initializeProject();
  }, [projectId, projectType]);

  return { initialized, initializing, error };
}