/**
 * Enhanced Context Rules System
 * 감정 인식, 장르별 특성, 시간대별 패턴을 기반으로 한 정교한 컨텍스트 규칙 시스템
 */

import type {
  EmotionMetrics,
  EmotionBasedRule,
  WritingFlow,
  FocusState,
  EmotionSentiment,
  WritingMode
} from '~/types/emotion.types';
import { emotionDetectionEngine } from './emotion-detection-engine';

/**
 * 장르별 글쓰기 특성 정의
 */
export interface GenreCharacteristics {
  id: string;
  name: string;
  description: string;
  
  // 장르별 최적 환경
  optimalConditions: {
    emotions: EmotionSentiment[];
    flowStates: WritingFlow[];
    focusStates: FocusState[];
    timeOfDay: number[]; // 0-23 시간대
  };
  
  // 장르별 카드 우선순위
  cardPriorities: {
    [cardId: string]: number; // 0-1, 높을수록 중요
  };
  
  // 장르별 추천 작업 모드
  recommendedModes: WritingMode[];
}

/**
 * 시간대별 작업 패턴 정의
 */
export interface TimeBasedPattern {
  timeRange: { start: number; end: number }; // 시간대 (0-23)
  name: string;
  description: string;
  
  // 시간대별 최적 작업
  optimalActivities: {
    planning: number;    // 기획 작업 적합도 (0-1)
    creative: number;    // 창작 작업 적합도 (0-1)
    editing: number;     // 편집 작업 적합도 (0-1)
    review: number;      // 검토 작업 적합도 (0-1)
  };
  
  // 시간대별 카드 설정
  cardBehaviors: {
    [cardId: string]: {
      defaultState: 'expanded' | 'collapsed' | 'peek';
      priority: number;
    };
  };
}

/**
 * Enhanced Context Rules Engine
 */
export class EnhancedContextRulesEngine {
  private static instance: EnhancedContextRulesEngine;
  private emotionBasedRules: EmotionBasedRule[] = [];
  private genreCharacteristics: Map<string, GenreCharacteristics> = new Map();
  private timeBasedPatterns: TimeBasedPattern[] = [];
  private currentGenre: string | null = null;
  private lastRuleUpdate: number = 0;
  private ruleExecutionHistory: Array<{
    ruleId: string;
    timestamp: number;
    success: boolean;
    emotion: EmotionMetrics;
  }> = [];

  static getInstance(): EnhancedContextRulesEngine {
    if (!EnhancedContextRulesEngine.instance) {
      EnhancedContextRulesEngine.instance = new EnhancedContextRulesEngine();
    }
    return EnhancedContextRulesEngine.instance;
  }

  constructor() {
    this.initializeGenreCharacteristics();
    this.initializeTimeBasedPatterns();
    this.initializeEmotionBasedRules();
  }

  /**
   * 장르별 특성 초기화
   */
  private initializeGenreCharacteristics(): void {
    // 판타지 장르
    this.genreCharacteristics.set('fantasy', {
      id: 'fantasy',
      name: '판타지',
      description: '상상력과 창의성이 중요한 판타지 장르',
      optimalConditions: {
        emotions: ['positive', 'mixed'],
        flowStates: ['inspired', 'smooth'],
        focusStates: ['focused', 'relaxed'],
        timeOfDay: [9, 10, 11, 14, 15, 16, 20, 21, 22]
      },
      cardPriorities: {
        'story': 0.9,
        'ai': 0.8,
        'writing': 0.7,
        'insights': 0.6
      },
      recommendedModes: ['creative', 'planning']
    });

    // 로맨스 장르
    this.genreCharacteristics.set('romance', {
      id: 'romance',
      name: '로맨스',
      description: '감정 표현과 관계 개발이 중요한 로맨스 장르',
      optimalConditions: {
        emotions: ['positive', 'mixed'],
        flowStates: ['smooth', 'inspired'],
        focusStates: ['relaxed', 'focused'],
        timeOfDay: [10, 11, 14, 15, 19, 20, 21]
      },
      cardPriorities: {
        'story': 0.95,
        'writing': 0.8,
        'ai': 0.7,
        'insights': 0.5
      },
      recommendedModes: ['creative', 'editing']
    });

    // 미스터리/스릴러 장르
    this.genreCharacteristics.set('mystery', {
      id: 'mystery',
      name: '미스터리',
      description: '논리적 구성과 긴장감이 중요한 미스터리 장르',
      optimalConditions: {
        emotions: ['neutral', 'negative'],
        flowStates: ['smooth', 'hesitant'],
        focusStates: ['focused'],
        timeOfDay: [9, 10, 11, 13, 14, 15, 16, 17]
      },
      cardPriorities: {
        'story': 0.85,
        'writing': 0.9,
        'ai': 0.8,
        'insights': 0.7
      },
      recommendedModes: ['planning', 'editing', 'review']
    });

    // 일반 소설
    this.genreCharacteristics.set('general', {
      id: 'general',
      name: '일반 소설',
      description: '균형 잡힌 접근이 필요한 일반 소설',
      optimalConditions: {
        emotions: ['positive', 'neutral'],
        flowStates: ['smooth', 'inspired'],
        focusStates: ['focused', 'relaxed'],
        timeOfDay: [9, 10, 11, 14, 15, 16, 20, 21]
      },
      cardPriorities: {
        'writing': 0.8,
        'story': 0.8,
        'ai': 0.7,
        'insights': 0.6
      },
      recommendedModes: ['creative', 'editing']
    });
  }

