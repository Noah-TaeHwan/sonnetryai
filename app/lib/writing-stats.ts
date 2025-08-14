import { supabase } from './supabase';
import type { Profile } from './database.types';

export interface WritingSession {
  id: string;
  userId: string;
  projectId: string;
  documentId: string;
  startTime: Date;
  endTime?: Date;
  wordsWritten: number;
  charactersTyped: number;
  backspacesPressed: number;
  sessionType: 'writing' | 'editing' | 'reviewing';
  metadata?: {
    averageWPM?: number;
    peakWPM?: number;
    pauseCount?: number;
    totalPauseTime?: number;
  };
}

export interface DailyWritingStats {
  date: string;
  totalWords: number;
  totalTime: number; // in seconds
  sessionCount: number;
  averageWPM: number;
  streak: number;
  targetWords: number;
  targetMet: boolean;
}

export interface WritingStreak {
  currentStreak: number;
  longestStreak: number;
  lastWritingDate: string | null;
}

export class WritingStatsService {
  private static instance: WritingStatsService;
  private activeSession: WritingSession | null = null;
  private sessionStartTime: Date | null = null;
  private initialWordCount: number = 0;

  static getInstance(): WritingStatsService {
    if (!WritingStatsService.instance) {
      WritingStatsService.instance = new WritingStatsService();
    }
    return WritingStatsService.instance;
  }

  // Start a new writing session
  async startSession(
    userId: string, 
    projectId: string, 
    documentId: string, 
    currentWordCount: number
  ): Promise<void> {
    if (this.activeSession) {
      await this.endSession();
    }

    this.sessionStartTime = new Date();
    this.initialWordCount = currentWordCount;
    
    this.activeSession = {
      id: crypto.randomUUID(),
      userId,
      projectId,
      documentId,
      startTime: this.sessionStartTime,
      wordsWritten: 0,
      charactersTyped: 0,
      backspacesPressed: 0,
      sessionType: 'writing'
    };
  }

  // Update current session with typing activity
  updateSession(currentWordCount: number, charactersTyped: number = 0, backspacesPressed: number = 0): void {
    if (!this.activeSession) return;

    this.activeSession.wordsWritten = Math.max(0, currentWordCount - this.initialWordCount);
    this.activeSession.charactersTyped += charactersTyped;
    this.activeSession.backspacesPressed += backspacesPressed;
  }

  // End the current session and save to database
  async endSession(): Promise<WritingSession | null> {
    if (!this.activeSession || !this.sessionStartTime) return null;

    const endTime = new Date();
    const sessionDuration = (endTime.getTime() - this.sessionStartTime.getTime()) / 1000; // seconds
    
    this.activeSession.endTime = endTime;
    
    // Calculate WPM if session was long enough
    if (sessionDuration > 60) { // At least 1 minute
      const averageWPM = (this.activeSession.wordsWritten / sessionDuration) * 60;
      this.activeSession.metadata = {
        ...this.activeSession.metadata,
        averageWPM: Math.round(averageWPM * 100) / 100
      };
    }

    // Save session to user's writing stats
    await this.saveSessionToProfile(this.activeSession);

    const completedSession = { ...this.activeSession };
    this.activeSession = null;
    this.sessionStartTime = null;
    this.initialWordCount = 0;

    return completedSession;
  }

  // Get today's writing statistics
  async getTodayStats(userId: string): Promise<DailyWritingStats> {
    if (!userId || userId === 'undefined') {
      const today = new Date().toISOString().split('T')[0];
      return this.getEmptyDayStats(today);
    }

    const today = new Date().toISOString().split('T')[0];
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('writing_stats')
      .eq('id', userId)
      .single();

    if (!profile?.writing_stats) {
      return this.getEmptyDayStats(today);
    }

    const writingStats = profile.writing_stats as any;
    const dailyStats = writingStats.dailyStats || {};
    const todayStats = dailyStats[today];

    if (!todayStats) {
      return this.getEmptyDayStats(today);
    }

    return {
      date: today,
      totalWords: todayStats.totalWords || 0,
      totalTime: todayStats.totalTime || 0,
      sessionCount: todayStats.sessionCount || 0,
      averageWPM: todayStats.averageWPM || 0,
      streak: await this.calculateCurrentStreak(userId),
      targetWords: writingStats.dailyTarget || 1000,
      targetMet: (todayStats.totalWords || 0) >= (writingStats.dailyTarget || 1000)
    };
  }

