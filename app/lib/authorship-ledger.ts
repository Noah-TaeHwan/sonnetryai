import { supabase } from './supabase';
import type { TextSegment, AuthorshipType } from './database.types';

export interface TextSegmentData {
  documentId: string;
  startPosition: number;
  endPosition: number;
  content: string;
  authorshipType: AuthorshipType;
  aiModel?: string;
  aiPrompt?: string;
  confidenceScore?: number;
  metadata?: Record<string, any>;
}

export interface AuthorshipMetadata {
  typingSpeed?: number;
  modificationCount?: number;
  sessionId?: string;
  timestamp: Date;
  userAgent?: string;
  inputMethod?: 'keyboard' | 'paste' | 'ghost_text' | 'ai_chat';
}

export class AuthorshipLedger {
  private pendingSegments: Map<string, TextSegmentData[]> = new Map();
  private batchTimeout: NodeJS.Timeout | null = null;
  private readonly BATCH_DELAY = 1000; // 1 second batch delay

  /**
   * Track a new text segment with authorship information
   */
  async trackTextSegment(segmentData: TextSegmentData): Promise<void> {
    // Add to pending batch
    const documentId = segmentData.documentId;
    if (!this.pendingSegments.has(documentId)) {
      this.pendingSegments.set(documentId, []);
    }
    this.pendingSegments.get(documentId)!.push(segmentData);

    // Schedule batch processing
    this.scheduleBatchProcess();
  }

  /**
   * Track human-authored text (manual typing)
   */
  async trackHumanText(
    documentId: string,
    startPosition: number,
    endPosition: number,
    content: string,
    metadata?: AuthorshipMetadata
  ): Promise<void> {
    await this.trackTextSegment({
      documentId,
      startPosition,
      endPosition,
      content,
      authorshipType: 'human',
      metadata: {
        ...metadata,
        inputMethod: 'keyboard',
        timestamp: new Date()
      }
    });
  }

  /**
   * Track AI-assisted text (Ghost Text acceptance)
   */
  async trackAIAssistedText(
    documentId: string,
    startPosition: number,
    endPosition: number,
    content: string,
    aiModel: string,
    aiPrompt?: string,
    confidenceScore?: number,
    metadata?: AuthorshipMetadata
  ): Promise<void> {
    await this.trackTextSegment({
      documentId,
      startPosition,
      endPosition,
      content,
      authorshipType: 'ai_assisted',
      aiModel,
      aiPrompt,
      confidenceScore,
      metadata: {
        ...metadata,
        inputMethod: 'ghost_text',
        timestamp: new Date()
      }
    });
  }

  /**
   * Track AI-generated text (from AI chat)
   */
  async trackAIGeneratedText(
    documentId: string,
    startPosition: number,
    endPosition: number,
    content: string,
    aiModel: string,
    aiPrompt: string,
    confidenceScore?: number,
    metadata?: AuthorshipMetadata
  ): Promise<void> {
    await this.trackTextSegment({
      documentId,
      startPosition,
      endPosition,
      content,
      authorshipType: 'ai_generated',
      aiModel,
      aiPrompt,
      confidenceScore,
      metadata: {
        ...metadata,
        inputMethod: 'ai_chat',
        timestamp: new Date()
      }
    });
  }