  /**
   * 시간대별 패턴 초기화
   */
  private initializeTimeBasedPatterns(): void {
    // 아침 기획 시간 (7-10시)
    this.timeBasedPatterns.push({
      timeRange: { start: 7, end: 10 },
      name: '아침 기획',
      description: '하루 작업 계획과 구상에 최적한 시간',
      optimalActivities: {
        planning: 0.9,
        creative: 0.6,
        editing: 0.4,
        review: 0.5
      },
      cardBehaviors: {
        'story': { defaultState: 'expanded', priority: 0.9 },
        'writing': { defaultState: 'collapsed', priority: 0.6 },
        'ai': { defaultState: 'peek', priority: 0.7 },
        'insights': { defaultState: 'collapsed', priority: 0.5 }
      }
    });

    // 오전 집중 시간 (10-12시)
    this.timeBasedPatterns.push({
      timeRange: { start: 10, end: 12 },
      name: '오전 집중',
      description: '높은 집중력으로 핵심 작업에 최적한 시간',
      optimalActivities: {
        planning: 0.7,
        creative: 0.9,
        editing: 0.8,
        review: 0.6
      },
      cardBehaviors: {
        'writing': { defaultState: 'expanded', priority: 0.9 },
        'ai': { defaultState: 'collapsed', priority: 0.6 },
        'story': { defaultState: 'peek', priority: 0.7 },
        'insights': { defaultState: 'collapsed', priority: 0.4 }
      }
    });

    // 오후 생산성 시간 (14-17시)
    this.timeBasedPatterns.push({
      timeRange: { start: 14, end: 17 },
      name: '오후 생산성',
      description: '안정적인 생산성을 유지할 수 있는 시간',
      optimalActivities: {
        planning: 0.6,
        creative: 0.8,
        editing: 0.9,
        review: 0.8
      },
      cardBehaviors: {
        'writing': { defaultState: 'expanded', priority: 0.8 },
        'ai': { defaultState: 'expanded', priority: 0.8 },
        'story': { defaultState: 'collapsed', priority: 0.6 },
        'insights': { defaultState: 'peek', priority: 0.7 }
      }
    });

    // 저녁 창작 시간 (19-22시)
    this.timeBasedPatterns.push({
      timeRange: { start: 19, end: 22 },
      name: '저녁 창작',
      description: '편안한 분위기에서 창의적 작업에 좋은 시간',
      optimalActivities: {
        planning: 0.5,
        creative: 0.9,
        editing: 0.6,
        review: 0.4
      },
      cardBehaviors: {
        'story': { defaultState: 'expanded', priority: 0.9 },
        'ai': { defaultState: 'expanded', priority: 0.8 },
        'writing': { defaultState: 'peek', priority: 0.7 },
        'insights': { defaultState: 'collapsed', priority: 0.5 }
      }
    });

    // 늦은 밤 검토 시간 (22-24시)
    this.timeBasedPatterns.push({
      timeRange: { start: 22, end: 24 },
      name: '늦은 밤 검토',
      description: '하루 작업을 정리하고 검토하는 시간',
      optimalActivities: {
        planning: 0.4,
        creative: 0.5,
        editing: 0.7,
        review: 0.9
      },
      cardBehaviors: {
        'writing': { defaultState: 'expanded', priority: 0.8 },
        'insights': { defaultState: 'expanded', priority: 0.9 },
        'ai': { defaultState: 'collapsed', priority: 0.5 },
        'story': { defaultState: 'collapsed', priority: 0.4 }
      }
    });
  }

