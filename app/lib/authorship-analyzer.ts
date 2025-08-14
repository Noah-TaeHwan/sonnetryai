import { supabase } from './supabase';
import type { TextSegment, Document, Project } from './database.types';

export interface AuthorshipAnalysis {
  documentId: string;
  documentTitle: string;
  projectId: string;
  projectTitle: string;
  totalCharacters: number;
  totalWords: number;
  authorshipBreakdown: {
    human: {
      characters: number;
      words: number;
      percentage: number;
      segments: number;
    };
    aiAssisted: {
      characters: number;
      words: number;
      percentage: number;
      segments: number;
      models: Record<string, number>;
    };
    aiGenerated: {
      characters: number;
      words: number;
      percentage: number;
      segments: number;
      models: Record<string, number>;
    };
  };
  timelineAnalysis: TimelineEntry[];
  chapterBreakdown: ChapterAnalysis[];
  confidenceAnalysis: ConfidenceAnalysis;
  generatedAt: Date;
}

export interface TimelineEntry {
  timestamp: Date;
  authorshipType: 'human' | 'ai_assisted' | 'ai_generated';
  characters: number;
  words: number;
  cumulativePercentages: {
    human: number;
    aiAssisted: number;
    aiGenerated: number;
  };
}

export interface ChapterAnalysis {
  chapterId: string;
  chapterTitle: string;
  totalCharacters: number;
  totalWords: number;
  authorshipBreakdown: {
    human: number;
    aiAssisted: number;
    aiGenerated: number;
  };
  dominantAuthorship: 'human' | 'ai_assisted' | 'ai_generated';
}

export interface ConfidenceAnalysis {
  averageConfidence: number;
  confidenceDistribution: {
    high: number; // 80-100%
    medium: number; // 60-79%
    low: number; // 0-59%
  };
  lowConfidenceSegments: Array<{
    segmentId: string;
    confidence: number;
    content: string;
    position: number;
  }>;
}

export interface AuthorshipReport {
  analysis: AuthorshipAnalysis;
  metadata: {
    generatedBy: string;
    generatedAt: Date;
    version: string;
    format: 'json' | 'pdf';
  };
  legalDisclaimer: string;
  exportOptions: {
    includeMetadata: boolean;
    includeTimeline: boolean;
    includeChapterBreakdown: boolean;
    includeConfidenceAnalysis: boolean;
  };
}

export class AuthorshipAnalyzer {
  /**
   * Analyze authorship for a single document
   */
  async analyzeDocument(documentId: string): Promise<AuthorshipAnalysis> {
    // Get document and project information
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select(`
        *,
        project:projects(*)
      `)
      .eq('id', documentId)
      .single();

    if (docError || !document) {
      throw new Error(`Failed to fetch document: ${docError?.message}`);
    }

    // Get all text segments for the document
    const { data: segments, error: segmentsError } = await supabase
      .from('text_segments')
      .select('*')
      .eq('document_id', documentId)
      .order('start_position', { ascending: true });

    if (segmentsError) {
      throw new Error(`Failed to fetch text segments: ${segmentsError.message}`);
    }

    const textSegments = segments || [];

    // Calculate basic statistics
    const totalCharacters = textSegments.reduce((sum, segment) => 
      sum + (segment.end_position - segment.start_position), 0);
    const totalWords = Math.round(totalCharacters / 5); // Rough word count estimation

    // Analyze authorship breakdown
    const authorshipBreakdown = this.calculateAuthorshipBreakdown(textSegments);

    // Generate timeline analysis
    const timelineAnalysis = this.generateTimelineAnalysis(textSegments);

    // Analyze confidence scores
    const confidenceAnalysis = this.analyzeConfidence(textSegments);

    // Get chapter breakdown (if document has chapters)
    const chapterBreakdown = await this.analyzeChapterBreakdown(documentId);

    return {
      documentId,
      documentTitle: document.title,
      projectId: document.project_id,
      projectTitle: (document.project as any)?.title || 'Unknown Project',
      totalCharacters,
      totalWords,
      authorshipBreakdown,
      timelineAnalysis,
      chapterBreakdown,
      confidenceAnalysis,
      generatedAt: new Date()
    };
  }

  /**
   * Analyze authorship for an entire project
   */
  async analyzeProject(projectId: string): Promise<AuthorshipAnalysis[]> {
    // Get all documents in the project
    const { data: documents, error } = await supabase
      .from('documents')
      .select('id')
      .eq('project_id', projectId)
      .eq('document_type', 'chapter'); // Only analyze chapters

    if (error) {
      throw new Error(`Failed to fetch project documents: ${error.message}`);
    }

    // Analyze each document
    const analyses = await Promise.all(
      (documents || []).map(doc => this.analyzeDocument(doc.id))
    );

    return analyses;
  }

