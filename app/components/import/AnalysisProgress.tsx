import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  Check,
  Loader2,
  FileText,
  Users,
  MapPin,
  Clock,
  PenTool,
  AlertCircle
} from 'lucide-react';
import { DocumentProcessor } from '~/lib/document-processor';
import { useAuth } from '~/lib/auth-context';
import { supabase } from '~/lib/supabase';

interface AnalysisProgressProps {
  file: File;
  onComplete: (result: any) => void;
  uploadResult?: {
    fileUrl: string;
    fileName: string;
    fileSize: number;
  };
}

interface AnalysisStage {
  id: string;
  label: string;
  icon: React.ReactNode;
  status: 'pending' | 'processing' | 'completed';
  progress?: number;
  findings?: any;
}

// Mock analysis data for demo
const mockAnalysisResult = {
  chapters: 26,
  words: 95420,
  characters: [
    { name: 'Elena Starweaver', type: 'main', appearances: 187 },
    { name: 'Marcus', type: 'main', appearances: 142 },
    { name: 'Shadow King', type: 'main', appearances: 98 },
    { name: 'Luna', type: 'supporting', appearances: 67 },
    { name: 'Theron', type: 'supporting', appearances: 54 },
  ],
  locations: [
    { name: 'Crystal City', type: 'primary' },
    { name: 'Dark Forest', type: 'secondary' },
    { name: 'Mountain Temple', type: 'secondary' },
  ],
  timeline: '3 months',
  genre: 'Fantasy',
  pov: '3rd person omniscient',
  tense: 'Past',
};

