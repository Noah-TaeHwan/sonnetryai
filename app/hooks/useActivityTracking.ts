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
  // 🚧 활동 추적 기능 제어 (typing_sessions 테이블 존재하지 않아 임시 비활성화)
  const isActivityTrackingEnabled = import.meta.env.VITE_ENABLE_ACTIVITY_TRACKING === 'true';
  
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
    // 🚧 활동 추적이 비활성화된 경우 세션 시작하지 않음
    if (!isActivityTrackingEnabled) {
      return;
    }
    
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
  }, [isActive, userId, projectId, documentId, isActivityTrackingEnabled]);

  // Load writing pattern and insights
  useEffect(() => {
    // 🚧 활동 추적이 비활성화된 경우 분석 데이터 로드하지 않음 (무한 로그 방지)
    if (!isActivityTrackingEnabled || !userId) {
      return;
    }
    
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
  }, [userId, isActivityTrackingEnabled]);

  // Track keystrokes
  const recordKeystroke = (isBackspace: boolean = false, isWordComplete: boolean = false) => {
    if (isActivityTrackingEnabled && isActive) {
      userActivityAnalyzer.recordKeystroke(isBackspace, isWordComplete);
    }
  };

  // Track word count changes
  const updateWordCount = (newWordCount: number) => {
    if (isActivityTrackingEnabled && isActive && newWordCount !== lastWordCount.current) {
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
    if (isActivityTrackingEnabled && isActive) {
      userActivityAnalyzer.recordPause(reason);
    }
  };

  // Get current WPM
  const getCurrentWPM = () => {
    if (!isActivityTrackingEnabled) return 0;
    return userActivityAnalyzer.getCurrentWPM();
  };

  // Refresh analytics
  const refreshAnalytics = async () => {
    // 🚧 활동 추적이 비활성화된 경우 분석 데이터 새로고침하지 않음
    if (!isActivityTrackingEnabled || !userId) {
      return;
    }
    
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