  /**
   * 감정 기반 규칙 초기화
   */
  private initializeEmotionBasedRules(): void {
    // 스트레스 감지 시 휴식 유도 규칙
    this.emotionBasedRules.push({
      id: 'stress-relief',
      name: '스트레스 완화',
      description: '높은 스트레스 감지 시 카드를 최소화하여 집중 환경 조성',
      trigger: {
        emotionStates: ['negative'],
        flowStates: ['blocked', 'hesitant'],
        focusStates: ['overwhelmed', 'distracted'],
        stressThreshold: 0.7
      },
      action: {
        cardActions: {
          'ai': 'collapse',
          'story': 'collapse',
          'insights': 'minimize',
          'writing': 'peek'
        },
        duration: 300000, // 5분
        priority: 'critical'
      },
      condition: (emotion: EmotionMetrics) => {
        return emotion.stressIndicators.hesitationScore > 0.7 ||
               emotion.focusState === 'overwhelmed';
      },
      personalWeight: 1.0,
      learningFactor: 0.8
    });

    // 영감 폭발 시 창작 지원 규칙
    this.emotionBasedRules.push({
      id: 'inspiration-boost',
      name: '영감 증폭',
      description: '높은 영감 상태 감지 시 창작 지원 카드들을 활성화',
      trigger: {
        emotionStates: ['positive'],
        flowStates: ['inspired', 'smooth'],
        focusStates: ['focused'],
        inspirationThreshold: 0.8
      },
      action: {
        cardActions: {
          'story': 'expand',
          'ai': 'expand',
          'writing': 'highlight',
          'insights': 'peek'
        },
        duration: 600000, // 10분
        priority: 'high'
      },
      condition: (emotion: EmotionMetrics) => {
        return emotion.productivityIndicators.inspirationLevel > 0.8 &&
               emotion.writingFlow === 'inspired';
      },
      personalWeight: 1.2,
      learningFactor: 0.9
    });

    // 집중 상태 유지 규칙
    this.emotionBasedRules.push({
      id: 'focus-maintenance',
      name: '집중 유지',
      description: '집중 상태일 때 방해 요소를 최소화',
      trigger: {
        emotionStates: ['neutral', 'positive'],
        flowStates: ['smooth'],
        focusStates: ['focused']
      },
      action: {
        cardActions: {
          'writing': 'expand',
          'ai': 'peek',
          'story': 'collapse',
          'insights': 'minimize'
        },
        duration: 900000, // 15분
        priority: 'medium'
      },
      condition: (emotion: EmotionMetrics) => {
        return emotion.focusState === 'focused' &&
               emotion.productivityIndicators.flowScore > 0.7;
      },
      personalWeight: 1.0,
      learningFactor: 0.7
    });

    // 창작 막힘 해소 규칙
    this.emotionBasedRules.push({
      id: 'writer-block-relief',
      name: '창작 막힘 해소',
      description: '글쓰기 막힘 감지 시 AI 도움과 스토리 참조 활성화',
      trigger: {
        emotionStates: ['neutral', 'negative'],
        flowStates: ['blocked', 'hesitant'],
        focusStates: ['distracted', 'overwhelmed']
      },
      action: {
        cardActions: {
          'ai': 'expand',
          'story': 'highlight',
          'insights': 'expand',
          'writing': 'peek'
        },
        duration: 480000, // 8분
        priority: 'high'
      },
      condition: (emotion: EmotionMetrics) => {
        return emotion.writingFlow === 'blocked' ||
               (emotion.stressIndicators.pauseFrequency > 0.5 &&
                emotion.productivityIndicators.flowScore < 0.4);
      },
      personalWeight: 1.1,
      learningFactor: 0.8
    });

    // 편집 모드 최적화 규칙
    this.emotionBasedRules.push({
      id: 'editing-optimization',
      name: '편집 최적화',
      description: '편집 작업 감지 시 관련 도구들을 활성화',
      trigger: {
        emotionStates: ['neutral'],
        flowStates: ['smooth', 'hesitant'],
        focusStates: ['focused']
      },
      action: {
        cardActions: {
          'writing': 'expand',
          'ai': 'expand',
          'insights': 'expand',
          'story': 'collapse'
        },
        duration: 1200000, // 20분
        priority: 'medium'
      },
      condition: (emotion: EmotionMetrics) => {
        return emotion.writingMode === 'editing' ||
               emotion.stressIndicators.revisionCount > 5;
      },
      personalWeight: 0.9,
      learningFactor: 0.6
    });
  }