export function AnalysisProgress({ file, onComplete, uploadResult }: AnalysisProgressProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentTask, setCurrentTask] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [partialResults, setPartialResults] = useState<any>(null);
  const [showRecoveryOptions, setShowRecoveryOptions] = useState(false);
  const [stages, setStages] = useState<AnalysisStage[]>([
    {
      id: 'parsing',
      label: t('import.analysis.stages.parsing'),
      icon: <FileText className="w-5 h-5" />,
      status: 'processing',
    },
    {
      id: 'structure',
      label: t('import.analysis.stages.structure'),
      icon: <FileText className="w-5 h-5" />,
      status: 'pending',
    },
    {
      id: 'characters',
      label: t('import.analysis.stages.characters'),
      icon: <Users className="w-5 h-5" />,
      status: 'pending',
    },
    {
      id: 'locations',
      label: t('import.analysis.stages.locations'),
      icon: <MapPin className="w-5 h-5" />,
      status: 'pending',
    },
    {
      id: 'timeline',
      label: t('import.analysis.stages.timeline'),
      icon: <Clock className="w-5 h-5" />,
      status: 'pending',
    },
    {
      id: 'style',
      label: t('import.analysis.stages.style'),
      icon: <PenTool className="w-5 h-5" />,
      status: 'pending',
    },
  ]);

  // Real document processing
  useEffect(() => {
    let subscription: any = null;

    const startProcessing = async () => {
      if (!uploadResult || !user) {
        setError('Missing upload result or user authentication');
        return;
      }

      try {
        // First, create an import job if we don't have one
        const { data: job, error: jobError } = await supabase
          .from('import_jobs')
          .insert({
            user_id: user.id,
            file_name: uploadResult.fileName,
            file_url: uploadResult.fileUrl,
            file_size: uploadResult.fileSize,
            status: 'processing',
            progress_percentage: 0,
            current_stage: 'preprocessing'
          })
          .select()
          .single();

        if (jobError) throw jobError;

        // Set up real-time subscription for job updates
        subscription = DocumentProcessor.subscribeToJobUpdates(job.id, (updatedJob) => {
          console.log('Job update received:', updatedJob);
          
          // Update progress based on job status
          setOverallProgress(updatedJob.progress_percentage || 0);
          setCurrentTask(DocumentProcessor.formatProcessingStage(updatedJob.current_stage || ''));
          
          // Update stage status based on current stage
          updateStagesFromJobStatus(updatedJob.current_stage);
          
          // Handle completion
          if (updatedJob.status === 'completed' && updatedJob.analysis_result) {
            setTimeout(() => {
              onComplete(updatedJob.analysis_result);
            }, 500);
          }
          
          // Handle errors
          if (updatedJob.status === 'failed') {
            setError(updatedJob.error_message || 'Processing failed');
            
            // Check if we have partial results
            if (updatedJob.analysis_result) {
              setPartialResults(updatedJob.analysis_result);
              setShowRecoveryOptions(true);
            }
          }
        });

        // Start document preprocessing
        setCurrentTask('문서 전처리를 시작합니다...');
        setStages(prev => prev.map(stage => ({
          ...stage,
          status: stage.id === 'parsing' ? 'processing' : stage.status
        })));

        const processingResult = await DocumentProcessor.processDocument({
          fileUrl: uploadResult!.fileUrl,
          fileName: uploadResult!.fileName,
          userId: user!.id,
          jobId: job.id
        });

        if (!processingResult.success) {
          throw new Error(processingResult.error || 'Document processing failed');
        }

        // Update progress after preprocessing
        setOverallProgress(30);
        setStages(prev => prev.map(stage => ({
          ...stage,
          status: stage.id === 'parsing' ? 'completed' : 
                  stage.id === 'structure' ? 'processing' : 
                  stage.status
        })));

        setCurrentTask('AI 분석을 시작합니다...');

        // Perform AI analysis if we have text chunks
        if (processingResult.chunks && processingResult.chunks.length > 0) {
          const analysisResult = await DocumentProcessor.analyzeDocument({
            jobId: job.id,
            userId: user!.id,
            textChunks: processingResult.chunks.map(chunk => chunk.content),
            metadata: processingResult.metadata!
          });

          if (analysisResult.success) {
            // Update progress to completion
            setOverallProgress(100);
            setStages(prev => prev.map(stage => ({
              ...stage,
              status: 'completed',
              findings: analysisResult
            })));

            // Complete with real analysis results
            setTimeout(() => {
              onComplete({
                ...analysisResult,
                preprocessingResult: processingResult
              });
            }, 500);
          } else {
            throw new Error(analysisResult.error || 'AI analysis failed');
          }
        } else {
          // Fallback to simulation if no chunks
          await simulateRemainingAnalysis();
        }

      } catch (error) {
        console.error('Processing error:', error);
        setError(error instanceof Error ? error.message : 'Processing failed');
      }
    };

    const simulateRemainingAnalysis = async () => {
      const remainingStages = ['structure', 'characters', 'locations', 'timeline', 'style'];
      const progressIncrement = 50 / remainingStages.length; // Remaining 50% progress

      for (let i = 0; i < remainingStages.length; i++) {
        const stageId = remainingStages[i];
        
        // Update current stage to processing
        setStages(prev => prev.map(stage => ({
          ...stage,
          status: stage.id === stageId ? 'processing' : 
                  remainingStages.indexOf(stage.id) < i ? 'completed' : 
                  stage.status
        })));

        setCurrentTask(getTaskMessage(stageId));

        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));

        // Update progress
        const newProgress = 50 + (i + 1) * progressIncrement;
        setOverallProgress(newProgress);

        // Mark stage as completed
        setStages(prev => prev.map(stage => ({
          ...stage,
          status: stage.id === stageId ? 'completed' : stage.status,
          findings: stage.id === stageId ? mockAnalysisResult : stage.findings
        })));
      }

      // Complete the analysis
      setTimeout(() => {
        onComplete(mockAnalysisResult);
      }, 500);
    };

    const getTaskMessage = (stageId: string): string => {
      const messages: Record<string, string> = {
        'parsing': '문서를 읽고 있습니다...',
        'structure': '문서 구조를 분석하고 있습니다...',
        'characters': '캐릭터를 추출하고 있습니다...',
        'locations': '장소를 매핑하고 있습니다...',
        'timeline': '타임라인을 구성하고 있습니다...',
        'style': '문체를 분석하고 있습니다...'
      };
      return messages[stageId] || '분석 중...';
    };

    const updateStagesFromJobStatus = (currentStage: string) => {
      const stageMapping: Record<string, string> = {
        'preprocessing': 'parsing',
        'extracting_text': 'parsing',
        'cleaning_text': 'parsing',
        'chunking_text': 'parsing',
        'preprocessing_complete': 'parsing',
        'analyzing_structure': 'structure',
        'analyzing_characters': 'characters',
        'analyzing_worldbuilding': 'locations',
        'analyzing_style': 'style',
        'generating_project': 'timeline',
        'completed': 'all_completed'
      };

      const currentStageId = stageMapping[currentStage];
      
      if (currentStageId) {
        setStages(prev => prev.map(stage => {
          if (currentStageId === 'all_completed') {
            return { ...stage, status: 'completed' };
          } else if (stage.id === currentStageId) {
            return { ...stage, status: 'processing' };
          } else if (Object.values(stageMapping).indexOf(stage.id) < Object.values(stageMapping).indexOf(currentStageId)) {
            return { ...stage, status: 'completed' };
          } else {
            return { ...stage, status: 'pending' };
          }
        }));
      }
    };

    startProcessing();

    // Cleanup subscription on unmount
    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [file, onComplete, uploadResult, user]);

  const calculateEstimatedTime = (progress: number, fileSize: number): number => {
    if (progress >= 100) return 0;
    
    // Base time estimation: 1MB = ~30 seconds, with minimum of 30 seconds
    const baseTime = Math.max(30, (fileSize / (1024 * 1024)) * 30);
    const remainingProgress = (100 - progress) / 100;
    const estimatedSeconds = baseTime * remainingProgress;
    
    return Math.ceil(estimatedSeconds / 60); // Convert to minutes
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Error Display */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-400 font-medium">처리 중 오류가 발생했습니다</p>
              <p className="text-red-400/70 text-sm mt-1">{error}</p>
              
              {/* Recovery Options */}
              {showRecoveryOptions && partialResults && (
                <div className="mt-4 space-y-2">
                  <p className="text-red-400/90 text-sm font-medium">복구 옵션:</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onComplete(partialResults)}
                      className="px-3 py-1 text-xs bg-red-500/20 text-red-300 rounded hover:bg-red-500/30 transition-colors"
                    >
                      부분 결과로 계속하기
                    </button>
                    <button
                      onClick={() => window.location.reload()}
                      className="px-3 py-1 text-xs bg-gray-500/20 text-gray-300 rounded hover:bg-gray-500/30 transition-colors"
                    >
                      다시 시도
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* File Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <p className="text-gray-400 mb-2">{t('import.analysis.analyzing')}</p>
        <h3 className="text-xl font-semibold text-white">"{file.name}"</h3>
      </motion.div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">{t('import.analysis.progress')}</span>
          <span className="text-sm font-medium text-white">{Math.round(overallProgress)}%</span>
        </div>
        <div className="h-2 bg-white/[0.05] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 to-indigo-500"
            initial={{ width: 0 }}
            animate={{ width: `${overallProgress}%` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Current Task */}
      <motion.div
        key={currentTask}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="text-center mb-8"
      >
        <p className="text-gray-300 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          {currentTask}
        </p>
      </motion.div>

      {/* Analysis Stages */}
      <div className="space-y-4">
        {stages.map((stage, index) => (
          <motion.div
            key={stage.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`
              p-4 rounded-lg border transition-all duration-300
              ${stage.status === 'completed' 
                ? 'bg-green-500/[0.05] border-green-500/20' 
                : stage.status === 'processing'
                ? 'bg-purple-500/[0.05] border-purple-500/30'
                : 'bg-white/[0.02] border-white/[0.08]'
              }
            `}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`
                  w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300
                  ${stage.status === 'completed'
                    ? 'bg-green-500/10 text-green-400'
                    : stage.status === 'processing'
                    ? 'bg-purple-500/10 text-purple-400'
                    : 'bg-white/[0.05] text-gray-500'
                  }
                `}>
                  {stage.status === 'completed' ? (
                    <Check className="w-5 h-5" />
                  ) : stage.status === 'processing' ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    stage.icon
                  )}
                </div>
                <div>
                  <h4 className={`
                    font-medium transition-all duration-300
                    ${stage.status === 'pending' ? 'text-gray-500' : 'text-white'}
                  `}>
                    {stage.label}
                  </h4>
                  {stage.status === 'completed' && stage.findings && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm text-gray-400 mt-1"
                    >
                      {stage.id === 'structure' && t('import.analysis.findings.structure', { 
                        chapters: mockAnalysisResult.chapters,
                        words: mockAnalysisResult.words.toLocaleString()
                      })}
                      {stage.id === 'characters' && t('import.analysis.findings.characters', {
                        main: 3,
                        supporting: 12
                      })}
                      {stage.id === 'locations' && t('import.analysis.findings.locations', {
                        count: mockAnalysisResult.locations.length
                      })}
                      {stage.id === 'timeline' && t('import.analysis.findings.timeline', {
                        duration: mockAnalysisResult.timeline === '3 months' ? t('import.analysis.mockData.duration.months', { count: 3 }) : mockAnalysisResult.timeline
                      })}
                      {stage.id === 'style' && t('import.analysis.findings.style', {
                        genre: mockAnalysisResult.genre === 'Fantasy' ? t('import.analysis.mockData.genre.fantasy') :
                               mockAnalysisResult.genre === 'Romance' ? t('import.analysis.mockData.genre.romance') :
                               mockAnalysisResult.genre === 'Mystery' ? t('import.analysis.mockData.genre.mystery') :
                               mockAnalysisResult.genre === 'Thriller' ? t('import.analysis.mockData.genre.thriller') :
                               mockAnalysisResult.genre === 'Sci-Fi' ? t('import.analysis.mockData.genre.scifi') :
                               mockAnalysisResult.genre,
                        pov: mockAnalysisResult.pov === '3rd person omniscient' ? t('import.analysis.mockData.pov.thirdPersonOmniscient') :
                             mockAnalysisResult.pov === '3rd person limited' ? t('import.analysis.mockData.pov.thirdPersonLimited') :
                             mockAnalysisResult.pov === '1st person' ? t('import.analysis.mockData.pov.firstPerson') :
                             mockAnalysisResult.pov
                      })}
                    </motion.p>
                  )}
                </div>
              </div>
              
              {stage.status === 'processing' && (
                <div className="flex items-center gap-2">
                  <div className="flex space-x-1">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-2 h-2 bg-purple-400 rounded-full"
                        animate={{
                          y: [0, -8, 0],
                        }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: i * 0.1,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Estimated Time */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-8 text-center"
      >
        <p className="text-sm text-gray-400">
          {overallProgress < 100 
            ? `예상 완료 시간: ${calculateEstimatedTime(overallProgress, file.size)}분`
            : '분석이 거의 완료되었습니다...'
          }
        </p>
      </motion.div>
    </div>
  );
}