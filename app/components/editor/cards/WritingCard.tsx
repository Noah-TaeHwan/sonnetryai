import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { PenTool, ChevronDown, Flame, Target, Clock, TrendingUp } from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useState, useEffect } from "react";
import { writingStatsService, type DailyWritingStats, type WritingStreak } from "~/lib/writing-stats";

interface WritingCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  userId: string;
  projectId?: string;
  documentId?: string;
  currentWordCount?: number;
  onStartSession?: () => void;
  onEndSession?: () => void;
}

export function WritingCard({ 
  isExpanded, 
  onToggle,
  userId,
  projectId,
  documentId,
  currentWordCount = 0,
  onStartSession,
  onEndSession
}: WritingCardProps) {
  const { t } = useTranslation();
  const [todayStats, setTodayStats] = useState<DailyWritingStats | null>(null);
  const [streakInfo, setStreakInfo] = useState<WritingStreak | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [loading, setLoading] = useState(true);

  // Load writing statistics
  useEffect(() => {
    loadWritingStats();
  }, [userId]);

  // Update session duration every second when active
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isSessionActive) {
      interval = setInterval(() => {
        const duration = writingStatsService.getCurrentSessionDuration();
        setSessionDuration(duration);
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSessionActive]);

  // Check if there's an active session on mount
  useEffect(() => {
    const activeSession = writingStatsService.getCurrentSession();
    setIsSessionActive(!!activeSession);
    if (activeSession) {
      setSessionDuration(writingStatsService.getCurrentSessionDuration());
    }
  }, []);

  const loadWritingStats = async () => {
    try {
      setLoading(true);
      const [stats, streak] = await Promise.all([
        writingStatsService.getTodayStats(userId),
        writingStatsService.getWritingStreak(userId)
      ]);
      
      setTodayStats(stats);
      setStreakInfo(streak);
    } catch (error) {
      console.error('Error loading writing stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartSession = async () => {
    if (!projectId || !documentId) return;
    
    try {
      await writingStatsService.startSession(userId, projectId, documentId, currentWordCount);
      setIsSessionActive(true);
      setSessionDuration(0);
      onStartSession?.();
    } catch (error) {
      console.error('Error starting writing session:', error);
    }
  };

  const handleEndSession = async () => {
    try {
      await writingStatsService.endSession();
      setIsSessionActive(false);
      setSessionDuration(0);
      
      // Reload stats to reflect the completed session
      await loadWritingStats();
      onEndSession?.();
    } catch (error) {
      console.error('Error ending writing session:', error);
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getProgressPercentage = () => {
    if (!todayStats) return 0;
    return Math.min(100, (todayStats.totalWords / todayStats.targetWords) * 100);
  };

  const getProgressColor = () => {
    const percentage = getProgressPercentage();
    if (percentage >= 100) return "bg-green-500";
    if (percentage >= 75) return "bg-blue-500";
    if (percentage >= 50) return "bg-yellow-500";
    return "bg-purple-500";
  };

  if (loading) {
    return (
      <Card className="border-white/10 bg-gray-900/30">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-purple-400" />
            <span className="font-medium text-sm text-white">
              {t("editor.writing")}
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

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30",
        isSessionActive && "ring-1 ring-purple-500/50"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <PenTool className={cn(
            "w-4 h-4",
            isSessionActive ? "text-purple-300 animate-pulse" : "text-purple-400"
          )} />
          <span className="font-medium text-sm text-white">
            {t("editor.writing")}
          </span>
          {isSessionActive && (
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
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
              {/* Session Control */}
              {projectId && documentId && (
                <div className="flex gap-2">
                  {!isSessionActive ? (
                    <Button
                      onClick={handleStartSession}
                      size="sm"
                      className="flex-1 h-7 text-xs bg-purple-600 hover:bg-purple-700"
                    >
                      <Clock className="w-3 h-3 mr-1" />
                      {t("editor.startSession")}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleEndSession}
                      size="sm"
                      variant="outline"
                      className="flex-1 h-7 text-xs border-purple-500/50 text-purple-300 hover:bg-purple-500/10"
                    >
                      <Clock className="w-3 h-3 mr-1" />
                      {t("editor.endSession")} ({formatDuration(sessionDuration)})
                    </Button>
                  )}
                </div>
              )}

              {/* Word count progress */}
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{t("editor.todayProgress")}</span>
                  <span>
                    {todayStats?.totalWords.toLocaleString() || 0} / {todayStats?.targetWords.toLocaleString() || 1000}
                  </span>
                </div>
                <div className="relative">
                  <Progress
                    value={getProgressPercentage()}
                    className="h-2"
                  />
                  <div 
                    className={cn("absolute top-0 left-0 h-2 rounded-full transition-all", getProgressColor())}
                    style={{ width: `${getProgressPercentage()}%` }}
                  />
                </div>
                {todayStats?.targetMet && (
                  <div className="flex items-center gap-1 mt-1 text-xs text-green-400">
                    <Target className="w-3 h-3" />
                    {t("editor.targetMet")}
                  </div>
                )}
              </div>
              
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {t("editor.writingTime")}
                  </div>
                  <div className="text-white font-medium">
                    {formatDuration(todayStats?.totalTime || 0)}
                  </div>
                  {todayStats?.sessionCount && todayStats.sessionCount > 0 && (
                    <div className="text-gray-400 text-xs">
                      {todayStats.sessionCount} {t("editor.sessions")}
                    </div>
                  )}
                </div>
                
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500 flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    {t("editor.streak")}
                  </div>
                  <div className="text-white font-medium flex items-center gap-1">
                    <Flame className="w-3 h-3 text-orange-400" />
                    {streakInfo?.currentStreak || 0} {t("editor.days")}
                  </div>
                  {streakInfo?.longestStreak && streakInfo.longestStreak > (streakInfo.currentStreak || 0) && (
                    <div className="text-gray-400 text-xs">
                      {t("editor.best")}: {streakInfo.longestStreak}
                    </div>
                  )}
                </div>
              </div>

              {/* WPM and additional stats */}
              {todayStats?.averageWPM && todayStats.averageWPM > 0 && (
                <div className="bg-gray-800/30 rounded p-2">
                  <div className="text-gray-500 flex items-center gap-1 text-xs">
                    <TrendingUp className="w-3 h-3" />
                    {t("editor.averageWPM")}
                  </div>
                  <div className="text-white font-medium text-sm">
                    {Math.round(todayStats.averageWPM)} WPM
                  </div>
                </div>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}