import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '~/lib/utils';
import { authorshipLedger } from '~/lib/authorship-ledger';

interface AuthorshipControlsProps {
  documentId: string;
  showAuthorship: boolean;
  onToggleAuthorship: (show: boolean) => void;
  className?: string;
}

interface AuthorshipStats {
  human: number;
  aiAssisted: number;
  aiGenerated: number;
  total: number;
}

export function AuthorshipControls({
  documentId,
  showAuthorship,
  onToggleAuthorship,
  className
}: AuthorshipControlsProps) {
  const { t } = useTranslation();
  const [stats, setStats] = useState<AuthorshipStats>({
    human: 0,
    aiAssisted: 0,
    aiGenerated: 0,
    total: 0
  });
  const [showStats, setShowStats] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Load authorship statistics
  const loadStats = async () => {
    if (!documentId) return;
    
    setIsLoading(true);
    try {
      const authorshipStats = await authorshipLedger.getAuthorshipStats(documentId);
      setStats(authorshipStats);
    } catch (error) {
      console.error('Failed to load authorship stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load stats on mount and when document changes
  useEffect(() => {
    loadStats();
  }, [documentId]);

  // Calculate percentages
  const getPercentage = (value: number): number => {
    return stats.total > 0 ? Math.round((value / stats.total) * 100) : 0;
  };

  const humanPercentage = getPercentage(stats.human);
  const aiAssistedPercentage = getPercentage(stats.aiAssisted);
  const aiGeneratedPercentage = getPercentage(stats.aiGenerated);

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {/* Toggle Button */}
      <button
        onClick={() => onToggleAuthorship(!showAuthorship)}
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
          showAuthorship
            ? 'bg-purple-600 text-white hover:bg-purple-700'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
        )}
        title={showAuthorship ? t('authorship.hideAuthorship') : t('authorship.showAuthorship')}
      >
        <div className={cn(
          'w-2 h-2 rounded-full transition-colors',
          showAuthorship ? 'bg-white' : 'bg-gray-500'
        )} />
        {t('authorship.toggleDisplay')}
      </button>

      {/* Stats Toggle */}
      <button
        onClick={() => setShowStats(!showStats)}
        className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-gray-400 hover:text-gray-300 hover:bg-gray-700 transition-colors"
        disabled={isLoading}
      >
        <svg
          className={cn('w-4 h-4 transition-transform', showStats && 'rotate-180')}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
        {t('authorship.statistics.title')}
      </button>

      {/* Statistics Panel */}
      <AnimatePresence>
        {showStats && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full right-0 mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-4 min-w-64 z-50"
          >
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-white">
                {t('authorship.statistics.title')}
              </h4>
              
              {isLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500" />
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Human-authored */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-gray-500" />
                      <span className="text-sm text-gray-300">
                        {t('authorship.statistics.humanPercentage')}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-white">
                      {humanPercentage}%
                    </span>
                  </div>

                  {/* AI-assisted */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-purple-400" />
                      <span className="text-sm text-gray-300">
                        {t('authorship.statistics.aiAssistedPercentage')}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-white">
                      {aiAssistedPercentage}%
                    </span>
                  </div>

                  {/* AI-generated */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-purple-600" />
                      <span className="text-sm text-gray-300">
                        {t('authorship.statistics.aiGeneratedPercentage')}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-white">
                      {aiGeneratedPercentage}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full flex">
                        <div 
                          className="bg-gray-500 transition-all duration-300"
                          style={{ width: `${humanPercentage}%` }}
                        />
                        <div 
                          className="bg-purple-400 transition-all duration-300"
                          style={{ width: `${aiAssistedPercentage}%` }}
                        />
                        <div 
                          className="bg-purple-600 transition-all duration-300"
                          style={{ width: `${aiGeneratedPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Total Stats */}
                  <div className="pt-2 border-t border-gray-700 space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>{t('authorship.statistics.totalWords')}</span>
                      <span>{Math.round(stats.total / 5)}</span> {/* Rough word count */}
                    </div>
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>{t('authorship.statistics.totalCharacters')}</span>
                      <span>{stats.total}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-2 border-t border-gray-700 flex gap-2">
                <button
                  onClick={loadStats}
                  disabled={isLoading}
                  className="flex-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50"
                >
                  Refresh
                </button>
                <button
                  onClick={() => {
                    // TODO: Implement report generation
                    console.log('Generate report for document:', documentId);
                  }}
                  className="flex-1 px-3 py-1.5 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors"
                >
                  {t('authorship.generateReport')}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Legend component for explaining authorship indicators
export function AuthorshipLegend({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <div className={cn('bg-gray-800 border border-gray-700 rounded-lg p-3', className)}>
      <h4 className="text-sm font-medium text-white mb-2">
        Authorship Indicators
      </h4>
      <div className="space-y-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-gray-500 rounded" />
          <span className="text-gray-300">{t('authorship.human')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 border-b border-dotted border-purple-400" />
          <span className="text-gray-300">{t('authorship.aiAssisted')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-purple-600 rounded" />
          <span className="text-gray-300">{t('authorship.aiGenerated')}</span>
        </div>
      </div>
    </div>
  );
}