  /**
   * 현재 장르 설정
   */
  setCurrentGenre(genreId: string): void {
    if (this.genreCharacteristics.has(genreId)) {
      this.currentGenre = genreId;
    }
  }

  /**
   * 현재 시간대에 맞는 패턴 가져오기
   */
  getCurrentTimePattern(): TimeBasedPattern | null {
    const currentHour = new Date().getHours();
    return this.timeBasedPatterns.find(pattern => 
      currentHour >= pattern.timeRange.start && currentHour < pattern.timeRange.end
    ) || null;
  }

  /**
   * 감정 상태 기반 적용 가능한 규칙 찾기
   */
  findApplicableRules(emotion: EmotionMetrics, context: any): EmotionBasedRule[] {
    return this.emotionBasedRules.filter(rule => {
      try {
        // 기본 조건 확인
        const emotionMatch = rule.trigger.emotionStates.includes(emotion.sentiment);
        const flowMatch = rule.trigger.flowStates.includes(emotion.writingFlow);
        const focusMatch = rule.trigger.focusStates.includes(emotion.focusState);

        // 임계값 확인
        let thresholdMatch = true;
        if (rule.trigger.stressThreshold !== undefined) {
          thresholdMatch = thresholdMatch && 
            emotion.stressIndicators.hesitationScore >= rule.trigger.stressThreshold;
        }
        if (rule.trigger.inspirationThreshold !== undefined) {
          thresholdMatch = thresholdMatch && 
            emotion.productivityIndicators.inspirationLevel >= rule.trigger.inspirationThreshold;
        }

        // 커스텀 조건 확인
        const customCondition = rule.condition(emotion, context);

        return emotionMatch && flowMatch && focusMatch && thresholdMatch && customCondition;
      } catch (error) {
        console.warn(`Rule condition evaluation failed for ${rule.id}:`, error);
        return false;
      }
    });
  }

  /**
   * 통합된 컨텍스트 규칙 적용
   */
  applyContextRules(emotion: EmotionMetrics, context: any): {
    cardActions: { [cardId: string]: string };
    reasoning: string;
    confidence: number;
    rules: string[];
  } {
    const result = {
      cardActions: {} as { [cardId: string]: string },
      reasoning: '',
      confidence: 0,
      rules: [] as string[]
    };

    // 1. 감정 기반 규칙 적용
    const applicableRules = this.findApplicableRules(emotion, context);
    if (applicableRules.length > 0) {
      // 우선순위가 높은 규칙부터 적용
      const sortedRules = applicableRules.sort((a, b) => {
        const priorityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
        return priorityOrder[b.action.priority] - priorityOrder[a.action.priority];
      });

      const primaryRule = sortedRules[0];
      Object.assign(result.cardActions, primaryRule.action.cardActions);
      result.rules.push(primaryRule.id);
      result.reasoning += `감정 규칙 적용: ${primaryRule.name}. `;
      result.confidence += 0.4;
    }

    // 2. 시간대 기반 규칙 적용
    const timePattern = this.getCurrentTimePattern();
    if (timePattern) {
      // 감정 규칙과 충돌하지 않는 카드에 대해 시간 패턴 적용
      Object.entries(timePattern.cardBehaviors).forEach(([cardId, behavior]) => {
        if (!result.cardActions[cardId]) {
          result.cardActions[cardId] = behavior.defaultState;
        }
      });
      result.reasoning += `시간대 패턴 적용: ${timePattern.name}. `;
      result.confidence += 0.3;
    }

    // 3. 장르별 특성 적용
    if (this.currentGenre) {
      const genre = this.genreCharacteristics.get(this.currentGenre);
      if (genre) {
        // 현재 감정 상태가 장르 최적 조건에 맞는지 확인
        const emotionOptimal = genre.optimalConditions.emotions.includes(emotion.sentiment);
        const flowOptimal = genre.optimalConditions.flowStates.includes(emotion.writingFlow);
        
        if (emotionOptimal && flowOptimal) {
          result.reasoning += `장르 최적화 적용: ${genre.name}. `;
          result.confidence += 0.2;
        }
      }
    }

    // 4. 신뢰도 정규화
    result.confidence = Math.min(1.0, result.confidence);

    // 5. 실행 이력 기록
    if (applicableRules.length > 0) {
      this.recordRuleExecution(applicableRules[0].id, emotion, true);
    }

    return result;
  }

