import { useState, useEffect, useCallback, useRef } from 'react';
import { writingStatsService, type DailyWritingStats, type WritingStreak, type WritingSession } from '~/lib/writing-stats';

export interface WritingGoal {
  type: 'daily' | 'weekly' | 'monthly' | 'project';
  targetWords: number;
  targetDays?: number; // For streaks
  deadline?: Date;
  description?: string;
}

export interface WritingStatsHookReturn {
  // Data
  todayStats: DailyWritingStats | null;
  streakInfo: WritingStreak | null;
  currentSession: WritingSession | null;
  sessionDuration: number;
  
  // States
  loading: boolean;
  error: string | null;
  isSessionActive: boolean;
  
  // Session Management
  startSession: (projectId: string, documentId: string, currentWordCount?: number) => Promise<void>;
  endSession: () => Promise<WritingSession | null>;
  updateSession: (currentWordCount: number, charactersTyped?: number, backspacesPressed?: number) => void;
  
  // Goals & Targets
  setDailyTarget: (targetWords: number) => Promise<void>;
  getDailyProgress: () => { percentage: number; color: string; status: 'incomplete' | 'on-track' | 'exceeded' };
  
  // Analytics
  getWritingVelocity: () => number; // Words per minute for current session
  getSessionStats: () => { wordsWritten: number; timeElapsed: number; averageWPM: number };
  getWeeklyProgress: () => Promise<{ totalWords: number; totalDays: number; averageDaily: number }>;
  
  // Utilities
  refresh: () => Promise<void>;
  formatDuration: (seconds: number) => string;
  getStreakMessage: () => string;
  isTargetMet: () => boolean;
}

