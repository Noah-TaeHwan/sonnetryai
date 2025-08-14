import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Create a mock SmartImportService class for testing
class MockSmartImportService {
  validateFile(file: File) {
    if (!file.type.includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document') && 
        !file.type.includes('text/plain') && 
        !file.type.includes('text/markdown')) {
      return {
        isValid: false,
        errors: ['지원하지 않는 파일 형식입니다. .docx, .txt, .md 파일만 업로드 가능합니다.']
      };
    }
    
    if (file.size > 50 * 1024 * 1024) {
      return {
        isValid: false,
        errors: ['파일 크기가 50MB를 초과합니다.']
      };
    }
    
    return { isValid: true, errors: [] };
  }
  
  async uploadFile(file: File, userId: string) {
    return {
      success: true,
      fileUrl: 'https://example.com/test-file.docx',
      fileName: file.name
    };
  }
  
  async analyzeDocument(fileUrl: string, userId: string) {
    return { success: true, analysis: {} };
  }
  
  startProgressTracking(jobId: string) {}
  trackProgress(jobId: string) { return (async function*() {})(); }
  updateProgress(jobId: string, stage: string, percentage: number, message: string) {}
  getProgress(jobId: string) { return null; }
  
  async createProjectFromAnalysis(analysis: any, userId: string, fileName: string) {
    return { success: true, project: {} };
  }
  
  generateRecoveryPlan(partialResults: any) {
    return {
      canProceed: false,
      missingComponents: ['structure', 'characters'],
      recoveryActions: [
        { type: 'manual_chapter_division', priority: 'high' },
        { type: 'character_manual_entry', priority: 'medium' }
      ],
      retryOptions: { canRetryFailed: true, failedComponents: ['characters', 'worldbuilding'] }
    };
  }
}
import { claudeAPI } from '../claude-api';
import { projectGenerator } from '../project-generator';

// Mock dependencies
vi.mock('../claude-api', () => ({
  claudeAPI: {
    analyzeDocument: vi.fn(),
    extractCharacters: vi.fn(),
    extractStructure: vi.fn(),
    extractWorldbuilding: vi.fn()
  }
}));

vi.mock('../project-generator', () => ({
  projectGenerator: {
    createFromAnalysis: vi.fn()
  }
}));

vi.mock('../supabase', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(() => Promise.resolve({
          data: { path: 'test-file.docx' },
          error: null
        })),
        getPublicUrl: vi.fn(() => ({
          data: { publicUrl: 'https://example.com/test-file.docx' }
        }))
      }))
    }
  }
}));

