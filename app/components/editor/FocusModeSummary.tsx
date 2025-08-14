import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  Clock, 
  Target, 
  TrendingUp, 
  Award, 
  Coffee, 
  AlertTriangle,
  CheckCircle,
  X
} from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import type { FocusSessionSummary } from '~/lib/focus-mode-manager';
import { cn } from '~/lib/utils';

interface FocusModeSummaryProps {
  summary: FocusSessionSummary;
  onClose: () => void;
  onViewStats?: () => void;
}

export function FocusModeSummary({
  summary,
  onClose,
  onViewStats
}: FocusModeSummaryProps) {
  const { t } = useTranslation();

  // Format duration
  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}${t('common.hours')} ${minutes}${t('common.minutes')}`;
    }
    return `${minutes}${t('common.minutes')}`;
  };

  // Get productivity level
  const getProductivityLevel = (score: number): {
    level: string;
    color: string;
    icon: React.ReactNode;
  } => {
    if (score >= 90) {
      return {
        level: t('focus.productivity.excellent'),
        color: 'text-green-400',
        icon: <Award className="w-5 h-5" />
      };
    } else if (score >= 75) {
      return {
        level: t('focus.productivity.good'),
        color: 'text-blue-400',
        icon: <CheckCircle className="w-5 h-5" />
      };
    } else if (score >= 60) {
      return {
        level: t('focus.productivity.fair'),
        color: 'text-yellow-400',
        icon: <Clock className="w-5 h-5" />
      };
    } else {
      return {
        level: t('focus.productivity.needsImprovement'),
        color: 'text-orange-400',
        icon: <AlertTriangle className="w-5 h-5" />
      };
    }
  };

  const productivity = getProductivityLevel(summary.productivity);

  // Generate insights
  const generateInsights = (): string[] => {
    const insights: string[] = [];

    if (summary.averageWPM > 50) {
      insights.push(t('focus.insights.highWPM'));
    } else if (summary.averageWPM < 20) {
      insights.push(t('focus.insights.lowWPM'));
    }

    if (summary.distractionCount === 0) {
      insights.push(t('focus.insights.noDistractions'));
    } else if (summary.distractionCount > 5) {
      insights.push(t('focus.insights.manyDistractions'));
    }

    if (summary.breakCount === 0 && summary.duration > 3600) {
      insights.push(t('focus.insights.noBreaks'));
    } else if (summary.breakCount > 0 && summary.breakCount <= 2) {
      insights.push(t('focus.insights.goodBreaks'));
    }

    if (summary.duration > 7200) { // 2 hours
      insights.push(t('focus.insights.longSession'));
    }

    if (insights.length === 0) {
      insights.push(t('focus.insights.keepItUp'));
    }

    return insights;
  };

  const insights = generateInsights();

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
        className="bg-gray-900 border border-white/10 rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">
                {t('focus.sessionComplete')}
              </h2>
              <p className="text-sm text-gray-400">
                {t('focus.wellDone')}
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

        {/* Main Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <Clock className="w-6 h-6 text-blue-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-white mb-1">
              {formatDuration(summary.duration)}
            </div>
            <div className="text-xs text-gray-400">
              {t('focus.totalTime')}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <Target className="w-6 h-6 text-green-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-white mb-1">
              {summary.wordsWritten}
            </div>
            <div className="text-xs text-gray-400">
              {t('focus.wordsWritten')}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <TrendingUp className="w-6 h-6 text-purple-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-white mb-1">
              {summary.averageWPM}
            </div>
            <div className="text-xs text-gray-400">
              {t('focus.averageWPM')}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <div className={cn("w-6 h-6 mx-auto mb-2", productivity.color)}>
              {productivity.icon}
            </div>
            <div className="text-2xl font-bold text-white mb-1">
              {summary.productivity}%
            </div>
            <div className="text-xs text-gray-400">
              {t('focus.productivity.label')}
            </div>
          </div>
        </div>

        {/* Productivity Level */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">{t('focus.productivity.level')}</span>
            <Badge variant="secondary" className={productivity.color}>
              {productivity.level}
            </Badge>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className={cn(
                "h-2 rounded-full transition-all duration-500",
                summary.productivity >= 90 ? "bg-green-400" :
                summary.productivity >= 75 ? "bg-blue-400" :
                summary.productivity >= 60 ? "bg-yellow-400" : "bg-orange-400"
              )}
              style={{ width: `${summary.productivity}%` }}
            />
          </div>
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Coffee className="w-4 h-4 text-yellow-400" />
            <span className="text-sm text-gray-400">
              {summary.breakCount} {t('focus.breaks')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
            <span className="text-sm text-gray-400">
              {summary.distractionCount} {t('focus.distractions')}
            </span>
          </div>
        </div>

        {/* Insights */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-white mb-3">
            {t('focus.insights.title')}
          </h3>
          <div className="space-y-2">
            {insights.map((insight, index) => (
              <div
                key={index}
                className="flex items-start gap-2 text-sm text-gray-300"
              >
                <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>{insight}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          {onViewStats && (
            <Button
              variant="outline"
              className="flex-1"
              onClick={onViewStats}
            >
              {t('focus.viewStats')}
            </Button>
          )}
          <Button
            className="flex-1"
            onClick={onClose}
          >
            {t('common.continue')}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}