  /**
   * Generate a comprehensive authorship report
   */
  async generateReport(
    documentId: string,
    options: Partial<AuthorshipReport['exportOptions']> = {}
  ): Promise<AuthorshipReport> {
    const analysis = await this.analyzeDocument(documentId);

    const exportOptions = {
      includeMetadata: true,
      includeTimeline: true,
      includeChapterBreakdown: true,
      includeConfidenceAnalysis: true,
      ...options
    };

    return {
      analysis,
      metadata: {
        generatedBy: 'SonnetryAI Authorship Analyzer v1.0',
        generatedAt: new Date(),
        version: '1.0.0',
        format: 'json'
      },
      legalDisclaimer: `This report provides transparency about AI assistance in the creation of this document. All creative content remains the intellectual property of the author. This analysis is provided for informational purposes and should not be considered as legal advice regarding copyright or intellectual property rights.`,
      exportOptions
    };
  }

  /**
   * Calculate authorship breakdown from segments
   */
  private calculateAuthorshipBreakdown(segments: TextSegment[]) {
    const breakdown = {
      human: { characters: 0, words: 0, percentage: 0, segments: 0 },
      aiAssisted: { characters: 0, words: 0, percentage: 0, segments: 0, models: {} as Record<string, number> },
      aiGenerated: { characters: 0, words: 0, percentage: 0, segments: 0, models: {} as Record<string, number> }
    };

    let totalCharacters = 0;

    segments.forEach(segment => {
      const characters = segment.end_position - segment.start_position;
      const words = Math.round(characters / 5);
      totalCharacters += characters;

      switch (segment.authorship_type) {
        case 'human':
          breakdown.human.characters += characters;
          breakdown.human.words += words;
          breakdown.human.segments += 1;
          break;
        case 'ai_assisted':
          breakdown.aiAssisted.characters += characters;
          breakdown.aiAssisted.words += words;
          breakdown.aiAssisted.segments += 1;
          if (segment.ai_model) {
            breakdown.aiAssisted.models[segment.ai_model] = 
              (breakdown.aiAssisted.models[segment.ai_model] || 0) + characters;
          }
          break;
        case 'ai_generated':
          breakdown.aiGenerated.characters += characters;
          breakdown.aiGenerated.words += words;
          breakdown.aiGenerated.segments += 1;
          if (segment.ai_model) {
            breakdown.aiGenerated.models[segment.ai_model] = 
              (breakdown.aiGenerated.models[segment.ai_model] || 0) + characters;
          }
          break;
      }
    });

    // Calculate percentages
    if (totalCharacters > 0) {
      breakdown.human.percentage = Math.round((breakdown.human.characters / totalCharacters) * 100);
      breakdown.aiAssisted.percentage = Math.round((breakdown.aiAssisted.characters / totalCharacters) * 100);
      breakdown.aiGenerated.percentage = Math.round((breakdown.aiGenerated.characters / totalCharacters) * 100);
    }

    return breakdown;
  }

  /**
   * Generate timeline analysis
   */
  private generateTimelineAnalysis(segments: TextSegment[]): TimelineEntry[] {
    // Sort segments by creation time
    const sortedSegments = [...segments].sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    const timeline: TimelineEntry[] = [];
    let cumulativeStats = { human: 0, aiAssisted: 0, aiGenerated: 0, total: 0 };

    sortedSegments.forEach(segment => {
      const characters = segment.end_position - segment.start_position;
      const words = Math.round(characters / 5);

      // Update cumulative stats
      cumulativeStats.total += characters;
      switch (segment.authorship_type) {
        case 'human':
          cumulativeStats.human += characters;
          break;
        case 'ai_assisted':
          cumulativeStats.aiAssisted += characters;
          break;
        case 'ai_generated':
          cumulativeStats.aiGenerated += characters;
          break;
      }

      // Calculate cumulative percentages
      const cumulativePercentages = {
        human: cumulativeStats.total > 0 ? Math.round((cumulativeStats.human / cumulativeStats.total) * 100) : 0,
        aiAssisted: cumulativeStats.total > 0 ? Math.round((cumulativeStats.aiAssisted / cumulativeStats.total) * 100) : 0,
        aiGenerated: cumulativeStats.total > 0 ? Math.round((cumulativeStats.aiGenerated / cumulativeStats.total) * 100) : 0
      };

      timeline.push({
        timestamp: new Date(segment.created_at),
        authorshipType: segment.authorship_type,
        characters,
        words,
        cumulativePercentages
      });
    });

    return timeline;
  }

