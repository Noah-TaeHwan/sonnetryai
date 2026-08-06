/**
 * Progress Tracker Utility
 * 
 * 웹소설 작가의 작성 진행률을 추적하고 시각적 표시를 제공하는 유틸리티
 */

import type { 
  Chapter, 
  Part, 
  ProjectStructure, 
  ChapterStatus, 
  ProgressIndicator,
  ProgressStatus 
} from '~/types/project';

export class ProgressTracker {
  /**
   * 챕터의 진행률을 계산합니다
   */
  static calculateChapterProgress(chapter: Chapter): number {
    if (!chapter.targetWordCount || chapter.targetWordCount === 0) {
      // 목표 단어 수가 없으면 완료 상태로만 판단
      return chapter.status === 'completed' ? 100 : 0;
    }

    const progress = (chapter.wordCount / chapter.targetWordCount) * 100;
    return Math.min(progress, 100); // 100%를 초과하지 않도록
  }

  /**
   * 파트의 진행률을 계산합니다 (챕터들의 평균)
   */
  static calculatePartProgress(part: Part): number {
    if (part.chapters.length === 0) return 0;

    const totalProgress = part.chapters.reduce((sum, chapter) => {
      return sum + this.calculateChapterProgress(chapter);
    }, 0);

    return Math.round(totalProgress / part.chapters.length);
  }

  /**
   * 전체 프로젝트의 진행률을 계산합니다
   */
  static calculateProjectProgress(project: ProjectStructure): number {
    if (project.parts.length === 0) return 0;

    const totalProgress = project.parts.reduce((sum, part) => {
      return sum + this.calculatePartProgress(part);
    }, 0);

    return Math.round(totalProgress / project.parts.length);
  }

  /**
   * 챕터 상태에 따른 시각적 표시기를 반환합니다
   */
  static getVisualIndicator(status: ChapterStatus): ProgressIndicator {
    switch (status) {
      case 'current':
        return '•';
      case 'completed':
        return '✓';
      case 'incomplete':
        return '○';
      default:
        return '○';
    }
  }

  /**
   * 상세한 진행률 상태를 반환합니다
   */
  static getProgressStatus(chapter: Chapter): ProgressStatus {
    const percentage = this.calculateChapterProgress(chapter);
    const indicator = this.getVisualIndicator(chapter.status);

    return {
      wordCount: chapter.wordCount,
      targetWordCount: chapter.targetWordCount || 0,
      percentage,
      indicator,
      completedChapters: chapter.status === 'completed' ? 1 : 0,
      totalChapters: 1
    };
  }

  /**
   * 파트의 상세한 진행률 상태를 반환합니다
   */
  static getPartProgressStatus(part: Part): ProgressStatus {
    const completedChapters = part.chapters.filter(c => c.status === 'completed').length;
    const totalWordCount = part.chapters.reduce((sum, c) => sum + c.wordCount, 0);
    const targetWordCount = part.targetWordCount || 
      part.chapters.reduce((sum, c) => sum + (c.targetWordCount || 0), 0);

    return {
      wordCount: totalWordCount,
      targetWordCount,
      percentage: this.calculatePartProgress(part),
      indicator: completedChapters === part.chapters.length ? '✓' : 
                completedChapters > 0 ? '•' : '○',
      completedChapters,
      totalChapters: part.chapters.length
    };
  }

  /**
   * 일일 작성 목표 달성률을 계산합니다
   */
  static calculateDailyProgress(
    todayWordCount: number, 
    dailyGoal: number
  ): ProgressStatus {
    const percentage = Math.min((todayWordCount / dailyGoal) * 100, 100);
    
    return {
      wordCount: todayWordCount,
      targetWordCount: dailyGoal,
      percentage: Math.round(percentage),
      indicator: percentage >= 100 ? '✓' : percentage > 0 ? '•' : '○',
      completedChapters: percentage >= 100 ? 1 : 0,
      totalChapters: 1
    };
  }

  /**
   * 연속 작성일을 계산합니다
   */
  static calculateWritingStreak(writingDates: Date[]): number {
    if (writingDates.length === 0) return 0;

    // 날짜를 최신순으로 정렬
    const sortedDates = writingDates
      .map(date => new Date(date.getFullYear(), date.getMonth(), date.getDate()))
      .sort((a, b) => b.getTime() - a.getTime());

    let streak = 0;
    const today = new Date();
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    for (let i = 0; i < sortedDates.length; i++) {
      const expectedDate = new Date(todayDate);
      expectedDate.setDate(todayDate.getDate() - i);

      if (sortedDates[i].getTime() === expectedDate.getTime()) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  /**
   * 진행률에 따른 색상을 반환합니다
   */
  static getProgressColor(percentage: number): string {
    if (percentage >= 100) return 'text-green-500';
    if (percentage >= 75) return 'text-blue-500';
    if (percentage >= 50) return 'text-yellow-500';
    if (percentage >= 25) return 'text-orange-500';
    return 'text-red-500';
  }

  /**
   * 진행률 바의 배경 색상을 반환합니다
   */
  static getProgressBarColor(percentage: number): string {
    if (percentage >= 100) return 'bg-green-500';
    if (percentage >= 75) return 'bg-blue-500';
    if (percentage >= 50) return 'bg-yellow-500';
    if (percentage >= 25) return 'bg-orange-500';
    return 'bg-red-500';
  }

  /**
   * 현재 작성 중인 챕터를 찾습니다
   */
  static findCurrentChapter(project: ProjectStructure): Chapter | null {
    for (const part of project.parts) {
      const currentChapter = part.chapters.find(c => c.status === 'current');
      if (currentChapter) return currentChapter;
    }
    return null;
  }

  /**
   * 최근 수정된 챕터들을 반환합니다 (최대 5개)
   */
  static getRecentlyModified(project: ProjectStructure, limit = 5): Chapter[] {
    const allChapters: Chapter[] = [];
    
    project.parts.forEach(part => {
      allChapters.push(...part.chapters);
    });

    return allChapters
      .sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime())
      .slice(0, limit);
  }

  /**
   * 예상 완료 일자를 계산합니다 (일일 목표 기준)
   */
  static estimateCompletionDate(
    remainingWords: number,
    dailyGoal: number,
    currentStreak: number
  ): Date | null {
    if (dailyGoal <= 0 || remainingWords <= 0) return null;

    // 연속 작성일에 따른 효율성 보정
    const efficiencyMultiplier = Math.min(1 + (currentStreak * 0.1), 2.0);
    const adjustedDailyGoal = dailyGoal * efficiencyMultiplier;

    const daysNeeded = Math.ceil(remainingWords / adjustedDailyGoal);
    const completionDate = new Date();
    completionDate.setDate(completionDate.getDate() + daysNeeded);

    return completionDate;
  }
}