  /**
   * Get authorship information for a document
   */
  async getDocumentAuthorship(documentId: string): Promise<TextSegment[]> {
    const { data, error } = await supabase
      .from('text_segments')
      .select('*')
      .eq('document_id', documentId)
      .order('start_position', { ascending: true });

    if (error) {
      console.error('Error fetching document authorship:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Update text segment positions after text changes
   */
  async updateSegmentPositions(
    documentId: string,
    changePosition: number,
    lengthDelta: number
  ): Promise<void> {
    // Get all segments after the change position
    const { data: segments, error } = await supabase
      .from('text_segments')
      .select('*')
      .eq('document_id', documentId)
      .gte('start_position', changePosition);

    if (error || !segments) {
      console.error('Error fetching segments for position update:', error);
      return;
    }

    // Update positions
    const updates = segments.map(segment => ({
      id: segment.id,
      start_position: segment.start_position + lengthDelta,
      end_position: segment.end_position + lengthDelta
    }));

    if (updates.length > 0) {
      const { error: updateError } = await supabase
        .from('text_segments')
        .upsert(updates);

      if (updateError) {
        console.error('Error updating segment positions:', updateError);
      }
    }
  }

  /**
   * Remove segments that are no longer valid (deleted text)
   */
  async cleanupInvalidSegments(documentId: string, documentContent: string): Promise<void> {
    const segments = await this.getDocumentAuthorship(documentId);
    const invalidSegments = segments.filter(segment => 
      segment.end_position > documentContent.length ||
      documentContent.substring(segment.start_position, segment.end_position) !== segment.content
    );

    if (invalidSegments.length > 0) {
      const { error } = await supabase
        .from('text_segments')
        .delete()
        .in('id', invalidSegments.map(s => s.id));

      if (error) {
        console.error('Error cleaning up invalid segments:', error);
      }
    }
  }

  /**
   * Get authorship statistics for a document
   */
  async getAuthorshipStats(documentId: string): Promise<{
    human: number;
    aiAssisted: number;
    aiGenerated: number;
    total: number;
  }> {
    const segments = await this.getDocumentAuthorship(documentId);
    
    const stats = {
      human: 0,
      aiAssisted: 0,
      aiGenerated: 0,
      total: 0
    };

    segments.forEach(segment => {
      const length = segment.end_position - segment.start_position;
      stats.total += length;
      
      switch (segment.authorship_type) {
        case 'human':
          stats.human += length;
          break;
        case 'ai_assisted':
          stats.aiAssisted += length;
          break;
        case 'ai_generated':
          stats.aiGenerated += length;
          break;
      }
    });

    return stats;
  }

  /**
   * Schedule batch processing of pending segments
   */
  private scheduleBatchProcess(): void {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
    }

    this.batchTimeout = setTimeout(() => {
      this.processPendingSegments();
    }, this.BATCH_DELAY);
  }

  /**
   * Process all pending segments in batch
   */
  private async processPendingSegments(): Promise<void> {
    if (this.pendingSegments.size === 0) return;

    const allSegments: any[] = [];
    
    for (const [documentId, segments] of this.pendingSegments) {
      segments.forEach(segment => {
        allSegments.push({
          document_id: segment.documentId,
          start_position: segment.startPosition,
          end_position: segment.endPosition,
          content: segment.content,
          authorship_type: segment.authorshipType,
          ai_model: segment.aiModel,
          ai_prompt: segment.aiPrompt,
          confidence_score: segment.confidenceScore,
          metadata: segment.metadata
        });
      });
    }

    if (allSegments.length > 0) {
      const { error } = await supabase
        .from('text_segments')
        .insert(allSegments);

      if (error) {
        // RLS 오류는 조용히 처리 (핵심 기능에 영향 없음)
        if (error.code === '42501' || error.message?.includes('row-level security')) {
          console.warn('📝 [AUTHORSHIP] Skipping text segments due to RLS policy:', {
            segments: allSegments.length,
            documentIds: [...new Set(allSegments.map(s => s.document_id))],
            errorCode: error.code
          });
          return; // Silent fail for RLS issues
        }
        
        // 다른 에러는 로깅
        console.error('Error inserting text segments:', error);
      }
    }

    // Clear pending segments
    this.pendingSegments.clear();
    this.batchTimeout = null;
  }

  /**
   * Force immediate processing of pending segments
   */
  async flushPendingSegments(): Promise<void> {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.batchTimeout = null;
    }
    await this.processPendingSegments();
  }
}

// Singleton instance
export const authorshipLedger = new AuthorshipLedger();