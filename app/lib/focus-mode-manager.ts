import { supabase } from './supabase';

export interface FocusSession {
  id?: string;
  userId: string;
  projectId: string;
  startTime: Date;
  endTime?: Date;
  duration: number; // in seconds
  initialWordCount: number;
  finalWordCount: number;
  wordsWritten: number;
  distractions: number;
  breaks: FocusBreak[];
  productivity: number; // 0-100 score
  createdAt?: Date;
}

export interface FocusBreak {
  startTime: Date;
  endTime: Date;
  duration: number; // in seconds
  reason?: string;
}

export interface FocusSessionSummary {
  duration: number;
  wordsWritten: number;
  averageWPM: number;
  distractionCount: number;
  breakCount: number;
  productivity: number;
  totalBreakTime: number;
}

export interface FocusStats {
  totalSessions: number;
  totalFocusTime: number; // in seconds
  totalWordsWritten: number;
  averageSessionDuration: number;
  averageProductivity: number;
  bestSession: FocusSession | null;
  recentSessions: FocusSession[];
  dailyStats: DailyFocusStats[];
  weeklyStats: WeeklyFocusStats[];
}

export interface DailyFocusStats {
  date: string;
  sessions: number;
  totalTime: number;
  wordsWritten: number;
  productivity: number;
}

export interface WeeklyFocusStats {
  weekStart: string;
  sessions: number;
  totalTime: number;
  wordsWritten: number;
  productivity: number;
}

class FocusModeManager {
  private currentSession: FocusSession | null = null;
  private sessionTimer: NodeJS.Timeout | null = null;
  private distractionCount = 0;
  private breaks: FocusBreak[] = [];
  private currentBreak: FocusBreak | null = null;

  async startFocusSession(
    userId: string, 
    projectId: string, 
    initialWordCount: number
  ): Promise<FocusSession> {
    // End any existing session
    if (this.currentSession) {
      await this.endFocusSession();
    }

    this.currentSession = {
      userId,
      projectId,
      startTime: new Date(),
      duration: 0,
      initialWordCount,
      finalWordCount: initialWordCount,
      wordsWritten: 0,
      distractions: 0,
      breaks: [],
      productivity: 100
    };

    this.distractionCount = 0;
    this.breaks = [];

    // Start session timer
    this.startSessionTimer();

    return this.currentSession;
  }

