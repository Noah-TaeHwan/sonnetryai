import { useState, useEffect, useCallback, useRef } from 'react';
import { contextAwarenessEngine } from '~/lib/context-awareness-engine';
import type { EmotionMetrics } from '~/types/emotion.types';

export interface EmotionState {
  currentEmotion: EmotionMetrics | null;
  confidence: number;
  lastUpdated: Date | null;
  isLoading: boolean;
  error: string | null;
}

export interface EmotionStateOptions {
  updateInterval?: number; // ms, default 3000
  enabled?: boolean; // default true
  onEmotionChange?: (emotion: EmotionMetrics) => void;
}

/**
 * 실시간 감정 상태를 관리하는 커스텀 훅
 * ContextAwarenessEngine에서 현재 감정 상태를 가져옴
 */
export function useEmotionState(options: EmotionStateOptions = {}) {
  const {
    updateInterval = 3000,
    enabled = true,
    onEmotionChange
  } = options;

  const [emotionState, setEmotionState] = useState<EmotionState>({
    currentEmotion: null,
    confidence: 0,
    lastUpdated: null,
    isLoading: true,
    error: null
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastEmotionRef = useRef<EmotionMetrics | null>(null);
  const onEmotionChangeRef = useRef(onEmotionChange);

  // 콜백 ref 업데이트
  useEffect(() => {
    onEmotionChangeRef.current = onEmotionChange;
  }, [onEmotionChange]);

  // 감정 상태 업데이트 함수
  const updateEmotionState = useCallback(async () => {
    try {
      // SSR 환경 체크
      if (typeof window === 'undefined') {
        return;
      }

      // ContextAwarenessEngine에서 현재 감정 가져오기
      const currentEmotion = contextAwarenessEngine.getCurrentEmotion();
      
      if (currentEmotion) {
        const now = new Date();
        
        // 감정 변화 감지
        const hasEmotionChanged = !lastEmotionRef.current || 
          lastEmotionRef.current.sentiment !== currentEmotion.sentiment ||
          lastEmotionRef.current.writingFlow !== currentEmotion.writingFlow ||
          lastEmotionRef.current.focusState !== currentEmotion.focusState;

        if (hasEmotionChanged && onEmotionChangeRef.current) {
          onEmotionChangeRef.current(currentEmotion);
        }

        lastEmotionRef.current = currentEmotion;

        setEmotionState(prev => ({
          ...prev,
          currentEmotion,
          confidence: currentEmotion.confidence || 0.5,
          lastUpdated: now,
          isLoading: false,
          error: null
        }));
      } else {
        // 감정 데이터가 없는 경우
        setEmotionState(prev => ({
          ...prev,
          currentEmotion: null,
          confidence: 0,
          lastUpdated: new Date(),
          isLoading: false,
          error: null
        }));
      }
    } catch (error) {
      console.error('Error updating emotion state:', error);
      setEmotionState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }));
    }
  }, []);

  // 즉시 업데이트 함수
  const refreshEmotionState = useCallback(() => {
    setEmotionState(prev => ({ ...prev, isLoading: true }));
    updateEmotionState();
  }, [updateEmotionState]);

  // 감정 상태 초기화 및 주기적 업데이트
  useEffect(() => {
    if (!enabled) {
      return;
    }

    // 즉시 한 번 업데이트
    updateEmotionState();

    // 주기적 업데이트 설정
    intervalRef.current = setInterval(updateEmotionState, updateInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, updateInterval, updateEmotionState]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // 감정 상태가 유효한지 확인
  const isEmotionValid = emotionState.currentEmotion && 
    emotionState.confidence > 0.3 && 
    emotionState.lastUpdated;

  // 감정 상태의 신선도 확인 (5분 이내)
  const isEmotionFresh = emotionState.lastUpdated && 
    (Date.now() - emotionState.lastUpdated.getTime()) < 300000;

  return {
    ...emotionState,
    refreshEmotionState,
    isEmotionValid,
    isEmotionFresh,
    // 편의 메서드들
    isPositive: emotionState.currentEmotion?.sentiment === 'positive',
    isNegative: emotionState.currentEmotion?.sentiment === 'negative',
    isNeutral: emotionState.currentEmotion?.sentiment === 'neutral',
    isMixed: emotionState.currentEmotion?.sentiment === 'mixed',
    isFlowing: emotionState.currentEmotion?.writingFlow === 'smooth',
    isBlocked: emotionState.currentEmotion?.writingFlow === 'blocked',
    isInspired: emotionState.currentEmotion?.writingFlow === 'inspired',
    isFocused: emotionState.currentEmotion?.focusState === 'focused' || 
               emotionState.currentEmotion?.focusState === 'deep_focus'
  };
}

// 타입 export
export type UseEmotionStateReturn = ReturnType<typeof useEmotionState>;