  /**
   * Analyze confidence scores
   */
  private analyzeConfidence(segments: TextSegment[]): ConfidenceAnalysis {
    const aiSegments = segments.filter(s => 
      (s.authorship_type === 'ai_assisted' || s.authorship_type === 'ai_generated') && 
      s.confidence_score !== null
    );

    if (aiSegments.length === 0) {
      return {
        averageConfidence: 0,
        confidenceDistribution: { high: 0, medium: 0, low: 0 },
        lowConfidenceSegments: []
      };
    }

    // Calculate average confidence
    const totalConfidence = aiSegments.reduce((sum, segment) => sum + (segment.confidence_score || 0), 0);
    const averageConfidence = totalConfidence / aiSegments.length;

    // Calculate distribution
    const distribution = { high: 0, medium: 0, low: 0 };
    const lowConfidenceSegments: ConfidenceAnalysis['lowConfidenceSegments'] = [];

    aiSegments.forEach(segment => {
      const confidence = segment.confidence_score || 0;
      
      if (confidence >= 0.8) {
        distribution.high += 1;
      } else if (confidence >= 0.6) {
        distribution.medium += 1;
      } else {
        distribution.low += 1;
        
        // Add to low confidence segments
        if (lowConfidenceSegments.length < 10) { // Limit to top 10
          lowConfidenceSegments.push({
            segmentId: segment.id,
            confidence,
            content: segment.content.substring(0, 100) + (segment.content.length > 100 ? '...' : ''),
            position: segment.start_position
          });
        }
      }
    });

    // Sort low confidence segments by confidence score
    lowConfidenceSegments.sort((a, b) => a.confidence - b.confidence);

    return {
      averageConfidence: Math.round(averageConfidence * 100) / 100,
      confidenceDistribution: distribution,
      lowConfidenceSegments
    };
  }

  /**
   * Analyze chapter-level authorship breakdown
   */
  private async analyzeChapterBreakdown(documentId: string): Promise<ChapterAnalysis[]> {
    // For now, return empty array - this would be implemented based on document structure
    // In a full implementation, this would analyze each chapter separately
    return [];
  }

  /**
   * Export report to JSON
   */
  exportToJSON(report: AuthorshipReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Generate legal documentation
   */
  generateLegalDocumentation(analysis: AuthorshipAnalysis): string {
    const { authorshipBreakdown, documentTitle, generatedAt } = analysis;
    
    return `
AUTHORSHIP DECLARATION

Document: ${documentTitle}
Generated: ${generatedAt.toISOString()}

This document certifies the following authorship breakdown:

1. HUMAN-AUTHORED CONTENT: ${authorshipBreakdown.human.percentage}%
   - Total characters: ${authorshipBreakdown.human.characters.toLocaleString()}
   - Estimated words: ${authorshipBreakdown.human.words.toLocaleString()}
   - Number of segments: ${authorshipBreakdown.human.segments}

2. AI-ASSISTED CONTENT: ${authorshipBreakdown.aiAssisted.percentage}%
   - Total characters: ${authorshipBreakdown.aiAssisted.characters.toLocaleString()}
   - Estimated words: ${authorshipBreakdown.aiAssisted.words.toLocaleString()}
   - Number of segments: ${authorshipBreakdown.aiAssisted.segments}
   - AI Models used: ${Object.keys(authorshipBreakdown.aiAssisted.models).join(', ') || 'None'}

3. AI-GENERATED CONTENT: ${authorshipBreakdown.aiGenerated.percentage}%
   - Total characters: ${authorshipBreakdown.aiGenerated.characters.toLocaleString()}
   - Estimated words: ${authorshipBreakdown.aiGenerated.words.toLocaleString()}
   - Number of segments: ${authorshipBreakdown.aiGenerated.segments}
   - AI Models used: ${Object.keys(authorshipBreakdown.aiGenerated.models).join(', ') || 'None'}

LEGAL DISCLAIMER:
This analysis is provided for transparency and documentation purposes. The author retains full copyright and intellectual property rights to all creative content, regardless of the level of AI assistance used in its creation. AI assistance was used as a tool to enhance the author's creative process and does not constitute co-authorship or shared ownership of the work.

Generated by SonnetryAI Authorship Analyzer v1.0
    `.trim();
  }
}

// Singleton instance
export const authorshipAnalyzer = new AuthorshipAnalyzer();