import { useEffect, useRef, useState } from 'react';
import { userActivityAnalyzer, type WritingPattern, type WritingInsight, type DailyWritingStats } from '~/lib/user-activity-analyzer';

interface UseActivityTrackingProps {
  userId: string;
  projectId: string;
  documentId: string;
  isActive: boolean;
}

interface ActivityStats {
  currentWPM: number;
  averageWPM: number;
  sessionDuration: number;
  charactersTyped: number;
  wordsTyped: number;
}

export function useActivityTracking({
  userId,
  projectId,
  documentId,
  isActive
}: UseActivityTrackingProps) {
  const [activityStats, setActivityStats] = useState<ActivityStats>({
    currentWPM: 0,
    averageWPM: 0,
    sessionDuration: 0,
    charactersTyped: 0,
    wordsTyped: 0
  });
  
  const [writingPattern, setWritingPattern] = useState<WritingPattern | null>(null);
  const [insights, setInsights] = useState<WritingInsight[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyWritingStats[]>([]);
  
  const lastWordCount = useRef(0);
  const updateInterval = useRef<NodeJS.Timeout | null>(null);

  // Start/stop session based on isActive
  useEffect(() => {
    if (isActive && userId && projectId && documentId) {
      userActivityAnalyzer.startSession(userId, projectId, documentId);
      
      // Update stats every second
      updateInterval.current = setInterval(() => {
        const stats = userActivityAnalyzer.getSessionStats();
        if (stats) {
          setActivityStats({
            currentWPM: stats.currentWPM,
            averageWPM: stats.averageWPM,
            sessionDuration: stats.duration,
            charactersTyped: stats.charactersTyped,
            wordsTyped: stats.wordsTyped
          });
        }
      }, 1000);
    } else {
      if (updateInterval.current) {
        clearInterval(updateInterval.current);
        updateInterval.current = null;
      }
      
      userActivityAnalyzer.endSession();
    }

    return () => {
      if (updateInterval.current) {
        clearInterval(updateInterval.current);
      }
      userActivityAnalyzer.endSession();
    };
  }, [isActive, userId, projectId, documentId]);

  // Load writing pattern and insights
  useEffect(() => {
    if (userId) {
      const loadAnalytics = async () => {
        try {
          const [pattern, insightsData, dailyData] = await Promise.all([
            userActivityAnalyzer.analyzeWritingPattern(userId),
            userActivityAnalyzer.generateWritingInsights(userId),
            userActivityAnalyzer.getDailyStats(userId, 30)
          ]);
          
          setWritingPattern(pattern);
          setInsights(insightsData);
          setDailyStats(dailyData);
        } catch (error) {
          console.error('Error loading writing analytics:', error);
        }
      };

      loadAnalytics();
    }
  }, [userId]);

  // Track keystrokes
  const recordKeystroke = (isBackspace: boolean = false, isWordComplete: boolean = false) => {
    if (isActive) {
      userActivityAnalyzer.recordKeystroke(isBackspace, isWordComplete);
    }
  };

  // Track word count changes
  const updateWordCount = (newWordCount: number) => {
    if (isActive && newWordCount !== lastWordCount.current) {
      const wordsAdded = newWordCount - lastWordCount.current;
      if (wordsAdded > 0) {
        // Record word completion
        for (let i = 0; i < wordsAdded; i++) {
          recordKeystroke(false, true);
        }
      }
      lastWordCount.current = newWordCount;
    }
  };

  // Record pause (when user stops typing for a while)
  const recordPause = (reason?: 'thinking' | 'distraction' | 'break') => {
    if (isActive) {
      userActivityAnalyzer.recordPause(reason);
    }
  };

  // Get current WPM
  const getCurrentWPM = () => {
    return userActivityAnalyzer.getCurrentWPM();
  };

  // Refresh analytics
  const refreshAnalytics = async () => {
    if (userId) {
      try {
        const [pattern, insightsData, dailyData] = await Promise.all([
          userActivityAnalyzer.analyzeWritingPattern(userId),
          userActivityAnalyzer.generateWritingInsights(userId),
          userActivityAnalyzer.getDailyStats(userId, 30)
        ]);
        
        setWritingPattern(pattern);
        setInsights(insightsData);
        setDailyStats(dailyData);
      } catch (error) {
        console.error('Error refreshing analytics:', error);
      }
    }
  };

  return {
    activityStats,
    writingPattern,
    insights,
    dailyStats,
    recordKeystroke,
    updateWordCount,
    recordPause,
    getCurrentWPM,
    refreshAnalytics
  };
}