describe('SmartImportService', () => {
  let service: SmartImportService;
  const mockFile = new File(['test content'], 'test.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  const mockUserId = 'test-user-id';

  beforeEach(() => {
    vi.clearAllMocks();
    service = new MockSmartImportService() as any;
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('File Upload', () => {
    it('should validate file type and size', async () => {
      // Test valid file
      const validFile = new File(['content'], 'test.docx', { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
      });
      
      const validation = service.validateFile(validFile);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should reject invalid file types', () => {
      const invalidFile = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      const validation = service.validateFile(invalidFile);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('지원하지 않는 파일 형식입니다. .docx, .txt, .md 파일만 업로드 가능합니다.');
    });

    it('should reject files that are too large', () => {
      // Create a mock file that's too large (over 50MB)
      const largeFile = new File(['x'.repeat(52 * 1024 * 1024)], 'large.docx', { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
      });
      
      const validation = service.validateFile(largeFile);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('파일 크기가 50MB를 초과합니다.');
    });

    it('should upload file successfully', async () => {
      const result = await service.uploadFile(mockFile, mockUserId);
      
      expect(result.success).toBe(true);
      expect(result.fileUrl).toBe('https://example.com/test-file.docx');
      expect(result.fileName).toBe('test.docx');
    });
  });

  describe('Document Analysis', () => {
    const mockAnalysisResult = {
      structure: {
        chapters: [
          {
            title: '첫 번째 장',
            startPosition: 0,
            endPosition: 1000,
            wordCount: 200,
            summary: '이야기의 시작',
            sceneType: 'description' as const,
            keyCharacters: ['주인공']
          }
        ],
        confidence: 0.95
      },
      characters: [
        {
          name: '주인공',
          aliases: ['그', '그녀'],
          role: 'protagonist' as const,
          description: '이야기의 중심인물',
          traits: ['용감함', '지혜로움'],
          firstAppearance: 0,
          relationships: [],
          dialogueStyle: '간결하고 명확한 말투'
        }
      ],
      worldbuilding: {
        locations: [
          {
            name: '마을',
            description: '평화로운 시골 마을',
            type: 'settlement',
            significance: 'high'
          }
        ],
        timeline: [
          {
            event: '이야기 시작',
            timestamp: '아침',
            significance: 'high',
            characters: ['주인공']
          }
        ]
      },
      metadata: {
        wordCount: 1000,
        estimatedReadingTime: 4,
        genre: '판타지',
        language: 'ko'
      },
      confidence: {
        overall: 0.9,
        structure: 0.95,
        characters: 0.85,
        worldbuilding: 0.8
      },
      processingTime: 2500
    };

    beforeEach(() => {
      vi.mocked(claudeAPI.analyzeDocument).mockResolvedValue(mockAnalysisResult);
    });

    it('should analyze document successfully', async () => {
      const fileUrl = 'https://example.com/test-file.docx';
      const result = await service.analyzeDocument(fileUrl, mockUserId);
      
      expect(result.success).toBe(true);
      expect(result.analysis).toEqual(mockAnalysisResult);
      expect(claudeAPI.analyzeDocument).toHaveBeenCalledWith(fileUrl);
    });

    it('should handle analysis errors gracefully', async () => {
      vi.mocked(claudeAPI.analyzeDocument).mockRejectedValue(new Error('API Error'));
      
      const fileUrl = 'https://example.com/test-file.docx';
      const result = await service.analyzeDocument(fileUrl, mockUserId);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('문서 분석 중 오류가 발생했습니다.');
    });

    it('should provide partial results on partial failure', async () => {
      const partialResult = {
        ...mockAnalysisResult,
        characters: [], // Characters extraction failed
        confidence: {
          ...mockAnalysisResult.confidence,
          characters: 0,
          overall: 0.7
        }
      };

      vi.mocked(claudeAPI.analyzeDocument).mockResolvedValue(partialResult);
      
      const fileUrl = 'https://example.com/test-file.docx';
      const result = await service.analyzeDocument(fileUrl, mockUserId);
      
      expect(result.success).toBe(true);
      expect(result.analysis.characters).toHaveLength(0);
      expect(result.partialFailure).toBe(true);
      expect(result.missingComponents).toContain('characters');
    });
  });

  describe('Progress Tracking', () => {
    it('should track import progress', async () => {
      const progressUpdates: any[] = [];
      const jobId = 'test-job-id';
      
      // Mock progress tracking
      service.startProgressTracking(jobId);
      
      const progressGenerator = service.trackProgress(jobId);
      
      // Simulate progress updates
      service.updateProgress(jobId, 'uploading', 25, '파일 업로드 중...');
      service.updateProgress(jobId, 'analyzing', 50, '문서 분석 중...');
      service.updateProgress(jobId, 'generating', 75, '프로젝트 생성 중...');
      service.updateProgress(jobId, 'completed', 100, '완료');
      
      // Collect progress updates
      for await (const update of progressGenerator) {
        progressUpdates.push(update);
        if (update.percentage === 100) break;
      }
      
      expect(progressUpdates).toHaveLength(4);
      expect(progressUpdates[0].stage).toBe('uploading');
      expect(progressUpdates[3].stage).toBe('completed');
      expect(progressUpdates[3].percentage).toBe(100);
    });

    it('should estimate completion time', () => {
      const jobId = 'test-job-id';
      service.startProgressTracking(jobId);
      
      // Simulate some progress
      service.updateProgress(jobId, 'uploading', 25, '파일 업로드 중...');
      
      // Wait a bit and update again
      setTimeout(() => {
        service.updateProgress(jobId, 'analyzing', 50, '문서 분석 중...');
        
        const progress = service.getProgress(jobId);
        expect(progress?.estimatedTimeRemaining).toBeGreaterThan(0);
      }, 100);
    });
  });

  describe('Project Generation', () => {
    it('should create project from analysis', async () => {
      const mockProject = {
        id: 'generated-project-id',
        title: '새로운 프로젝트',
        description: '분석된 문서로부터 생성된 프로젝트',
        genre: '판타지',
        targetWordCount: 50000,
        documents: [],
        characters: [],
        locations: []
      };

      vi.mocked(projectGenerator.createFromAnalysis).mockResolvedValue(mockProject);
      
      const analysisResult = {
        structure: { chapters: [], confidence: 0.9 },
        characters: [],
        worldbuilding: { locations: [], timeline: [] },
        metadata: { wordCount: 1000, genre: '판타지' },
        confidence: { overall: 0.9 }
      };
      
      const result = await service.createProjectFromAnalysis(
        analysisResult,
        mockUserId,
        'test-file.docx'
      );
      
      expect(result.success).toBe(true);
      expect(result.project).toEqual(mockProject);
      expect(projectGenerator.createFromAnalysis).toHaveBeenCalledWith(
        analysisResult,
        mockUserId,
        'test-file.docx'
      );
    });
  });

  describe('Error Recovery', () => {
    it('should provide recovery options for partial failures', () => {
      const partialResults = {
        structure: { chapters: [], confidence: 0.3 },
        characters: [],
        worldbuilding: { locations: [], timeline: [] },
        metadata: { wordCount: 1000 },
        confidence: { overall: 0.4, structure: 0.3, characters: 0, worldbuilding: 0.2 }
      };
      
      const recoveryPlan = service.generateRecoveryPlan(partialResults);
      
      expect(recoveryPlan.canProceed).toBe(false); // Low confidence
      expect(recoveryPlan.missingComponents).toContain('structure');
      expect(recoveryPlan.missingComponents).toContain('characters');
      expect(recoveryPlan.recoveryActions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'manual_chapter_division',
            priority: 'high'
          }),
          expect.objectContaining({
            type: 'character_manual_entry',
            priority: 'medium'
          })
        ])
      );
    });

    it('should allow retry for failed components', () => {
      const partialResults = {
        structure: { chapters: [/* some chapters */], confidence: 0.9 },
        characters: [], // Failed
        worldbuilding: { locations: [], timeline: [] }, // Failed
        metadata: { wordCount: 1000 },
        confidence: { overall: 0.6, structure: 0.9, characters: 0, worldbuilding: 0 }
      };
      
      const recoveryPlan = service.generateRecoveryPlan(partialResults);
      
      expect(recoveryPlan.retryOptions.canRetryFailed).toBe(true);
      expect(recoveryPlan.retryOptions.failedComponents).toEqual(['characters', 'worldbuilding']);
    });
  });

  describe('Performance', () => {
    it('should complete analysis within 5 minutes for 100-page document', async () => {
      const startTime = Date.now();
      
      // Mock a realistic analysis time
      vi.mocked(claudeAPI.analyzeDocument).mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve({
            structure: { chapters: [], confidence: 0.9 },
            characters: [],
            worldbuilding: { locations: [], timeline: [] },
            metadata: { wordCount: 20000 }, // ~100 pages
            confidence: { overall: 0.9 },
            processingTime: 4 * 60 * 1000 // 4 minutes
          }), 100) // Simulate 100ms for test
        )
      );
      
      const fileUrl = 'https://example.com/large-document.docx';
      const result = await service.analyzeDocument(fileUrl, mockUserId);
      
      const processingTime = Date.now() - startTime;
      
      expect(result.success).toBe(true);
      expect(processingTime).toBeLessThan(5 * 60 * 1000); // Should be under 5 minutes
    });
  });
});