  async endFocusSession(finalWordCount?: number): Promise<FocusSessionSummary | null> {
    if (!this.currentSession) return null;

    // Stop timer
    if (this.sessionTimer) {
      clearInterval(this.sessionTimer);
      this.sessionTimer = null;
    }

    // End any active break
    if (this.currentBreak) {
      this.endBreak();
    }

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - this.currentSession.startTime.getTime()) / 1000);
    const wordsWritten = finalWordCount ? finalWordCount - this.currentSession.initialWordCount : 0;
    const totalBreakTime = this.breaks.reduce((total, brk) => total + brk.duration, 0);

    // Calculate productivity score
    const productivity = this.calculateProductivityScore(
      duration,
      this.distractionCount,
      this.breaks.length,
      totalBreakTime
    );

    // Update session
    this.currentSession.endTime = endTime;
    this.currentSession.duration = duration;
    this.currentSession.finalWordCount = finalWordCount || this.currentSession.initialWordCount;
    this.currentSession.wordsWritten = wordsWritten;
    this.currentSession.distractions = this.distractionCount;
    this.currentSession.breaks = [...this.breaks];
    this.currentSession.productivity = productivity;

    // Save to database
    await this.saveFocusSession(this.currentSession);

    // Create summary
    const summary: FocusSessionSummary = {
      duration,
      wordsWritten,
      averageWPM: duration > 0 ? Math.round((wordsWritten / (duration / 60))) : 0,
      distractionCount: this.distractionCount,
      breakCount: this.breaks.length,
      productivity,
      totalBreakTime
    };

    // Reset state
    this.currentSession = null;
    this.distractionCount = 0;
    this.breaks = [];

    return summary;
  }

  getCurrentSession(): FocusSession | null {
    return this.currentSession;
  }

  getElapsedTime(): number {
    if (!this.currentSession) return 0;
    return Math.floor((new Date().getTime() - this.currentSession.startTime.getTime()) / 1000);
  }

  recordDistraction(): void {
    if (this.currentSession) {
      this.distractionCount++;
    }
  }

  startBreak(reason?: string): void {
    if (!this.currentSession || this.currentBreak) return;

    this.currentBreak = {
      startTime: new Date(),
      endTime: new Date(), // Will be updated when break ends
      duration: 0,
      reason
    };
  }

  endBreak(): void {
    if (!this.currentBreak) return;

    const endTime = new Date();
    this.currentBreak.endTime = endTime;
    this.currentBreak.duration = Math.floor(
      (endTime.getTime() - this.currentBreak.startTime.getTime()) / 1000
    );

    this.breaks.push(this.currentBreak);
    this.currentBreak = null;
  }

  isOnBreak(): boolean {
    return this.currentBreak !== null;
  }

  private startSessionTimer(): void {
    this.sessionTimer = setInterval(() => {
      if (this.currentSession) {
        this.currentSession.duration = this.getElapsedTime();
      }
    }, 1000);
  }

  private calculateProductivityScore(
    duration: number,
    distractions: number,
    breakCount: number,
    totalBreakTime: number
  ): number {
    let score = 100;

    // Penalty for distractions (5 points each)
    score -= distractions * 5;

    // Penalty for excessive breaks (more than 1 per 30 minutes)
    const expectedBreaks = Math.floor(duration / 1800); // 30 minutes
    if (breakCount > expectedBreaks) {
      score -= (breakCount - expectedBreaks) * 3;
    }

    // Penalty for excessive break time (more than 20% of session)
    const breakPercentage = (totalBreakTime / duration) * 100;
    if (breakPercentage > 20) {
      score -= Math.floor(breakPercentage - 20);
    }

    // Bonus for appropriate breaks (1-2 per hour)
    const hourlyBreaks = breakCount / (duration / 3600);
    if (hourlyBreaks >= 1 && hourlyBreaks <= 2) {
      score += 5;
    }

    return Math.max(0, Math.min(100, score));
  }

  private async saveFocusSession(session: FocusSession): Promise<void> {
    try {
      const { error } = await (supabase as any)
        .from('focus_sessions')
        .insert({
          user_id: session.userId,
          project_id: session.projectId,
          start_time: session.startTime.toISOString(),
          end_time: session.endTime?.toISOString(),
          duration: session.duration,
          initial_word_count: session.initialWordCount,
          final_word_count: session.finalWordCount,
          words_written: session.wordsWritten,
          distractions: session.distractions,
          breaks: session.breaks,
          productivity: session.productivity
        });

      if (error) {
        console.error('Error saving focus session:', error);
      }
    } catch (error) {
      console.error('Error saving focus session:', error);
    }
  }

  async getFocusStats(userId: string, projectId?: string): Promise<FocusStats> {
    try {
      let query = (supabase as any)
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('start_time', { ascending: false });

      if (projectId) {
        query = query.eq('project_id', projectId);
      }

      const { data: sessions, error } = await query;

      if (error) {
        console.error('Error fetching focus stats:', error);
        return this.getEmptyStats();
      }

      return this.calculateStats(sessions || []);
    } catch (error) {
      console.error('Error fetching focus stats:', error);
      return this.getEmptyStats();
    }
  }

  private calculateStats(sessions: any[]): FocusStats {
    if (sessions.length === 0) {
      return this.getEmptyStats();
    }

    const totalSessions = sessions.length;
    const totalFocusTime = sessions.reduce((sum, s) => sum + s.duration, 0);
    const totalWordsWritten = sessions.reduce((sum, s) => sum + s.words_written, 0);
    const averageSessionDuration = totalFocusTime / totalSessions;
    const averageProductivity = sessions.reduce((sum, s) => sum + s.productivity, 0) / totalSessions;

    // Find best session (highest productivity)
    const bestSession = sessions.reduce((best, current) => 
      current.productivity > (best?.productivity || 0) ? current : best
    );

    // Recent sessions (last 10)
    const recentSessions = sessions.slice(0, 10).map(this.mapSessionFromDB);

    // Daily stats (last 30 days)
    const dailyStats = this.calculateDailyStats(sessions);

    // Weekly stats (last 12 weeks)
    const weeklyStats = this.calculateWeeklyStats(sessions);

    return {
      totalSessions,
      totalFocusTime,
      totalWordsWritten,
      averageSessionDuration,
      averageProductivity,
      bestSession: bestSession ? this.mapSessionFromDB(bestSession) : null,
      recentSessions,
      dailyStats,
      weeklyStats
    };
  }

  private calculateDailyStats(sessions: any[]): DailyFocusStats[] {
    const dailyMap = new Map<string, DailyFocusStats>();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    sessions
      .filter(s => new Date(s.start_time) >= thirtyDaysAgo)
      .forEach(session => {
        const date = new Date(session.start_time).toISOString().split('T')[0];
        
        if (!dailyMap.has(date)) {
          dailyMap.set(date, {
            date,
            sessions: 0,
            totalTime: 0,
            wordsWritten: 0,
            productivity: 0
          });
        }

        const stats = dailyMap.get(date)!;
        stats.sessions++;
        stats.totalTime += session.duration;
        stats.wordsWritten += session.words_written;
        stats.productivity = (stats.productivity * (stats.sessions - 1) + session.productivity) / stats.sessions;
      });

    return Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  }

  private calculateWeeklyStats(sessions: any[]): WeeklyFocusStats[] {
    const weeklyMap = new Map<string, WeeklyFocusStats>();
    const twelveWeeksAgo = new Date();
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84);

    sessions
      .filter(s => new Date(s.start_time) >= twelveWeeksAgo)
      .forEach(session => {
        const date = new Date(session.start_time);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
        const weekKey = weekStart.toISOString().split('T')[0];
        
        if (!weeklyMap.has(weekKey)) {
          weeklyMap.set(weekKey, {
            weekStart: weekKey,
            sessions: 0,
            totalTime: 0,
            wordsWritten: 0,
            productivity: 0
          });
        }

        const stats = weeklyMap.get(weekKey)!;
        stats.sessions++;
        stats.totalTime += session.duration;
        stats.wordsWritten += session.words_written;
        stats.productivity = (stats.productivity * (stats.sessions - 1) + session.productivity) / stats.sessions;
      });

    return Array.from(weeklyMap.values()).sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  }

  private mapSessionFromDB(dbSession: any): FocusSession {
    return {
      id: dbSession.id,
      userId: dbSession.user_id,
      projectId: dbSession.project_id,
      startTime: new Date(dbSession.start_time),
      endTime: dbSession.end_time ? new Date(dbSession.end_time) : undefined,
      duration: dbSession.duration,
      initialWordCount: dbSession.initial_word_count,
      finalWordCount: dbSession.final_word_count,
      wordsWritten: dbSession.words_written,
      distractions: dbSession.distractions,
      breaks: dbSession.breaks || [],
      productivity: dbSession.productivity,
      createdAt: new Date(dbSession.created_at)
    };
  }

  private getEmptyStats(): FocusStats {
    return {
      totalSessions: 0,
      totalFocusTime: 0,
      totalWordsWritten: 0,
      averageSessionDuration: 0,
      averageProductivity: 0,
      bestSession: null,
      recentSessions: [],
      dailyStats: [],
      weeklyStats: []
    };
  }
}

export const focusModeManager = new FocusModeManager();