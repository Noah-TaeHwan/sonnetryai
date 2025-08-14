import { supabase } from './supabase';
import type { Database } from './database.types';

export interface ProjectGenerationRequest {
  userId: string;
  analysisResult: any;
  originalFileName: string;
  importJobId: string;
}

export interface ProjectGenerationResult {
  success: boolean;
  projectId?: string;
  error?: string;
}

export class ProjectGenerator {
  /**
   * Generates a complete project from Smart Import analysis results
   */
  static async generateProject(request: ProjectGenerationRequest): Promise<ProjectGenerationResult> {
    try {
      const { userId, analysisResult, originalFileName, importJobId } = request;

      // Extract project metadata from analysis
      const projectTitle = this.generateProjectTitle(originalFileName, analysisResult);
      const projectGenre = this.mapGenreToEnum(analysisResult.styleAnalysis?.genre);
      const projectType = this.determineProjectType(analysisResult);

      // Create the main project
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .insert({
          user_id: userId,
          title: projectTitle,
          description: this.generateProjectDescription(analysisResult),
          project_type: projectType,
          genre: projectGenre,
          target_word_count: this.estimateTargetWordCount(analysisResult),
          current_word_count: analysisResult.preprocessingResult?.metadata?.wordCount || 0,
          status: 'active',
          metadata: {
            importedFrom: originalFileName,
            importJobId: importJobId,
            analysisConfidence: this.calculateOverallConfidence(analysisResult),
            createdViaSmartImport: true
          },
          worldbuilding: this.generateWorldbuildingData(analysisResult)
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Generate documents from structure analysis
      await this.generateDocuments(project.id, analysisResult);

      // Generate characters
      await this.generateCharacters(project.id, analysisResult);

      // Generate locations
      await this.generateLocations(project.id, analysisResult);

      // Update import job with project reference
      await supabase
        .from('import_jobs')
        .update({ project_id: project.id })
        .eq('id', importJobId);

      return {
        success: true,
        projectId: project.id
      };

    } catch (error) {
      console.error('Project generation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown project generation error'
      };
    }
  }

  /**
   * Generates a project title from the original filename and analysis
   */
  private static generateProjectTitle(fileName: string, analysisResult: any): string {
    // Remove file extension and clean up filename
    const baseName = fileName.replace(/\.(docx|txt|md)$/i, '');
    const cleanName = baseName.replace(/[_-]/g, ' ').trim();

    // If we have a meaningful title from structure analysis, use that
    if (analysisResult.structureAnalysis?.chapters?.length > 0) {
      const firstChapter = analysisResult.structureAnalysis.chapters[0];
      if (firstChapter.title && firstChapter.title !== '챕터 1' && firstChapter.title !== 'Chapter 1') {
        return firstChapter.title;
      }
    }

    // Otherwise use cleaned filename
    return cleanName || '가져온 프로젝트';
  }

  /**
   * Maps analysis genre to database enum
   */
  private static mapGenreToEnum(genre: string): Database['public']['Enums']['project_genre'] {
    const genreMap: Record<string, Database['public']['Enums']['project_genre']> = {
      'Fantasy': 'fantasy',
      'Romance': 'romance',
      'Mystery': 'mystery',
      'Thriller': 'thriller',
      'Sci-Fi': 'sci_fi',
      'Science Fiction': 'sci_fi',
      'Horror': 'horror',
      'Historical': 'historical',
      'Contemporary': 'contemporary',
      'Young Adult': 'young_adult',
      'Literary': 'literary',
      'Adventure': 'adventure',
      'Comedy': 'comedy',
      'Drama': 'drama',
      'Action': 'action'
    };

    return genreMap[genre] || 'other';
  }

  /**
   * Determines project type from analysis
   */
  private static determineProjectType(analysisResult: any): Database['public']['Enums']['project_type'] {
    const wordCount = analysisResult.preprocessingResult?.metadata?.wordCount || 0;
    const chapterCount = analysisResult.structureAnalysis?.chapters?.length || 0;

    // Determine based on length and structure
    if (wordCount < 10000) {
      return 'short_story';
    } else if (chapterCount > 20 || wordCount > 80000) {
      return 'novel';
    } else {
      return 'novel'; // Default to novel
    }
  }

  /**
   * Generates project description from analysis
   */
  private static generateProjectDescription(analysisResult: any): string {
    const parts = [];

    if (analysisResult.styleAnalysis?.genre) {
      parts.push(`${analysisResult.styleAnalysis.genre} 장르`);
    }

    if (analysisResult.characterAnalysis?.characters?.length > 0) {
      const mainCharacters = analysisResult.characterAnalysis.characters
        .filter((char: any) => char.role === 'protagonist' || char.role === 'antagonist')
        .map((char: any) => char.name);
      
      if (mainCharacters.length > 0) {
        parts.push(`주인공: ${mainCharacters.join(', ')}`);
      }
    }

    if (analysisResult.preprocessingResult?.metadata?.wordCount) {
      parts.push(`${analysisResult.preprocessingResult.metadata.wordCount.toLocaleString()}단어`);
    }

    return parts.length > 0 
      ? `Smart Import로 가져온 작품입니다. ${parts.join(' • ')}`
      : 'Smart Import로 가져온 작품입니다.';
  }

  /**
   * Estimates target word count based on current content
   */
  private static estimateTargetWordCount(analysisResult: any): number {
    const currentWordCount = analysisResult.preprocessingResult?.metadata?.wordCount || 0;
    
    // If it's already substantial, set target slightly higher
    if (currentWordCount > 50000) {
      return Math.ceil(currentWordCount * 1.2 / 10000) * 10000; // Round to nearest 10k
    } else if (currentWordCount > 20000) {
      return 50000; // Standard novel length
    } else {
      return 30000; // Novella length
    }
  }

  /**
   * Calculates overall confidence from all analysis results
   */
  private static calculateOverallConfidence(analysisResult: any): number {
    const confidences = [
      analysisResult.structureAnalysis?.confidence || 0,
      analysisResult.characterAnalysis?.confidence || 0,
      analysisResult.worldbuildingAnalysis?.confidence || 0,
      analysisResult.styleAnalysis?.confidence || 0
    ].filter(c => c > 0);

    return confidences.length > 0 
      ? confidences.reduce((sum, conf) => sum + conf, 0) / confidences.length
      : 0.5;
  }

  /**
   * Generates worldbuilding data structure
   */
  private static generateWorldbuildingData(analysisResult: any): any {
    return {
      genre: analysisResult.styleAnalysis?.genre || 'Unknown',
      setting: {
        timeframe: analysisResult.worldbuildingAnalysis?.timeline || [],
        locations: analysisResult.worldbuildingAnalysis?.locations || []
      },
      themes: [],
      magicSystem: analysisResult.worldbuildingAnalysis?.worldElements?.filter((el: any) => el.type === 'magic_system') || [],
      technology: analysisResult.worldbuildingAnalysis?.worldElements?.filter((el: any) => el.type === 'technology') || [],
      culture: analysisResult.worldbuildingAnalysis?.worldElements?.filter((el: any) => el.type === 'culture') || [],
      importMetadata: {
        analysisDate: new Date().toISOString(),
        confidence: this.calculateOverallConfidence(analysisResult)
      }
    };
  }

  /**
   * Generates documents from structure analysis
   */
  private static async generateDocuments(projectId: string, analysisResult: any) {
    const chapters = analysisResult.structureAnalysis?.chapters || [];
    
    if (chapters.length === 0) {
      // Create a single document with all content
      await supabase
        .from('documents')
        .insert({
          project_id: projectId,
          title: '가져온 내용',
          content: analysisResult.preprocessingResult?.extractedText || '',
          document_type: 'chapter',
          order_index: 0,
          word_count: analysisResult.preprocessingResult?.metadata?.wordCount || 0,
          metadata: {
            importedContent: true,
            originalStructure: 'single_document'
          }
        });
    } else {
      // Create documents for each chapter
      for (let i = 0; i < chapters.length; i++) {
        const chapter = chapters[i];
        
        await supabase
          .from('documents')
          .insert({
            project_id: projectId,
            title: chapter.title || `챕터 ${i + 1}`,
            content: chapter.summary || '', // In a real implementation, extract actual content
            document_type: 'chapter',
            order_index: i,
            word_count: chapter.wordCount || 0,
            metadata: {
              importedContent: true,
              originalPosition: {
                start: chapter.startPosition,
                end: chapter.endPosition
              },
              sceneType: chapter.sceneType,
              keyCharacters: chapter.keyCharacters || []
            }
          });
      }
    }
  }

  /**
   * Generates characters from character analysis
   */
  private static async generateCharacters(projectId: string, analysisResult: any) {
    const characters = analysisResult.characterAnalysis?.characters || [];
    
    for (const character of characters) {
      await supabase
        .from('characters')
        .insert({
          project_id: projectId,
          name: character.name,
          aliases: character.aliases || [],
          role: character.role || 'supporting',
          description: character.description || '',
          traits: character.traits || [],
          dialogue_style: character.dialogueStyle || '',
          first_appearance_position: character.firstAppearance || 0,
          mention_count: 1, // Will be updated later with actual mentions
          metadata: {
            importedFromAnalysis: true,
            analysisConfidence: analysisResult.characterAnalysis?.confidence || 0.5,
            relationships: character.relationships || []
          }
        });
    }
  }

  /**
   * Generates locations from worldbuilding analysis
   */
  private static async generateLocations(projectId: string, analysisResult: any) {
    const locations = analysisResult.worldbuildingAnalysis?.locations || [];
    
    for (const location of locations) {
      await supabase
        .from('locations')
        .insert({
          project_id: projectId,
          name: location.name,
          description: location.description || '',
          location_type: location.locationType || 'place',
          first_appearance_position: location.firstAppearance || 0,
          mention_count: 1, // Will be updated later with actual mentions
          metadata: {
            importedFromAnalysis: true,
            analysisConfidence: analysisResult.worldbuildingAnalysis?.confidence || 0.5,
            importance: location.importance || 'minor'
          }
        });
    }
  }
}