import { supabase } from './supabase';
import { GracefulDegradationService } from './graceful-degradation';

export interface TypingSession {
  id?: string;
  userId: string;
  projectId: string;
  documentId: string;
  startTime: Date;
  endTime: Date;
  duration: number; // in seconds
  charactersTyped: number;
  wordsTyped: number;
  backspaces: number;
  pauses: TypingPause[];
  averageWPM: number;
  peakWPM: number;
  consistency: number; // 0-100 score
  createdAt?: Date;
}

export interface TypingPause {
  startTime: Date;
  duration: number; // in seconds
  reason?: 'thinking' | 'distraction' | 'break';
}

export interface WritingPattern {
  userId: string;
  preferredWritingHours: number[]; // 0-23 hours
  averageSessionDuration: number;
  peakProductivityHour: number;
  consistencyScore: number;
  writingStreak: number;
  totalWritingDays: number;
  averageWPM: number;
  improvementTrend: 'improving' | 'stable' | 'declining';
  lastAnalyzed: Date;
}

export interface DailyWritingStats {
  date: string;
  totalTime: number; // in seconds
  wordsWritten: number;
  sessions: number;
  averageWPM: number;
  peakWPM: number;
  consistency: number;
  focusTime: number; // time in focus mode
}

export interface WeeklyWritingStats {
  weekStart: string;
  totalTime: number;
  wordsWritten: number;
  sessions: number;
  averageWPM: number;
  consistency: number;
  mostProductiveDay: string;
  writingDays: number;
}

export interface WritingInsight {
  type: 'productivity' | 'pattern' | 'improvement' | 'streak' | 'milestone';
  title: string;
  description: string;
  actionable: boolean;
  suggestion?: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
}

class UserActivityAnalyzer {
  private currentSession: TypingSession | null = null;
  private sessionStartTime: Date | null = null;
  private lastKeystroke: Date | null = null;
  private charactersInSession = 0;
  private wordsInSession = 0;
  private backspacesInSession = 0;
  private pausesInSession: TypingPause[] = [];
  private currentPause: TypingPause | null = null;
  private wpmSamples: number[] = [];
  private keystrokeBuffer: Date[] = [];

  startSession(userId: string, projectId: string, documentId: string): void {
    this.endSession(); // End any existing session

    this.currentSession = {
      userId,
      projectId,
      documentId,
      startTime: new Date(),
      endTime: new Date(), // Will be updated when session ends
      duration: 0,
      charactersTyped: 0,
      wordsTyped: 0,
      backspaces: 0,
      pauses: [],
      averageWPM: 0,
      peakWPM: 0,
      consistency: 0
    };

    this.sessionStartTime = new Date();
    this.lastKeystroke = null;
    this.charactersInSession = 0;
    this.wordsInSession = 0;
    this.backspacesInSession = 0;
    this.pausesInSession = [];
    this.currentPause = null;
    this.wpmSamples = [];
    this.keystrokeBuffer = [];
  }

  recordKeystroke(isBackspace: boolean = false, isWordComplete: boolean = false): void {
    if (!this.currentSession) return;

    const now = new Date();
    this.keystrokeBuffer.push(now);

    // Keep only last 60 seconds of keystrokes for WPM calculation
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    this.keystrokeBuffer = this.keystrokeBuffer.filter(time => time >= oneMinuteAgo);

    // End any current pause
    if (this.currentPause) {
      this.currentPause.duration = Math.floor((now.getTime() - this.currentPause.startTime.getTime()) / 1000);
      this.pausesInSession.push(this.currentPause);
      this.currentPause = null;
    }

    if (isBackspace) {
      this.backspacesInSession++;
    } else {
      this.charactersInSession++;
      if (isWordComplete) {
        this.wordsInSession++;
      }
    }

    // Calculate current WPM
    const currentWPM = this.calculateCurrentWPM();
    if (currentWPM > 0) {
      this.wpmSamples.push(currentWPM);
    }

    this.lastKeystroke = now;
  }

  recordPause(reason?: 'thinking' | 'distraction' | 'break'): void {
    if (!this.currentSession || this.currentPause) return;

    this.currentPause = {
      startTime: new Date(),
      duration: 0,
      reason
    };
  }