  /**
   * 규칙 실행 이력 기록
   */
  private recordRuleExecution(ruleId: string, emotion: EmotionMetrics, success: boolean): void {
    this.ruleExecutionHistory.unshift({
      ruleId,
      timestamp: Date.now(),
      success,
      emotion
    });

    // 최근 50개만 유지
    if (this.ruleExecutionHistory.length > 50) {
      this.ruleExecutionHistory = this.ruleExecutionHistory.slice(0, 50);
    }
  }

  /**
   * 규칙 효과성 분석
   */
  analyzeRuleEffectiveness(): {
    [ruleId: string]: {
      successRate: number;
      usageCount: number;
      lastUsed: number;
    };
  } {
    const analysis: {
      [ruleId: string]: {
        successRate: number;
        usageCount: number;
        lastUsed: number;
      };
    } = {};

    this.ruleExecutionHistory.forEach(record => {
      if (!analysis[record.ruleId]) {
        analysis[record.ruleId] = {
          successRate: 0,
          usageCount: 0,
          lastUsed: 0
        };
      }

      analysis[record.ruleId].usageCount++;
      analysis[record.ruleId].lastUsed = Math.max(
        analysis[record.ruleId].lastUsed,
        record.timestamp
      );
    });

    // 성공률 계산
    Object.keys(analysis).forEach(ruleId => {
      const successCount = this.ruleExecutionHistory
        .filter(r => r.ruleId === ruleId && r.success).length;
      analysis[ruleId].successRate = successCount / analysis[ruleId].usageCount;
    });

    return analysis;
  }

  /**
   * 개인화된 규칙 가중치 업데이트
   */
  updatePersonalizedWeights(feedback: {
    ruleId: string;
    helpful: boolean;
    context: EmotionMetrics;
  }): void {
    const rule = this.emotionBasedRules.find(r => r.id === feedback.ruleId);
    if (!rule) return;

    const adjustment = feedback.helpful ? 0.1 : -0.1;
    rule.personalWeight = Math.max(0.1, Math.min(2.0, 
      rule.personalWeight + adjustment * rule.learningFactor
    ));

    // 학습 반영도 점진적 감소 (과적합 방지)
    rule.learningFactor = Math.max(0.1, rule.learningFactor * 0.99);
  }

  /**
   * 규칙 시스템 리셋
   */
  reset(): void {
    this.ruleExecutionHistory = [];
    this.currentGenre = null;
    this.lastRuleUpdate = 0;
    
    // 개인화 가중치 초기화
    this.emotionBasedRules.forEach(rule => {
      rule.personalWeight = 1.0;
      rule.learningFactor = 0.8;
    });
  }

  /**
   * 규칙 시스템 상태 조회
   */
  getSystemStatus(): {
    activeRules: number;
    currentGenre: string | null;
    currentTimePattern: string | null;
    recentRuleExecutions: number;
    systemConfidence: number;
  } {
    const timePattern = this.getCurrentTimePattern();
    const recentExecutions = this.ruleExecutionHistory
      .filter(r => Date.now() - r.timestamp < 3600000).length; // 1시간 이내

    return {
      activeRules: this.emotionBasedRules.length,
      currentGenre: this.currentGenre,
      currentTimePattern: timePattern?.name || null,
      recentRuleExecutions: recentExecutions,
      systemConfidence: this.calculateSystemConfidence()
    };
  }

  /**
   * 시스템 신뢰도 계산
   */
  private calculateSystemConfidence(): number {
    if (this.ruleExecutionHistory.length === 0) return 0.5;

    const recentHistory = this.ruleExecutionHistory.slice(0, 10);
    const successRate = recentHistory.filter(r => r.success).length / recentHistory.length;
    
    return Math.min(1.0, 0.3 + successRate * 0.7);
  }
}

// 싱글톤 인스턴스 export
export const enhancedContextRulesEngine = EnhancedContextRulesEngine.getInstance();