import { useState, useEffect, useCallback, useMemo } from 'react';
import { patternLearningEngine } from '~/lib/pattern-learning-engine';
import type { EmotionSentiment, EmotionMetrics } from '~/types/emotion.types';

export interface EmotionInsightsData {
  // 기본 통계
  dominantEmotions: EmotionSentiment[];
  totalEvents: number;
  predictionAccuracy: number;
  personalRulesCount: number;
  
  // 감정별 생산성 데이터
  emotionProductivity: {
    emotion: EmotionSentiment;
    averageWPM: number;
    qualityScore: number;
    sustainabilityMinutes: number;
  }[];
  
  // 최적 상태 정보
  optimalStates: {
    creative: EmotionSentiment[];
    editing: EmotionSentiment[];
    review: EmotionSentiment[];
  };
  
  // 개인 규칙
  personalRules: {
    id: string;
    name: string;
    effectiveness: number;
    usageCount: number;
    lastUsed: Date;
  }[];
  
  lastAnalysis: Date;
}

export interface EmotionInsightsState {
  data: EmotionInsightsData | null;
  isLoading: boolean;
  error: string | null;
  lastFetch: Date | null;
}

export interface EmotionInsightsOptions {
  autoRefresh?: boolean; // default false
  refreshInterval?: number; // ms, default 30000 (30초)
  includeRules?: boolean; // default true
}

/**
 * 감정 패턴 인사이트와 히스토리 데이터를 관리하는 커스텀 훅
 * PatternLearningEngine에서 학습된 데이터를 가져옴
 */
export function useEmotionInsights(options: EmotionInsightsOptions = {}) {
  const {
    autoRefresh = false,
    refreshInterval = 30000,
    includeRules = true
  } = options;

  const [state, setState] = useState<EmotionInsightsState>({
    data: null,
    isLoading: true,
    error: null,
    lastFetch: null
  });

  // 인사이트 데이터 페치 함수
  const fetchEmotionInsights = useCallback(async () => {
    try {
      // SSR 환경 체크
      if (typeof window === 'undefined') {
        return;
      }

      setState(prev => ({ ...prev, isLoading: true, error: null }));

      // PatternLearningEngine에서 감정 학습 인사이트 가져오기
      const insights = patternLearningEngine.getEmotionLearningInsights();
      
      // 개인 규칙 데이터 (옵션에 따라)
      const personalRules = includeRules ? 
        patternLearningEngine.getActiveEmotionRules().map(rule => ({
          id: rule.id,
          name: rule.name,
          effectiveness: Math.round(rule.effectiveness * 100) / 100,
          usageCount: rule.usageCount,
          lastUsed: rule.lastUsed
        })) : [];

      const emotionData: EmotionInsightsData = {
        dominantEmotions: insights.dominantEmotions || ['neutral'],
        totalEvents: insights.totalEvents || 0,
        predictionAccuracy: insights.predictionAccuracy || 50,
        personalRulesCount: personalRules.length,
        emotionProductivity: insights.emotionProductivity || [],
        optimalStates: insights.optimalStates || {
          creative: ['positive', 'neutral'],
          editing: ['neutral', 'positive'],
          review: ['neutral']
        },
        personalRules,
        lastAnalysis: new Date(insights.lastAnalysis) || new Date()
      };

      setState({
        data: emotionData,
        isLoading: false,
        error: null,
        lastFetch: new Date()
      });

    } catch (error) {
      console.error('Error fetching emotion insights:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch emotion insights'
      }));
    }
  }, [includeRules]);

  // 수동 새로고침
  const refreshInsights = useCallback(() => {
    fetchEmotionInsights();
  }, [fetchEmotionInsights]);

  // 초기 데이터 로드 및 자동 새로고침 설정
  useEffect(() => {
    // 즉시 한 번 로드
    fetchEmotionInsights();

    // 자동 새로고침 설정
    if (autoRefresh) {
      const interval = setInterval(fetchEmotionInsights, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchEmotionInsights, autoRefresh, refreshInterval]);

  // 계산된 메트릭들
  const computedMetrics = useMemo(() => {
    if (!state.data) {
      return {
        hasData: false,
        isLearning: false,
        confidenceLevel: 'low',
        mostProductiveEmotion: null,
        leastProductiveEmotion: null,
        averageAccuracy: 0
      };
    }

    const { data } = state;
    
    // 가장 생산적인 감정 찾기
    const mostProductiveEmotion = data.emotionProductivity.reduce((max, current) => 
      current.averageWPM > max.averageWPM ? current : max, 
      data.emotionProductivity[0] || { emotion: 'neutral', averageWPM: 0 }
    );

    // 가장 비생산적인 감정 찾기
    const leastProductiveEmotion = data.emotionProductivity.reduce((min, current) => 
      current.averageWPM < min.averageWPM ? current : min,
      data.emotionProductivity[0] || { emotion: 'neutral', averageWPM: 0 }
    );

    // 신뢰도 레벨 계산
    let confidenceLevel: 'low' | 'medium' | 'high';
    if (data.predictionAccuracy >= 80) confidenceLevel = 'high';
    else if (data.predictionAccuracy >= 60) confidenceLevel = 'medium';
    else confidenceLevel = 'low';

    return {
      hasData: data.totalEvents > 0,
      isLearning: data.totalEvents >= 10, // 10개 이상의 이벤트가 있으면 학습 중
      confidenceLevel,
      mostProductiveEmotion,
      leastProductiveEmotion,
      averageAccuracy: data.predictionAccuracy
    };
  }, [state.data]);

  // 데이터 신선도 확인 (5분 이내)
  const isDataFresh = useMemo(() => {
    return state.lastFetch && 
      (Date.now() - state.lastFetch.getTime()) < 300000;
  }, [state.lastFetch]);

  // 학습 진행률 계산
  const learningProgress = useMemo(() => {
    if (!state.data) return 0;
    
    // 100개 이벤트를 완전한 학습으로 간주
    const targetEvents = 100;
    const progress = Math.min(state.data.totalEvents / targetEvents, 1) * 100;
    return Math.round(progress);
  }, [state.data?.totalEvents]);

  return {
    ...state,
    refreshInsights,
    isDataFresh,
    learningProgress,
    ...computedMetrics,
    
    // 편의 메서드들
    hasEnoughData: state.data?.totalEvents && state.data.totalEvents >= 5,
    needsMoreData: !state.data?.totalEvents || state.data.totalEvents < 10,
    isHighAccuracy: computedMetrics.averageAccuracy >= 80,
    isMediumAccuracy: computedMetrics.averageAccuracy >= 60 && computedMetrics.averageAccuracy < 80,
    isLowAccuracy: computedMetrics.averageAccuracy < 60,
    
    // 감정별 인사이트 접근자
    getEmotionProductivity: (emotion: EmotionSentiment) => 
      state.data?.emotionProductivity.find(p => p.emotion === emotion),
    
    // 규칙 관련 메서드
    getTopRules: (limit = 5) => 
      state.data?.personalRules
        .sort((a, b) => b.effectiveness - a.effectiveness)
        .slice(0, limit) || [],
    
    getRecentRules: (limit = 5) =>
      state.data?.personalRules
        .sort((a, b) => b.lastUsed.getTime() - a.lastUsed.getTime())
        .slice(0, limit) || []
  };
}

// 타입 export
export type UseEmotionInsightsReturn = ReturnType<typeof useEmotionInsights>;