export function useWritingStats(userId: string): WritingStatsHookReturn {
  // Core state
  const [todayStats, setTodayStats] = useState<DailyWritingStats | null>(null);
  const [streakInfo, setStreakInfo] = useState<WritingStreak | null>(null);
  const [currentSession, setCurrentSession] = useState<WritingSession | null>(null);
  const [sessionDuration, setSessionDuration] = useState(0);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  
  // Refs for cleanup
  const sessionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize and load data
  useEffect(() => {
    if (!userId || userId === 'undefined') {
      setLoading(false);
      return;
    }
    
    loadWritingStats();
    
    // Check for existing active session
    const activeSession = writingStatsService.getCurrentSession();
    if (activeSession) {
      setCurrentSession(activeSession);
      setIsSessionActive(true);
      setSessionDuration(writingStatsService.getCurrentSessionDuration());
      startSessionTimer();
    }
    
    return () => {
      cleanup();
    };
  }, [userId]);

  // Session timer effect
  useEffect(() => {
    if (isSessionActive) {
      startSessionTimer();
    } else {
      stopSessionTimer();
    }
    
    return () => stopSessionTimer();
  }, [isSessionActive]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    if (!userId || userId === 'undefined') return;
    
    const scheduleRefresh = () => {
      refreshTimeoutRef.current = setTimeout(() => {
        loadWritingStats();
        scheduleRefresh(); // Schedule next refresh
      }, 5 * 60 * 1000); // 5 minutes
    };
    
    scheduleRefresh();
    
    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [userId]);

  const cleanup = useCallback(() => {
    stopSessionTimer();
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }
  }, []);

  const startSessionTimer = useCallback(() => {
    stopSessionTimer(); // Clear any existing timer
    
    sessionIntervalRef.current = setInterval(() => {
      const duration = writingStatsService.getCurrentSessionDuration();
      setSessionDuration(duration);
      
      // Update current session data
      const session = writingStatsService.getCurrentSession();
      if (session) {
        setCurrentSession({ ...session });
      }
    }, 1000);
  }, []);

  const stopSessionTimer = useCallback(() => {
    if (sessionIntervalRef.current) {
      clearInterval(sessionIntervalRef.current);
      sessionIntervalRef.current = null;
    }
  }, []);

  const loadWritingStats = useCallback(async () => {
    if (!userId || userId === 'undefined') {
      setError('User ID not available');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      setLoading(true);
      
      const [stats, streak] = await Promise.all([
        writingStatsService.getTodayStats(userId),
        writingStatsService.getWritingStreak(userId)
      ]);
      
      setTodayStats(stats);
      setStreakInfo(streak);
    } catch (err) {
      console.error('Error loading writing stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load writing statistics');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const startSession = useCallback(async (
    projectId: string, 
    documentId: string, 
    currentWordCount: number = 0
  ) => {
    if (!userId || userId === 'undefined') {
      throw new Error('User ID not available');
    }

    try {
      await writingStatsService.startSession(userId, projectId, documentId, currentWordCount);
      
      const session = writingStatsService.getCurrentSession();
      setCurrentSession(session);
      setIsSessionActive(true);
      setSessionDuration(0);
      
    } catch (err) {
      console.error('Error starting writing session:', err);
      throw err;
    }
  }, [userId]);

  const endSession = useCallback(async (): Promise<WritingSession | null> => {
    try {
      const completedSession = await writingStatsService.endSession();
      
      setCurrentSession(null);
      setIsSessionActive(false);
      setSessionDuration(0);
      
      // Refresh stats to reflect the completed session
      await loadWritingStats();
      
      return completedSession;
    } catch (err) {
      console.error('Error ending writing session:', err);
      throw err;
    }
  }, [loadWritingStats]);

  const updateSession = useCallback((
    currentWordCount: number, 
    charactersTyped: number = 0, 
    backspacesPressed: number = 0
  ) => {
    if (!isSessionActive) return;
    
    writingStatsService.updateSession(currentWordCount, charactersTyped, backspacesPressed);
    
    // Update local session state
    const session = writingStatsService.getCurrentSession();
    if (session) {
      setCurrentSession({ ...session });
    }
  }, [isSessionActive]);

  const setDailyTarget = useCallback(async (targetWords: number) => {
    if (!userId || userId === 'undefined') {
      throw new Error('User ID not available');
    }

    try {
      await writingStatsService.setDailyTarget(userId, targetWords);
      await loadWritingStats(); // Refresh to get updated target
    } catch (err) {
      console.error('Error setting daily target:', err);
      throw err;
    }
  }, [userId, loadWritingStats]);

  const getDailyProgress = useCallback(() => {
    if (!todayStats) {
      return { percentage: 0, color: 'bg-gray-500', status: 'incomplete' as const };
    }
    
    const percentage = Math.min(100, (todayStats.totalWords / todayStats.targetWords) * 100);
    
    let color = 'bg-gray-500';
    let status: 'incomplete' | 'on-track' | 'exceeded' = 'incomplete';
    
    if (percentage >= 100) {
      color = 'bg-green-500';
      status = 'exceeded';
    } else if (percentage >= 75) {
      color = 'bg-blue-500';
      status = 'on-track';
    } else if (percentage >= 50) {
      color = 'bg-yellow-500';
      status = 'on-track';
    } else {
      color = 'bg-purple-500';
      status = 'incomplete';
    }
    
    return { percentage, color, status };
  }, [todayStats]);

  const getWritingVelocity = useCallback(() => {
    if (!currentSession || sessionDuration < 60) return 0;
    
    const wordsPerSecond = currentSession.wordsWritten / sessionDuration;
    return Math.round(wordsPerSecond * 60); // Convert to WPM
  }, [currentSession, sessionDuration]);

  const getSessionStats = useCallback(() => {
    if (!currentSession) {
      return { wordsWritten: 0, timeElapsed: 0, averageWPM: 0 };
    }
    
    return {
      wordsWritten: currentSession.wordsWritten,
      timeElapsed: sessionDuration,
      averageWPM: getWritingVelocity()
    };
  }, [currentSession, sessionDuration, getWritingVelocity]);

  const getWeeklyProgress = useCallback(async () => {
    // This would require additional service methods
    // For now, return placeholder data based on today's stats
    if (!todayStats) {
      return { totalWords: 0, totalDays: 0, averageDaily: 0 };
    }
    
    // Simplified calculation - in real implementation, we'd fetch week's data
    return {
      totalWords: todayStats.totalWords,
      totalDays: todayStats.totalWords > 0 ? 1 : 0,
      averageDaily: todayStats.totalWords
    };
  }, [todayStats]);

  const formatDuration = useCallback((seconds: number) => {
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
  }, []);

  const getStreakMessage = useCallback(() => {
    if (!streakInfo) return '';
    
    const current = streakInfo.currentStreak;
    const longest = streakInfo.longestStreak;
    
    if (current === 0) return 'Start your writing streak today!';
    if (current === 1) return 'Great start! Keep the momentum going.';
    if (current < 7) return `${current} days strong! Building consistency.`;
    if (current < 30) return `${current} days streak! You\'re on fire! 🔥`;
    if (current >= longest) return `${current} days - New personal record! 🏆`;
    
    return `${current} days streak! Keep pushing towards your best of ${longest}.`;
  }, [streakInfo]);

  const isTargetMet = useCallback(() => {
    return todayStats?.targetMet || false;
  }, [todayStats]);

  const refresh = useCallback(async () => {
    await loadWritingStats();
  }, [loadWritingStats]);

  return {
    // Data
    todayStats,
    streakInfo,
    currentSession,
    sessionDuration,
    
    // States
    loading,
    error,
    isSessionActive,
    
    // Session Management
    startSession,
    endSession,
    updateSession,
    
    // Goals & Targets
    setDailyTarget,
    getDailyProgress,
    
    // Analytics
    getWritingVelocity,
    getSessionStats,
    getWeeklyProgress,
    
    // Utilities
    refresh,
    formatDuration,
    getStreakMessage,
    isTargetMet
  };
}