  async endSession(): Promise<TypingSession | null> {
    if (!this.currentSession) return null;

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - this.currentSession.startTime.getTime()) / 1000);

    // End any current pause
    if (this.currentPause) {
      this.currentPause.duration = Math.floor((endTime.getTime() - this.currentPause.startTime.getTime()) / 1000);
      this.pausesInSession.push(this.currentPause);
      this.currentPause = null;
    }

    // Calculate final statistics
    const averageWPM = this.wpmSamples.length > 0 
      ? Math.round(this.wpmSamples.reduce((sum, wpm) => sum + wpm, 0) / this.wpmSamples.length)
      : 0;
    const peakWPM = this.wpmSamples.length > 0 ? Math.max(...this.wpmSamples) : 0;
    const consistency = this.calculateConsistency();

    // Update session
    this.currentSession.endTime = endTime;
    this.currentSession.duration = duration;
    this.currentSession.charactersTyped = this.charactersInSession;
    this.currentSession.wordsTyped = this.wordsInSession;
    this.currentSession.backspaces = this.backspacesInSession;
    this.currentSession.pauses = [...this.pausesInSession];
    this.currentSession.averageWPM = averageWPM;
    this.currentSession.peakWPM = peakWPM;
    this.currentSession.consistency = consistency;

    // Save to database
    await this.saveTypingSession(this.currentSession);

    const completedSession = { ...this.currentSession };
    this.currentSession = null;

    return completedSession;
  }

  getCurrentWPM(): number {
    return this.calculateCurrentWPM();
  }

  getSessionStats(): {
    duration: number;
    charactersTyped: number;
    wordsTyped: number;
    currentWPM: number;
    averageWPM: number;
  } | null {
    if (!this.currentSession) return null;

    const duration = Math.floor((new Date().getTime() - this.currentSession.startTime.getTime()) / 1000);
    const currentWPM = this.calculateCurrentWPM();
    const averageWPM = this.wpmSamples.length > 0 
      ? Math.round(this.wpmSamples.reduce((sum, wpm) => sum + wpm, 0) / this.wpmSamples.length)
      : 0;

    return {
      duration,
      charactersTyped: this.charactersInSession,
      wordsTyped: this.wordsInSession,
      currentWPM,
      averageWPM
    };
  }

  private calculateCurrentWPM(): number {
    if (this.keystrokeBuffer.length < 2) return 0;

    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    const recentKeystrokes = this.keystrokeBuffer.filter(time => time >= oneMinuteAgo);
    
    if (recentKeystrokes.length === 0) return 0;

    // Estimate words (assuming average 5 characters per word)
    const estimatedWords = recentKeystrokes.length / 5;
    const timeSpan = Math.min(60, (now.getTime() - recentKeystrokes[0].getTime()) / 1000);
    
    return Math.round((estimatedWords / timeSpan) * 60);
  }

  private calculateConsistency(): number {
    if (this.wpmSamples.length < 2) return 100;

    const mean = this.wpmSamples.reduce((sum, wpm) => sum + wpm, 0) / this.wpmSamples.length;
    const variance = this.wpmSamples.reduce((sum, wpm) => sum + Math.pow(wpm - mean, 2), 0) / this.wpmSamples.length;
    const standardDeviation = Math.sqrt(variance);
    
    // Lower standard deviation = higher consistency
    // Normalize to 0-100 scale
    const consistencyScore = Math.max(0, 100 - (standardDeviation / mean) * 100);
    return Math.round(consistencyScore);
  }

  private async saveTypingSession(session: TypingSession): Promise<void> {
    try {
      const { error } = await (supabase as any)
        .from('typing_sessions')
        .insert({
          user_id: session.userId,
          project_id: session.projectId,
          document_id: session.documentId,
          start_time: session.startTime.toISOString(),
          end_time: session.endTime.toISOString(),
          duration: session.duration,
          characters_typed: session.charactersTyped,
          words_typed: session.wordsTyped,
          backspaces: session.backspaces,
          pauses: session.pauses,
          average_wpm: session.averageWPM,
          peak_wpm: session.peakWPM,
          consistency: session.consistency
        });

      if (error) {
        // If typing_sessions table doesn't exist, silently ignore in development
        if (error.code === 'PGRST205' && process.env.NODE_ENV === 'development') {
          return;
        }
        // 🚧 typing_sessions 테이블 관련 에러 로그 조용히 처리 (무한 로그 방지)
        if (error.message?.includes('typing_sessions') || error.code === '42P01') {
          return;
        }
        console.error('Error saving typing session:', error);
      }
    } catch (error) {
      console.error('Error saving typing session:', error);
    }
  }

  async analyzeWritingPattern(userId: string): Promise<WritingPattern> {
    try {
      // Get typing sessions from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: sessions, error } = await (supabase as any)
        .from('typing_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('start_time', thirtyDaysAgo.toISOString())
        .order('start_time', { ascending: false });

      if (error) {
        // If typing_sessions table doesn't exist, return default pattern silently
        if (error.code === 'PGRST205') {
          return this.getDefaultPattern(userId);
        }
        // 🚧 typing_sessions 테이블 관련 에러 로그 조용히 처리 (무한 로그 방지)
        if (error.message?.includes('typing_sessions') || error.code === '42P01') {
          return this.getDefaultPattern(userId);
        }
        console.error('Error fetching typing sessions:', error);
        return this.getDefaultPattern(userId);
      }

      return this.calculateWritingPattern(userId, sessions || []);
    } catch (error) {
      console.error('Error analyzing writing pattern:', error);
      return this.getDefaultPattern(userId);
    }
  }

  private calculateWritingPattern(userId: string, sessions: any[]): WritingPattern {
    if (sessions.length === 0) {
      return this.getDefaultPattern(userId);
    }

    // Analyze preferred writing hours
    const hourCounts = new Array(24).fill(0);
    sessions.forEach(session => {
      const hour = new Date(session.start_time).getHours();
      hourCounts[hour]++;
    });

    const preferredWritingHours = hourCounts
      .map((count, hour) => ({ hour, count }))
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map(item => item.hour);

    const peakProductivityHour = hourCounts.indexOf(Math.max(...hourCounts));

    // Calculate averages
    const averageSessionDuration = sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length;
    const averageWPM = sessions.reduce((sum, s) => sum + s.average_wpm, 0) / sessions.length;
    const consistencyScore = sessions.reduce((sum, s) => sum + s.consistency, 0) / sessions.length;

    // Calculate writing streak
    const writingDays = this.getWritingDays(sessions);
    const writingStreak = this.calculateWritingStreak(sessions);

    // Determine improvement trend
    const recentSessions = sessions.slice(0, Math.min(10, sessions.length));
    const olderSessions = sessions.slice(-Math.min(10, sessions.length));
    const recentAvgWPM = recentSessions.reduce((sum, s) => sum + s.average_wpm, 0) / recentSessions.length;
    const olderAvgWPM = olderSessions.reduce((sum, s) => sum + s.average_wpm, 0) / olderSessions.length;
    
    let improvementTrend: 'improving' | 'stable' | 'declining' = 'stable';
    if (recentAvgWPM > olderAvgWPM * 1.1) {
      improvementTrend = 'improving';
    } else if (recentAvgWPM < olderAvgWPM * 0.9) {
      improvementTrend = 'declining';
    }

    return {
      userId,
      preferredWritingHours,
      averageSessionDuration,
      peakProductivityHour,
      consistencyScore,
      writingStreak,
      totalWritingDays: writingDays.length,
      averageWPM,
      improvementTrend,
      lastAnalyzed: new Date()
    };
  }

  private getWritingDays(sessions: any[]): string[] {
    const days = new Set<string>();
    sessions.forEach(session => {
      const date = new Date(session.start_time).toISOString().split('T')[0];
      days.add(date);
    });
    return Array.from(days).sort();
  }

  private calculateWritingStreak(sessions: any[]): number {
    const writingDays = this.getWritingDays(sessions);
    if (writingDays.length === 0) return 0;

    let streak = 1;
    const today = new Date().toISOString().split('T')[0];
    
    // Check if user wrote today or yesterday
    if (!writingDays.includes(today)) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      if (!writingDays.includes(yesterdayStr)) {
        return 0; // Streak is broken
      }
    }

    // Count consecutive days backwards from most recent
    for (let i = writingDays.length - 2; i >= 0; i--) {
      const currentDate = new Date(writingDays[i + 1]);
      const previousDate = new Date(writingDays[i]);
      const dayDiff = Math.floor((currentDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (dayDiff === 1) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  private getDefaultPattern(userId: string): WritingPattern {
    return {
      userId,
      preferredWritingHours: [],
      averageSessionDuration: 0,
      peakProductivityHour: 9, // Default to 9 AM
      consistencyScore: 0,
      writingStreak: 0,
      totalWritingDays: 0,
      averageWPM: 0,
      improvementTrend: 'stable',
      lastAnalyzed: new Date()
    };
  }

  async generateWritingInsights(userId: string): Promise<WritingInsight[]> {
    const pattern = await this.analyzeWritingPattern(userId);
    const insights: WritingInsight[] = [];

    // Productivity insights
    if (pattern.peakProductivityHour && pattern.preferredWritingHours.length > 0) {
      insights.push({
        type: 'productivity',
        title: 'Peak Productivity Time',
        description: `Your most productive writing hour is ${pattern.peakProductivityHour}:00. Consider scheduling important writing sessions during this time.`,
        actionable: true,
        suggestion: `Block ${pattern.peakProductivityHour}:00-${pattern.peakProductivityHour + 1}:00 for focused writing.`,
        priority: 'medium',
        createdAt: new Date()
      });
    }

    // Improvement trend insights
    if (pattern.improvementTrend === 'improving') {
      insights.push({
        type: 'improvement',
        title: 'Writing Speed Improving',
        description: `Your average WPM has increased recently. Keep up the great work!`,
        actionable: false,
        priority: 'low',
        createdAt: new Date()
      });
    } else if (pattern.improvementTrend === 'declining') {
      insights.push({
        type: 'improvement',
        title: 'Writing Speed Declining',
        description: `Your typing speed has decreased recently. Consider taking breaks or practicing typing exercises.`,
        actionable: true,
        suggestion: 'Try shorter, more frequent writing sessions to maintain focus.',
        priority: 'medium',
        createdAt: new Date()
      });
    }

    // Streak insights
    if (pattern.writingStreak >= 7) {
      insights.push({
        type: 'streak',
        title: 'Writing Streak Achievement',
        description: `Congratulations! You've maintained a ${pattern.writingStreak}-day writing streak.`,
        actionable: false,
        priority: 'low',
        createdAt: new Date()
      });
    } else if (pattern.writingStreak === 0 && pattern.totalWritingDays > 0) {
      insights.push({
        type: 'streak',
        title: 'Restart Your Writing Streak',
        description: 'Your writing streak has been broken. Start a new one today!',
        actionable: true,
        suggestion: 'Set a small daily writing goal to rebuild your habit.',
        priority: 'high',
        createdAt: new Date()
      });
    }

    // Consistency insights
    if (pattern.consistencyScore < 60) {
      insights.push({
        type: 'pattern',
        title: 'Improve Writing Consistency',
        description: 'Your writing speed varies significantly during sessions.',
        actionable: true,
        suggestion: 'Try maintaining a steady pace rather than rushing through sections.',
        priority: 'medium',
        createdAt: new Date()
      });
    }

    return insights;
  }

  async getDailyStats(userId: string, days: number = 30): Promise<DailyWritingStats[]> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data: sessions, error } = await (supabase as any)
        .from('typing_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('start_time', startDate.toISOString())
        .order('start_time', { ascending: true });

      if (error) {
        // If typing_sessions table doesn't exist, return empty array silently
        if (error.code === 'PGRST205') {
          return [];
        }
        // 🚧 typing_sessions 테이블 관련 에러 로그 조용히 처리 (무한 로그 방지)
        if (error.message?.includes('typing_sessions') || error.code === '42P01') {
          return [];
        }
        console.error('Error fetching daily stats:', error);
        return [];
      }

      return this.aggregateDailyStats(sessions || []);
    } catch (error) {
      console.error('Error getting daily stats:', error);
      return [];
    }
  }

  private aggregateDailyStats(sessions: any[]): DailyWritingStats[] {
    const dailyMap = new Map<string, DailyWritingStats>();

    sessions.forEach(session => {
      const date = new Date(session.start_time).toISOString().split('T')[0];
      
      if (!dailyMap.has(date)) {
        dailyMap.set(date, {
          date,
          totalTime: 0,
          wordsWritten: 0,
          sessions: 0,
          averageWPM: 0,
          peakWPM: 0,
          consistency: 0,
          focusTime: 0
        });
      }

      const stats = dailyMap.get(date)!;
      stats.totalTime += session.duration;
      stats.wordsWritten += session.words_typed;
      stats.sessions++;
      stats.averageWPM = (stats.averageWPM * (stats.sessions - 1) + session.average_wpm) / stats.sessions;
      stats.peakWPM = Math.max(stats.peakWPM, session.peak_wpm);
      stats.consistency = (stats.consistency * (stats.sessions - 1) + session.consistency) / stats.sessions;
    });

    return Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  }
}

export const userActivityAnalyzer = new UserActivityAnalyzer();