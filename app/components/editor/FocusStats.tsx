import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Clock,
  Target,
  TrendingUp,
  Award,
  Calendar,
  BarChart3,
  Trophy,
  Flame,
  X
} from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { focusModeManager, type FocusStats, type FocusSession } from '~/lib/focus-mode-manager';
import { cn } from '~/lib/utils';

interface FocusStatsProps {
  userId: string;
  projectId?: string;
  onClose: () => void;
}

export function FocusStats({ userId, projectId, onClose }: FocusStatsProps) {
  const { t } = useTranslation();
  const [stats, setStats] = useState<FocusStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const focusStats = await focusModeManager.getFocusStats(userId, projectId);
        setStats(focusStats);
      } catch (error) {
        console.error('Error loading focus stats:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, [userId, projectId]);

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center">
        <div className="bg-gray-900 border border-white/10 rounded-xl p-8">
          <div className="animate-spin w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full mx-auto" />
          <p className="text-gray-400 text-center mt-4">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-900 border border-white/10 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">
                {t('focus.stats.title')}
              </h2>
              <p className="text-sm text-gray-400">
                {projectId ? t('focus.stats.projectStats') : t('focus.stats.overallStats')}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {/* Overview Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <Clock className="w-6 h-6 text-blue-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white mb-1">
                {formatDuration(stats.totalFocusTime)}
              </div>
              <div className="text-xs text-gray-400">
                {t('focus.stats.totalTime')}
              </div>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <Target className="w-6 h-6 text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white mb-1">
                {stats.totalWordsWritten.toLocaleString()}
              </div>
              <div className="text-xs text-gray-400">
                {t('focus.stats.totalWords')}
              </div>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <Flame className="w-6 h-6 text-orange-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white mb-1">
                {stats.totalSessions}
              </div>
              <div className="text-xs text-gray-400">
                {t('focus.stats.totalSessions')}
              </div>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <TrendingUp className="w-6 h-6 text-purple-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white mb-1">
                {Math.round(stats.averageProductivity)}%
              </div>
              <div className="text-xs text-gray-400">
                {t('focus.stats.avgProductivity')}
              </div>
            </div>
          </div>

          <Tabs defaultValue="recent" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="recent">{t('focus.stats.recent')}</TabsTrigger>
              <TabsTrigger value="trends">{t('focus.stats.trends')}</TabsTrigger>
              <TabsTrigger value="achievements">{t('focus.stats.achievements')}</TabsTrigger>
            </TabsList>

            <TabsContent value="recent" className="mt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white mb-4">
                  {t('focus.stats.recentSessions')}
                </h3>
                
                {stats.recentSessions.length === 0 ? (
                  <div className="text-center py-8">
                    <Clock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">{t('focus.stats.noSessions')}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stats.recentSessions.map((session, index) => (
                      <SessionCard key={session.id || index} session={session} />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="trends" className="mt-6">
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-white mb-4">
                  {t('focus.stats.dailyTrends')}
                </h3>
                
                {/* Daily Chart Placeholder */}
                <div className="bg-gray-800/30 rounded-lg p-6 text-center">
                  <BarChart3 className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400 mb-2">{t('focus.stats.chartPlaceholder')}</p>
                  <p className="text-sm text-gray-500">
                    {t('focus.stats.chartDescription')}
                  </p>
                </div>

                {/* Weekly Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-white mb-2">
                      {t('focus.stats.thisWeek')}
                    </h4>
                    <div className="text-2xl font-bold text-purple-400 mb-1">
                      {formatDuration(
                        stats.weeklyStats[stats.weeklyStats.length - 1]?.totalTime || 0
                      )}
                    </div>
                    <div className="text-xs text-gray-400">
                      {stats.weeklyStats[stats.weeklyStats.length - 1]?.sessions || 0} {t('focus.sessions')}
                    </div>
                  </div>

                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-white mb-2">
                      {t('focus.stats.avgSession')}
                    </h4>
                    <div className="text-2xl font-bold text-blue-400 mb-1">
                      {formatDuration(stats.averageSessionDuration)}
                    </div>
                    <div className="text-xs text-gray-400">
                      {t('focus.stats.typical')}
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="achievements" className="mt-6">
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-white mb-4">
                  {t('focus.stats.achievements')}
                </h3>

                {/* Best Session */}
                {stats.bestSession && (
                  <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <Trophy className="w-6 h-6 text-yellow-400" />
                      <h4 className="text-lg font-medium text-white">
                        {t('focus.stats.bestSession')}
                      </h4>
                    </div>
                    <SessionCard session={stats.bestSession} showBadge />
                  </div>
                )}

                {/* Achievement Badges */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <AchievementBadge
                    icon={<Flame className="w-5 h-5" />}
                    title={t('focus.achievements.totalTime')}
                    description={formatDuration(stats.totalFocusTime)}
                    earned={stats.totalFocusTime > 0}
                  />
                  <AchievementBadge
                    icon={<Target className="w-5 h-5" />}
                    title={t('focus.achievements.wordCount')}
                    description={`${stats.totalWordsWritten.toLocaleString()} ${t('common.words')}`}
                    earned={stats.totalWordsWritten > 0}
                  />
                  <AchievementBadge
                    icon={<Award className="w-5 h-5" />}
                    title={t('focus.achievements.consistency')}
                    description={`${stats.totalSessions} ${t('focus.sessions')}`}
                    earned={stats.totalSessions >= 5}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </motion.div>
    </motion.div>
  );
}

function SessionCard({ session, showBadge = false }: { session: FocusSession; showBadge?: boolean }) {
  const { t } = useTranslation();
  
  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="bg-gray-800/30 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">
            {formatDate(session.startTime)}
          </span>
          {showBadge && (
            <Badge variant="secondary" className="text-yellow-400">
              <Trophy className="w-3 h-3 mr-1" />
              {t('focus.stats.best')}
            </Badge>
          )}
        </div>
        <div className="text-sm font-medium text-white">
          {formatDuration(session.duration)}
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-4 text-sm">
        <div>
          <span className="text-gray-400">{t('focus.wordsWritten')}</span>
          <div className="text-white font-medium">{session.wordsWritten}</div>
        </div>
        <div>
          <span className="text-gray-400">{t('focus.productivity.label')}</span>
          <div className="text-white font-medium">{session.productivity}%</div>
        </div>
        <div>
          <span className="text-gray-400">{t('focus.breaks')}</span>
          <div className="text-white font-medium">{session.breaks.length}</div>
        </div>
      </div>
    </div>
  );
}

function AchievementBadge({ 
  icon, 
  title, 
  description, 
  earned 
}: { 
  icon: React.ReactNode; 
  title: string; 
  description: string; 
  earned: boolean; 
}) {
  return (
    <div className={cn(
      "bg-gray-800/30 rounded-lg p-4 text-center transition-all",
      earned ? "border border-purple-500/20" : "opacity-50"
    )}>
      <div className={cn(
        "w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-2",
        earned ? "bg-purple-500/20 text-purple-400" : "bg-gray-700/50 text-gray-500"
      )}>
        {icon}
      </div>
      <h4 className="text-sm font-medium text-white mb-1">{title}</h4>
      <p className="text-xs text-gray-400">{description}</p>
    </div>
  );
}