  // Get writing streak information
  async getWritingStreak(userId: string): Promise<WritingStreak> {
    if (!userId || userId === 'undefined') {
      return {
        current: 0,
        longest: 0,
        lastWritingDate: null
      };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('writing_stats')
      .eq('id', userId)
      .single();

    if (!profile?.writing_stats) {
      return {
        currentStreak: 0,
        longestStreak: 0,
        lastWritingDate: null
      };
    }

    const writingStats = profile.writing_stats as any;
    return {
      currentStreak: await this.calculateCurrentStreak(userId),
      longestStreak: writingStats.longestStreak || 0,
      lastWritingDate: writingStats.lastWritingDate || null
    };
  }

  // Calculate current writing streak
  private async calculateCurrentStreak(userId: string): Promise<number> {
    const { data: profile } = await supabase
      .from('profiles')
      .select('writing_stats')
      .eq('id', userId)
      .single();

    if (!profile?.writing_stats) return 0;

    const writingStats = profile.writing_stats as any;
    const dailyStats = writingStats.dailyStats || {};
    
    let streak = 0;
    const today = new Date();
    
    // Check backwards from today
    for (let i = 0; i < 365; i++) { // Max 1 year lookback
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const dateStr = checkDate.toISOString().split('T')[0];
      
      const dayStats = dailyStats[dateStr];
      
      // If this day has writing activity (at least some words)
      if (dayStats && dayStats.totalWords > 0) {
        streak++;
      } else if (i === 0) {
        // If today has no writing, streak is 0
        break;
      } else if (i === 1) {
        // If yesterday has no writing, check if today has writing
        const todayStats = dailyStats[today.toISOString().split('T')[0]];
        if (!todayStats || todayStats.totalWords === 0) {
          break;
        }
      } else {
        // Gap found, streak ends
        break;
      }
    }
    
    return streak;
  }

  // Save session data to user profile
  private async saveSessionToProfile(session: WritingSession): Promise<void> {
    const { data: profile } = await supabase
      .from('profiles')
      .select('writing_stats')
      .eq('id', session.userId)
      .single();

    const currentStats = (profile?.writing_stats as any) || {};
    const dailyStats = currentStats.dailyStats || {};
    const today = session.startTime.toISOString().split('T')[0];
    
    // Update today's stats
    const todayStats = dailyStats[today] || {
      totalWords: 0,
      totalTime: 0,
      sessionCount: 0,
      sessions: []
    };

    todayStats.totalWords += session.wordsWritten;
    todayStats.totalTime += session.endTime 
      ? (session.endTime.getTime() - session.startTime.getTime()) / 1000 
      : 0;
    todayStats.sessionCount += 1;
    todayStats.sessions.push({
      id: session.id,
      startTime: session.startTime.toISOString(),
      endTime: session.endTime?.toISOString(),
      wordsWritten: session.wordsWritten,
      duration: session.endTime 
        ? (session.endTime.getTime() - session.startTime.getTime()) / 1000 
        : 0,
      averageWPM: session.metadata?.averageWPM || 0
    });

    // Calculate average WPM for the day
    const totalWPM = todayStats.sessions.reduce((sum: number, s: any) => sum + (s.averageWPM || 0), 0);
    todayStats.averageWPM = todayStats.sessionCount > 0 ? totalWPM / todayStats.sessionCount : 0;

    dailyStats[today] = todayStats;

    // Update overall stats
    const updatedStats = {
      ...currentStats,
      dailyStats,
      lastWritingDate: today,
      totalSessions: (currentStats.totalSessions || 0) + 1,
      totalWords: (currentStats.totalWords || 0) + session.wordsWritten,
      totalTime: (currentStats.totalTime || 0) + todayStats.totalTime,
      dailyTarget: currentStats.dailyTarget || 1000
    };

    // Update longest streak if current is longer
    const currentStreak = await this.calculateCurrentStreak(session.userId);
    if (currentStreak > (currentStats.longestStreak || 0)) {
      updatedStats.longestStreak = currentStreak;
    }

    // Save to database
    await supabase
      .from('profiles')
      .update({ 
        writing_stats: updatedStats,
        updated_at: new Date().toISOString()
      })
      .eq('id', session.userId);
  }

  // Get empty day stats template
  private getEmptyDayStats(date: string): DailyWritingStats {
    return {
      date,
      totalWords: 0,
      totalTime: 0,
      sessionCount: 0,
      averageWPM: 0,
      streak: 0,
      targetWords: 1000,
      targetMet: false
    };
  }

  // Set daily writing target
  async setDailyTarget(userId: string, targetWords: number): Promise<void> {
    const { data: profile } = await supabase
      .from('profiles')
      .select('writing_stats')
      .eq('id', userId)
      .single();

    const currentStats = (profile?.writing_stats as any) || {};
    const updatedStats = {
      ...currentStats,
      dailyTarget: targetWords
    };

    await supabase
      .from('profiles')
      .update({ 
        writing_stats: updatedStats,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);
  }

  // Get current active session info
  getCurrentSession(): WritingSession | null {
    return this.activeSession;
  }

  // Get session duration in seconds
  getCurrentSessionDuration(): number {
    if (!this.sessionStartTime) return 0;
    return (Date.now() - this.sessionStartTime.getTime()) / 1000;
  }
}

// Export singleton instance
export const writingStatsService = WritingStatsService.getInstance();