import { supabase } from './supabase';

export interface ProcessingRequest {
  fileUrl: string;
  fileName: string;
  userId: string;
  jobId: string;
}

export interface ProcessingResult {
  success: boolean;
  extractedText?: string;
  chunks?: TextChunk[];
  metadata?: DocumentMetadata;
  error?: string;
}

export interface TextChunk {
  id: string;
  content: string;
  startPosition: number;
  endPosition: number;
  chunkIndex: number;
}

export interface DocumentMetadata {
  originalFileName: string;
  fileSize: number;
  extractedAt: string;
  wordCount: number;
  characterCount: number;
  estimatedPages: number;
}

export class DocumentProcessor {
  /**
   * Processes a document using the Supabase Edge Function
   */
  static async processDocument(request: ProcessingRequest): Promise<ProcessingResult> {
    try {
      const { data, error } = await supabase.functions.invoke('smart-import-preprocessor', {
        body: request,
      });

      if (error) {
        console.error('Edge function error:', error);
        return {
          success: false,
          error: error.message || 'Failed to process document'
        };
      }

      return data as ProcessingResult;
    } catch (error) {
      console.error('Document processing error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown processing error'
      };
    }
  }

  /**
   * Performs AI analysis on processed document chunks
   */
  static async analyzeDocument(request: {
    jobId: string;
    userId: string;
    textChunks: string[];
    metadata: DocumentMetadata;
  }) {
    try {
      const { data, error } = await supabase.functions.invoke('smart-import-analyzer', {
        body: {
          jobId: request.jobId,
          userId: request.userId,
          textChunks: request.textChunks,
          metadata: {
            fileName: request.metadata.originalFileName,
            wordCount: request.metadata.wordCount,
            estimatedPages: request.metadata.estimatedPages
          }
        },
      });

      if (error) {
        console.error('Analysis error:', error);
        return {
          success: false,
          error: error.message || 'Failed to analyze document'
        };
      }

      return data;
    } catch (error) {
      console.error('Document analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown analysis error'
      };
    }
  }

  /**
   * Gets the processing status of a job
   */
  static async getJobStatus(jobId: string) {
    try {
      const { data, error } = await supabase
        .from('import_jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting job status:', error);
      throw error;
    }
  }

  /**
   * Subscribes to job status updates
   */
  static subscribeToJobUpdates(jobId: string, callback: (job: any) => void) {
    return supabase
      .channel(`job_${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'import_jobs',
          filter: `id=eq.${jobId}`,
        },
        (payload) => {
          callback(payload.new);
        }
      )
      .subscribe();
  }

  /**
   * Estimates processing time based on file size
   */
  static estimateProcessingTime(fileSize: number): number {
    // Rough estimation: 1MB = ~30 seconds processing time
    const basetime = Math.max(30, (fileSize / (1024 * 1024)) * 30);
    return Math.round(basetime);
  }

  /**
   * Formats processing stage for display
   */
  static formatProcessingStage(stage: string): string {
    const stageMap: Record<string, string> = {
      'uploading': '파일 업로드 중...',
      'preprocessing': '문서 전처리 중...',
      'extracting_text': '텍스트 추출 중...',
      'cleaning_text': '텍스트 정제 중...',
      'chunking_text': '텍스트 분할 중...',
      'preprocessing_complete': '전처리 완료',
      'analyzing_structure': '구조 분석 중...',
      'analyzing_characters': '캐릭터 분석 중...',
      'analyzing_worldbuilding': '세계관 분석 중...',
      'generating_project': '프로젝트 생성 중...',
      'completed': '완료',
      'failed': '실패',
      'preprocessing_failed': '전처리 실패'
    };

    return stageMap[stage] || stage;
  }
}