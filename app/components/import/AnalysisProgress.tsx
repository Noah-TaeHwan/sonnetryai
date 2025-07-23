import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  Check,
  Loader2,
  FileText,
  Users,
  MapPin,
  Clock,
  PenTool
} from 'lucide-react';

interface AnalysisProgressProps {
  file: File;
  onComplete: (result: any) => void;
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

export function AnalysisProgress({ file, onComplete }: AnalysisProgressProps) {
  const { t } = useTranslation();
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentTask, setCurrentTask] = useState('');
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

  // Simulate analysis progress
  useEffect(() => {
    const simulateAnalysis = async () => {
      const stageUpdates = [
        { id: 'parsing', task: t('import.analysis.tasks.readingDocument'), duration: 2000 },
        { id: 'structure', task: t('import.analysis.tasks.analyzingStructure'), duration: 2500 },
        { id: 'characters', task: t('import.analysis.tasks.extractingCharacters'), duration: 3000 },
        { id: 'locations', task: t('import.analysis.tasks.mappingLocations'), duration: 2000 },
        { id: 'timeline', task: t('import.analysis.tasks.buildingTimeline'), duration: 2000 },
        { id: 'style', task: t('import.analysis.tasks.analyzingStyle'), duration: 1500 },
      ];

      let progress = 0;
      const progressIncrement = 100 / stageUpdates.length;

      for (let i = 0; i < stageUpdates.length; i++) {
        const update = stageUpdates[i];
        
        // Update current stage to processing
        setStages(prev => prev.map(stage => ({
          ...stage,
          status: stage.id === update.id ? 'processing' : 
                  stage.id === stages[i - 1]?.id ? 'completed' : 
                  stage.status
        })));

        setCurrentTask(update.task);

        // Animate progress
        const targetProgress = (i + 1) * progressIncrement;
        const progressSteps = 20;
        const stepDuration = update.duration / progressSteps;

        for (let j = 0; j < progressSteps; j++) {
          await new Promise(resolve => setTimeout(resolve, stepDuration));
          progress = progress + (targetProgress - progress) / (progressSteps - j);
          setOverallProgress(Math.min(progress, 100));
        }

        // Mark stage as completed
        setStages(prev => prev.map(stage => ({
          ...stage,
          status: stage.id === update.id ? 'completed' : stage.status,
          findings: stage.id === update.id ? mockAnalysisResult : stage.findings
        })));
      }

      // Complete the analysis
      setTimeout(() => {
        onComplete(mockAnalysisResult);
      }, 500);
    };

    simulateAnalysis();
  }, [file, onComplete, t]);

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return mb > 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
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
            ? t('import.analysis.estimatedTime', { minutes: 2 })
            : t('import.analysis.almostDone')
          }
        </p>
      </motion.div>
    </div>
  );
}