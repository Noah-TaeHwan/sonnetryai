import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  CheckCircle,
  FileText,
  Users,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  Home,
  Upload,
  Loader2
} from 'lucide-react';
import { Button } from '~/components/ui/button';
import { useNavigate } from 'react-router';
import { ProjectGenerator } from '~/lib/project-generator';
import { useAuth } from '~/lib/auth-context';

interface ImportSuccessProps {
  importData: any;
  onNavigateToProject: () => void;
}

export function ImportSuccess({ importData, onNavigateToProject }: ImportSuccessProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isGeneratingProject, setIsGeneratingProject] = useState(false);
  const [generatedProjectId, setGeneratedProjectId] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Auto-generate project on component mount
  useEffect(() => {
    const generateProject = async () => {
      if (!user || !importData.analysisResult || generatedProjectId) return;

      setIsGeneratingProject(true);
      setGenerationError(null);

      try {
        const result = await ProjectGenerator.generateProject({
          userId: user.id,
          analysisResult: importData.analysisResult,
          originalFileName: importData.file?.name || 'imported_file',
          importJobId: importData.analysisResult.jobId || 'unknown'
        });

        if (result.success) {
          setGeneratedProjectId(result.projectId!);
        } else {
          setGenerationError(result.error || 'Failed to generate project');
        }
      } catch (error) {
        console.error('Project generation error:', error);
        setGenerationError(error instanceof Error ? error.message : 'Unknown error');
      } finally {
        setIsGeneratingProject(false);
      }
    };

    generateProject();
  }, [user, importData, generatedProjectId]);

  const stats = [
    {
      icon: <FileText className="w-5 h-5" />,
      label: t('import.success.stats.chapters'),
      value: importData.analysisResult?.structureAnalysis?.chapters?.length || 
             importData.analysisResult?.chapters || 0,
      color: 'from-purple-400 to-purple-600',
    },
    {
      icon: <Users className="w-5 h-5" />,
      label: t('import.success.stats.characters'),
      value: importData.analysisResult?.characterAnalysis?.characters?.length || 
             importData.analysisResult?.characters?.length || 0,
      color: 'from-blue-400 to-blue-600',
    },
    {
      icon: <MapPin className="w-5 h-5" />,
      label: t('import.success.stats.locations'),
      value: importData.analysisResult?.worldbuildingAnalysis?.locations?.length || 
             importData.analysisResult?.locations?.length || 0,
      color: 'from-green-400 to-green-600',
    },
    {
      icon: <Clock className="w-5 h-5" />,
      label: t('import.success.stats.timeline'),
      value: importData.analysisResult?.worldbuildingAnalysis?.timeline?.length || 
             importData.analysisResult?.timeline?.length || 0,
      color: 'from-orange-400 to-orange-600',
    },
  ];

  // Calculate accuracy score from analysis confidence
  const accuracyScore = Math.round(
    ((importData.analysisResult?.structureAnalysis?.confidence || 0) +
     (importData.analysisResult?.characterAnalysis?.confidence || 0) +
     (importData.analysisResult?.worldbuildingAnalysis?.confidence || 0) +
     (importData.analysisResult?.styleAnalysis?.confidence || 0)) / 4 * 100
  ) || 85;

  return (
    <div className="w-full max-w-3xl mx-auto text-center">
      {/* Success Icon Animation */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ 
          type: "spring",
          stiffness: 260,
          damping: 20,
          duration: 0.6 
        }}
        className="mx-auto mb-6"
      >
        <div className="relative w-24 h-24 mx-auto">
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 0.2, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <div className="relative w-full h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-white" />
          </div>
        </div>
      </motion.div>

      {/* Celebration Text */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h1 className="text-4xl font-bold text-white mb-4 flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-yellow-400" />
          {t('import.success.title')}
          <Sparkles className="w-8 h-8 text-yellow-400" />
        </h1>
        <p className="text-xl text-gray-300 mb-2">
          {t('import.success.subtitle', { title: importData.file?.name || 'Your manuscript' })}
        </p>
        <p className="text-gray-400">
          {isGeneratingProject 
            ? '프로젝트를 생성하고 있습니다...'
            : generationError
            ? '프로젝트 생성 중 오류가 발생했지만 분석 결과를 확인할 수 있습니다.'
            : t('import.success.description')
          }
        </p>
        
        {/* Generation Error */}
        {generationError && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg"
          >
            <p className="text-red-400 text-sm">{generationError}</p>
          </motion.div>
        )}
      </motion.div>

      {/* Import Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-12 bg-white/[0.03] rounded-xl border border-white/[0.08] p-8"
      >
        <h3 className="text-lg font-semibold text-white mb-6">
          {t('import.success.summary')}
        </h3>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 + index * 0.1 }}
            >
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center mx-auto mb-3`}>
                {stat.icon}
              </div>
              <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
              <p className="text-sm text-gray-400">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Accuracy Score */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="pt-6 border-t border-white/[0.08]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400">{t('import.success.accuracy')}</span>
            <span className="text-lg font-semibold text-white">{accuracyScore}%</span>
          </div>
          <div className="w-full h-2 bg-white/[0.05] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-green-400 to-green-600"
              initial={{ width: 0 }}
              animate={{ width: `${accuracyScore}%` }}
              transition={{ delay: 1.2, duration: 1, ease: "easeOut" }}
            />
          </div>
          <p className="text-sm text-green-400 mt-2">{t('import.success.accuracyExcellent')}</p>
        </motion.div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5 }}
        className="mt-8 space-y-4"
      >
        <h4 className="text-gray-400 mb-4">{t('import.success.whatNext')}</h4>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={() => {
              if (generatedProjectId) {
                navigate(`/editor/${generatedProjectId}`);
              } else {
                onNavigateToProject();
              }
            }}
            disabled={isGeneratingProject}
            className="btn-premium text-white group"
            size="lg"
          >
            {isGeneratingProject ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                프로젝트 생성 중...
              </>
            ) : (
              <>
                {t('import.success.goToProject')}
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="border-gray-500 text-white hover:text-white bg-gray-900 hover:bg-white/10 hover:border-gray-400"
            size="lg"
          >
            <Home className="mr-2 h-4 w-4" />
            {t('import.success.backToDashboard')}
          </Button>

          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="border-gray-500 text-white hover:text-white bg-gray-900 hover:bg-white/10 hover:border-gray-400"
            size="lg"
          >
            <Upload className="mr-2 h-4 w-4" />
            {t('import.success.importAnother')}
          </Button>
        </div>
      </motion.div>

      {/* Confetti Animation */}
      <div className="fixed inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-gradient-to-r from-purple-400 to-indigo-400 rounded-full"
            initial={{
              x: Math.random() * window.innerWidth,
              y: -20,
              rotate: 0,
            }}
            animate={{
              y: window.innerHeight + 20,
              rotate: Math.random() * 360,
            }}
            transition={{
              duration: Math.random() * 3 + 2,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: "linear",
            }}
            style={{
              left: `${Math.random() * 100}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
}