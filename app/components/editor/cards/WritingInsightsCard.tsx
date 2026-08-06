import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BarChart3, 
  ChevronDown, 
  Zap, 
  TrendingUp, 
  Calendar,
  Settings,
  Award
} from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";
import { useWritingStats } from "~/hooks/useWritingStats";

interface WritingInsightsCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  userId: string;
}

export function WritingInsightsCard({ 
  isExpanded, 
  onToggle,
  userId
}: WritingInsightsCardProps) {
  const { t } = useTranslation();
  const [isEditingTarget, setIsEditingTarget] = React.useState(false);
  const [targetValue, setTargetValue] = React.useState('');
  
  const {
    todayStats,
    streakInfo,
    currentSession,
    loading,
    error,
    isSessionActive,
    getDailyProgress,
    getWritingVelocity,
    getSessionStats,
    getStreakMessage,
    setDailyTarget,
    formatDuration
  } = useWritingStats(userId);

  const { percentage: progressPercentage, status: progressStatus } = getDailyProgress();
  const sessionStats = getSessionStats();
  const writingVelocity = getWritingVelocity();
  const streakMessage = getStreakMessage();

  React.useEffect(() => {
    if (todayStats && !isEditingTarget) {
      setTargetValue(todayStats.targetWords.toString());
    }
  }, [todayStats, isEditingTarget]);

  const handleTargetSave = async () => {
    const newTarget = parseInt(targetValue);
    if (!isNaN(newTarget) && newTarget > 0) {
      try {
        await setDailyTarget(newTarget);
        setIsEditingTarget(false);
      } catch (error) {
        console.error('Error setting target:', error);
      }
    }
  };

  const getProgressStatusColor = () => {
    switch (progressStatus) {
      case 'exceeded': return 'text-green-400';
      case 'on-track': return 'text-blue-400'; 
      case 'incomplete': return 'text-purple-400';
      default: return 'text-gray-400';
    }
  };

  const getProgressStatusIcon = () => {
    switch (progressStatus) {
      case 'exceeded': return <Award className="w-4 h-4 text-green-400" />;
      case 'on-track': return <TrendingUp className="w-4 h-4 text-blue-400" />;
      case 'incomplete': return <Calendar className="w-4 h-4 text-purple-400" />;
      default: return <BarChart3 className="w-4 h-4 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <Card className="border-white/10 bg-gray-900/30">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-green-400" />
            <span className="font-medium text-sm text-white">
              {t("editor.insights")}
            </span>
          </div>
          <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isExpanded && "rotate-180")} />
        </CardHeader>
        {isExpanded && (
          <CardContent className="p-3 pt-0">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-gray-700 rounded"></div>
              <div className="h-2 bg-gray-700 rounded"></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-12 bg-gray-700 rounded"></div>
                <div className="h-12 bg-gray-700 rounded"></div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-white/10 bg-gray-900/30">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-red-400" />
            <span className="font-medium text-sm text-white">
              {t("editor.insights")}
            </span>
          </div>
          <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isExpanded && "rotate-180")} />
        </CardHeader>
        {isExpanded && (
          <CardContent className="p-3 pt-0">
            <div className="text-red-400 text-xs">{error}</div>
          </CardContent>
        )}
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-green-400" />
          <span className="font-medium text-sm text-white">
            {t("editor.insights")}
          </span>
          {progressStatus === 'exceeded' && (
            <Award className="w-3 h-3 text-yellow-400" />
          )}
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-gray-400 transition-transform",
            isExpanded && "rotate-180"
          )}
        />
      </CardHeader>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="p-3 pt-0 space-y-3">
              {/* Progress Status Banner */}
              <div className={cn(
                "flex items-center gap-2 p-2 rounded text-xs",
                progressStatus === 'exceeded' && "bg-green-500/10 border border-green-500/20",
                progressStatus === 'on-track' && "bg-blue-500/10 border border-blue-500/20",
                progressStatus === 'incomplete' && "bg-purple-500/10 border border-purple-500/20"
              )}>
                {getProgressStatusIcon()}
                <span className={getProgressStatusColor()}>
                  {progressStatus === 'exceeded' && t("editor.targetExceeded")}
                  {progressStatus === 'on-track' && t("editor.onTrack")}
                  {progressStatus === 'incomplete' && t("editor.keepGoing")}
                </span>
                <span className="text-gray-400">
                  ({Math.round(progressPercentage)}%)
                </span>
              </div>

              {/* Daily Target Setting */}
              <div className="bg-gray-800/30 rounded p-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400">{t("editor.dailyTarget")}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0 text-gray-400 hover:text-white"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditingTarget(!isEditingTarget);
                    }}
                  >
                    <Settings className="w-3 h-3" />
                  </Button>
                </div>
                {isEditingTarget ? (
                  <div className="flex gap-1">
                    <Input
                      type="number"
                      value={targetValue}
                      onChange={(e) => setTargetValue(e.target.value)}
                      className="h-6 text-xs bg-gray-700 border-gray-600"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTargetSave();
                      }}
                      className="h-6 px-2 text-xs"
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <div className="text-white font-medium text-sm">
                    {todayStats?.targetWords.toLocaleString() || 1000} words
                  </div>
                )}
              </div>

              {/* Current Session Stats */}
              {isSessionActive && currentSession && (
                <div className="bg-purple-500/10 border border-purple-500/20 rounded p-2">
                  <div className="text-xs text-purple-300 mb-1 flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    {t("editor.currentSession")}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-gray-400">{t("editor.wordsWritten")}</div>
                      <div className="text-white font-medium">{sessionStats.wordsWritten}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">{t("editor.velocity")}</div>
                      <div className="text-white font-medium">
                        {writingVelocity > 0 ? `${writingVelocity} WPM` : '-'}
                      </div>
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-gray-400">
                    {t("editor.duration")}: {formatDuration(sessionStats.timeElapsed)}
                  </div>
                </div>
              )}

              {/* Streak Motivation */}
              {streakMessage && (
                <div className="bg-orange-500/10 border border-orange-500/20 rounded p-2">
                  <div className="text-xs text-orange-300 font-medium">
                    {streakMessage}
                  </div>
                  {streakInfo && (
                    <div className="text-xs text-gray-400 mt-1">
                      Current: {streakInfo.currentStreak} | Best: {streakInfo.longestStreak}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Stats Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500">{t("editor.todayWords")}</div>
                  <div className="text-white font-medium">
                    {todayStats?.totalWords.toLocaleString() || 0}
                  </div>
                </div>
                
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500">{t("editor.avgWPM")}</div>
                  <div className="text-white font-medium">
                    {todayStats?.averageWPM ? Math.round(todayStats.averageWPM) : 0}
                  </div>
                </div>
              </div>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}