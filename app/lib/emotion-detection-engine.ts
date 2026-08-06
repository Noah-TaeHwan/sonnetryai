import type {
  EmotionMetrics,
  EmotionSentiment,
  WritingFlow,
  FocusState,
  WritingMode,
  EmotionIntensity,
  ConfidenceScore,
  EmotionContextEvent,
  EmotionProfile,
  EmotionAnalysisConfig,
  EmotionInsights,
  EmotionAnalysisResult
} from '~/types/emotion.types';

/**
 * Emotion Detection Engine
 * 사용자의 글쓰기 패턴과 텍스트를 분석하여 감정 상태를 추론하는 엔진
 */
export class EmotionDetectionEngine {
  private static instance: EmotionDetectionEngine;
  private config: EmotionAnalysisConfig;
  private emotionProfile: EmotionProfile | null = null;
  private eventHistory: EmotionContextEvent[] = [];
  private lastAnalysis: EmotionMetrics | null = null;
  private analysisStartTime: number = 0;

  // 감정 키워드 데이터베이스
  private emotionKeywords = {
    positive: {
      high: ['amazing', 'fantastic', 'wonderful', 'incredible', 'outstanding', 'brilliant', 'perfect', 'excellent', 'marvelous', 'spectacular'],
      medium: ['good', 'nice', 'great', 'happy', 'pleased', 'satisfied', 'glad', 'content', 'cheerful', 'optimistic'],
      low: ['okay', 'fine', 'decent', 'alright', 'acceptable', 'adequate', 'reasonable', 'fair', 'passable']
    },
    negative: {
      high: ['terrible', 'awful', 'horrible', 'devastating', 'disastrous', 'catastrophic', 'appalling', 'dreadful', 'shocking'],
      medium: ['bad', 'sad', 'angry', 'upset', 'disappointed', 'frustrated', 'worried', 'concerned', 'troubled'],
      low: ['slight', 'minor', 'small', 'little', 'somewhat', 'slightly', 'barely', 'hardly', 'scarcely']
    },
    stress: ['stressed', 'overwhelmed', 'pressure', 'deadline', 'rush', 'panic', 'anxiety', 'tension', 'burden', 'strain'],
    flow: ['flowing', 'smooth', 'effortless', 'natural', 'seamless', 'fluid', 'continuous', 'uninterrupted', 'rhythmic'],
    creative: ['creative', 'inspired', 'imaginative', 'innovative', 'original', 'artistic', 'visionary', 'inventive', 'genius'],
    focus: ['focused', 'concentrated', 'attentive', 'mindful', 'alert', 'sharp', 'clear', 'precise', 'deliberate']
  };

  static getInstance(): EmotionDetectionEngine {
    if (!EmotionDetectionEngine.instance) {
      EmotionDetectionEngine.instance = new EmotionDetectionEngine();
    }
    return EmotionDetectionEngine.instance;
  }

  constructor() {
    this.config = this.createDefaultConfig();
  }

  /**
   * 기본 설정 생성
   */
  private createDefaultConfig(): EmotionAnalysisConfig {
    return {
      analysisDepth: 'standard',
      updateInterval: 2000, // 2초마다 업데이트
      sensitivity: {
        emotionDetection: 0.7,
        stressDetection: 0.6,
        flowDetection: 0.8
      },
      thresholds: {
        significantChange: 0.3,
        emergencyIntervention: 0.9,
        inspirationDetection: 0.8
      },
      personalization: {
        enabled: true,
        adaptationSpeed: 0.1,
        useHistoricalData: true,
        confidenceThreshold: 0.6
      }
    };
  }

  /**
   * 감정 프로필 설정
   */
  setEmotionProfile(profile: EmotionProfile): void {
    this.emotionProfile = profile;
  }

  /**
   * 설정 업데이트
   */
  updateConfig(config: Partial<EmotionAnalysisConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 메인 분석 함수: 텍스트와 타이핑 메트릭을 바탕으로 감정 상태 분석
   */
  analyzeEmotion(
    textContent: string,
    typingMetrics: {
      wpm: number;
      pauseFrequency: number;
      hesitationScore: number;
      deletionRate: number;
      burstPattern: 'burst' | 'steady';
    },
    contextData: {
      timeOfDay: number;
      sessionDuration: number;
      documentLength: number;
      genre?: string;
    }
  ): EmotionAnalysisResult {
    this.analysisStartTime = Date.now();

    try {
      // 1. 텍스트 감정 분석
      const textEmotion = this.analyzeTextEmotion(textContent);
      
      // 2. 타이핑 패턴 분석
      const typingEmotion = this.analyzeTypingPattern(typingMetrics);
      
      // 3. 종합 감정 메트릭 생성
      const emotionMetrics = this.synthesizeEmotionMetrics(
        textEmotion,
        typingEmotion,
        contextData,
        typingMetrics
      );
      
      // 4. 인사이트 생성
      const insights = this.generateInsights(emotionMetrics);
      
      // 5. 추천 사항 생성
      const recommendations = this.generateRecommendations(emotionMetrics, insights);
      
      // 6. 신뢰도 계산
      const confidence = this.calculateConfidence(emotionMetrics, contextData);
      
      // 7. 분석 결과 저장
      this.lastAnalysis = emotionMetrics;
      
      // 8. 이벤트 기록
      this.recordEmotionEvent(emotionMetrics, contextData);

      const processingTime = Date.now() - this.analysisStartTime;

      return {
        metrics: emotionMetrics,
        insights,
        recommendations,
        confidence,
        processingTime
      };

    } catch (error) {
      console.error('Emotion analysis failed:', error);
      
      // 실패 시 기본값 반환
      return this.createFallbackResult();
    }
  }

  /**
   * 텍스트 내용 감정 분석
   */
  private analyzeTextEmotion(text: string): {
    sentiment: EmotionSentiment;
    intensity: EmotionIntensity;
    emotionalWords: string[];
    energyLevel: number;
    complexityScore: number;
  } {
    const words = text.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let positiveScore = 0;
    let negativeScore = 0;
    let stressScore = 0;
    let flowScore = 0;
    let creativeScore = 0;
    let focusScore = 0;
    
    const emotionalWords: string[] = [];

    // 키워드 기반 감정 점수 계산
    words.forEach(word => {
      // 긍정적 감정
      if (this.emotionKeywords.positive.high.includes(word)) {
        positiveScore += 3;
        emotionalWords.push(word);
      } else if (this.emotionKeywords.positive.medium.includes(word)) {
        positiveScore += 2;
        emotionalWords.push(word);
      } else if (this.emotionKeywords.positive.low.includes(word)) {
        positiveScore += 1;
        emotionalWords.push(word);
      }
      
      // 부정적 감정
      if (this.emotionKeywords.negative.high.includes(word)) {
        negativeScore += 3;
        emotionalWords.push(word);
      } else if (this.emotionKeywords.negative.medium.includes(word)) {
        negativeScore += 2;
        emotionalWords.push(word);
      } else if (this.emotionKeywords.negative.low.includes(word)) {
        negativeScore += 1;
        emotionalWords.push(word);
      }
      
      // 특수 상태
      if (this.emotionKeywords.stress.includes(word)) {
        stressScore += 2;
        emotionalWords.push(word);
      }
      if (this.emotionKeywords.flow.includes(word)) {
        flowScore += 2;
        emotionalWords.push(word);
      }
      if (this.emotionKeywords.creative.includes(word)) {
        creativeScore += 2;
        emotionalWords.push(word);
      }
      if (this.emotionKeywords.focus.includes(word)) {
        focusScore += 2;
        emotionalWords.push(word);
      }
    });

    // 감정 강도 계산
    const totalEmotionalWords = positiveScore + negativeScore;
    const intensity = Math.min(1, totalEmotionalWords / Math.max(words.length / 10, 1));

    // 감정 판정
    let sentiment: EmotionSentiment;
    if (positiveScore > negativeScore * 1.5) {
      sentiment = 'positive';
    } else if (negativeScore > positiveScore * 1.5) {
      sentiment = 'negative';
    } else if (positiveScore > 0 && negativeScore > 0) {
      sentiment = 'mixed';
    } else {
      sentiment = 'neutral';
    }

    // 에너지 레벨 (문장 길이와 복잡성 기반)
    const avgSentenceLength = sentences.reduce((sum, s) => sum + s.length, 0) / sentences.length;
    const energyLevel = Math.min(1, (avgSentenceLength / 100) + (creativeScore / 10));

    // 복잡성 점수 (단어 다양성과 길이 기반)
    const uniqueWords = new Set(words).size;
    const complexityScore = Math.min(1, (uniqueWords / Math.max(words.length, 1)) + (avgSentenceLength / 200));

    return {
      sentiment,
      intensity,
      emotionalWords,
      energyLevel,
      complexityScore
    };
  }

  /**
   * 타이핑 패턴 감정 분석
   */
  private analyzeTypingPattern(metrics: {
    wpm: number;
    averageWPM: number;
    pauseDuration: number;
    isTyping: boolean;
    sessionDuration: number;
    keystrokeBuffer: Date[];
    deletionCount?: number;
    backspaceCount?: number;
  }): {
    writingFlow: WritingFlow;
    focusState: FocusState;
    stressLevel: number;
    flowScore: number;
    consistencyScore: number;
  } {
    const { wpm, averageWPM, pauseDuration, sessionDuration, keystrokeBuffer, deletionCount = 0, backspaceCount = 0 } = metrics;

    // 글쓰기 흐름 분석
    let writingFlow: WritingFlow;
    if (wpm > averageWPM * 1.3) {
      writingFlow = 'inspired';
    } else if (wpm > averageWPM * 0.8) {
      writingFlow = 'smooth';
    } else if (pauseDuration > 10000) {
      writingFlow = 'blocked';
    } else if (deletionCount > keystrokeBuffer.length * 0.3) {
      writingFlow = 'hesitant';
    } else if (wpm > averageWPM * 1.1) {
      writingFlow = 'rushed';
    } else {
      writingFlow = 'smooth';
    }

    // 집중 상태 분석
    let focusState: FocusState;
    const deletionRatio = deletionCount / Math.max(keystrokeBuffer.length, 1);
    
    if (pauseDuration > 30000) {
      focusState = 'distracted';
    } else if (deletionRatio > 0.4) {
      focusState = 'overwhelmed';
    } else if (wpm > averageWPM * 0.9 && pauseDuration < 5000) {
      focusState = 'focused';
    } else {
      focusState = 'relaxed';
    }

    // 스트레스 레벨 계산
    const stressIndicators = [
      deletionRatio > 0.3 ? 0.3 : 0,
      pauseDuration > 20000 ? 0.2 : 0,
      backspaceCount > keystrokeBuffer.length * 0.2 ? 0.2 : 0,
      wpm < averageWPM * 0.5 ? 0.3 : 0
    ];
    const stressLevel = Math.min(1, stressIndicators.reduce((sum, val) => sum + val, 0));

    // 흐름 점수 계산
    const wpmConsistency = 1 - Math.abs(wpm - averageWPM) / Math.max(averageWPM, 1);
    const pauseConsistency = pauseDuration < 10000 ? 1 : Math.max(0, 1 - pauseDuration / 30000);
    const flowScore = (wpmConsistency + pauseConsistency) / 2;

    // 일관성 점수 계산
    const consistencyScore = Math.max(0, 1 - stressLevel) * flowScore;

    return {
      writingFlow,
      focusState,
      stressLevel,
      flowScore,
      consistencyScore
    };
  }

  /**
   * 종합 감정 메트릭 생성
   */
  private synthesizeEmotionMetrics(
    textEmotion: any,
    typingEmotion: any,
    contextData: any,
    typingMetrics: any
  ): EmotionMetrics {
    const now = new Date();

    // 작업 모드 추론
    let writingMode: WritingMode;
    if (typingMetrics.deletionRate > 0.3 && typingEmotion.stressLevel > 0.6) {
      writingMode = 'editing';
    } else if (typingEmotion.writingFlow === 'inspired' && textEmotion.energyLevel > 0.7) {
      writingMode = 'creative';
    } else if (typingMetrics.pauseFrequency > 0.5 && typingMetrics.wpm < 30) {
      writingMode = 'planning';
    } else if (textEmotion.complexityScore < 0.3 && typingEmotion.focusState === 'focused') {
      writingMode = 'review';
    } else {
      writingMode = 'creative';
    }

    return {
      sentiment: textEmotion.sentiment,
      intensity: textEmotion.intensity,
      confidence: this.calculateBaseConfidence(textEmotion, typingEmotion),
      writingFlow: typingEmotion.writingFlow,
      focusState: typingEmotion.focusState,
      writingMode,
      stressIndicators: {
        deletionRate: typingMetrics.deletionRate,
        pauseFrequency: typingMetrics.pauseFrequency,
        revisionCount: typingMetrics.deletionRate > 0.3 ? 1 : 0, // deletionRate 기반으로 추정
        backspaceRatio: typingMetrics.deletionRate, // deletionRate를 backspaceRatio 대용으로 사용
        hesitationScore: typingMetrics.hesitationScore
      },
      productivityIndicators: {
        flowScore: typingEmotion.flowScore,
        consistencyScore: typingEmotion.consistencyScore,
        inspirationLevel: typingEmotion.writingFlow === 'inspired' ? 1 : textEmotion.energyLevel,
        effortLevel: Math.min(1, typingMetrics.wpm / Math.max(typingMetrics.averageWPM, 1))
      },
      textAnalysis: {
        emotionalWords: textEmotion.emotionalWords,
        complexityScore: textEmotion.complexityScore,
        energyLevel: textEmotion.energyLevel,
        sentenceVariety: Math.min(1, textContent.split(/[.!?]/).length / 10)
      },
      timestamp: now,
      sessionDuration: contextData.sessionDuration,
      timeOfDay: now.getHours()
    };
  }

  /**
   * 기본 신뢰도 계산
   */
  private calculateBaseConfidence(textEmotion: any, typingEmotion: any): ConfidenceScore {
    let confidence = 0.5; // 기본값

    // 텍스트 분석 신뢰도
    if (textEmotion.emotionalWords.length > 0) {
      confidence += 0.2;
    }
    if (textEmotion.intensity > 0.5) {
      confidence += 0.15;
    }

    // 타이핑 패턴 신뢰도  
    if (typingEmotion.consistencyScore > 0.7) {
      confidence += 0.15;
    }
    if (typingEmotion.flowScore > 0.6) {
      confidence += 0.1;
    }

    return Math.min(1, confidence);
  }

  /**
   * 인사이트 생성
   */
  private generateInsights(metrics: EmotionMetrics): EmotionInsights {
    return {
      sessionSummary: {
        dominantEmotion: metrics.sentiment,
        averageFlow: metrics.writingFlow,
        stressEpisodes: metrics.stressIndicators.hesitationScore > 0.7 ? 1 : 0,
        inspirationMoments: metrics.productivityIndicators.inspirationLevel > 0.8 ? 1 : 0,
        productivityScore: (metrics.productivityIndicators.flowScore + metrics.productivityIndicators.effortLevel) / 2
      },
      patterns: {
        emotionalConsistency: 1 - metrics.intensity, // 낮은 강도 변화 = 높은 일관성
        flowStability: metrics.productivityIndicators.flowScore,
        stressManagement: 1 - metrics.stressIndicators.hesitationScore,
        creativityLevel: metrics.productivityIndicators.inspirationLevel
      },
      recommendations: [],
      progress: {
        emotionalWellbeing: (1 - metrics.stressIndicators.hesitationScore + (metrics.sentiment === 'positive' ? 0.3 : 0)) / 1.3,
        writingEffectiveness: metrics.productivityIndicators.flowScore,
        overallSatisfaction: (metrics.productivityIndicators.flowScore + metrics.productivityIndicators.inspirationLevel) / 2
      }
    };
  }

  /**
   * 추천 사항 생성
   */
  private generateRecommendations(metrics: EmotionMetrics, insights: EmotionInsights): EmotionInsights['recommendations'] {
    const recommendations: EmotionInsights['recommendations'] = [];

    // 스트레스 감지 시 휴식 추천
    if (metrics.stressIndicators.hesitationScore > 0.7) {
      recommendations.push({
        type: 'break',
        message: '높은 스트레스가 감지되었습니다. 잠시 휴식을 취해보세요.',
        confidence: 0.8,
        urgency: 'high'
      });
    }

    // 블록 상태 시 환경 변화 추천
    if (metrics.writingFlow === 'blocked') {
      recommendations.push({
        type: 'environment_change',
        message: '글쓰기가 막힌 것 같습니다. 환경을 바꿔보거나 다른 섹션을 작업해보세요.',
        confidence: 0.7,
        urgency: 'medium'
      });
    }

    // 영감 상태 시 모드 전환 추천
    if (metrics.productivityIndicators.inspirationLevel > 0.8 && metrics.writingMode !== 'creative') {
      recommendations.push({
        type: 'writing_mode_switch',
        message: '창작 영감이 높습니다! 창작 모드로 전환해보세요.',
        confidence: 0.9,
        urgency: 'low'
      });
    }

    return recommendations;
  }

  /**
   * 전체 신뢰도 계산
   */
  private calculateConfidence(metrics: EmotionMetrics, contextData: any): ConfidenceScore {
    let confidence = metrics.confidence;

    // 컨텍스트 데이터 품질
    if (contextData.documentLength > 250) { // 대략 50단어 = 250자
      confidence += 0.1;
    }
    if (typingMetrics.burstPattern === 'burst') {
      confidence += 0.05;
    }

    // 개인화 프로필 활용
    if (this.emotionProfile && this.config.personalization.enabled) {
      confidence += 0.1;
    }

    return Math.min(1, confidence);
  }

  /**
   * 감정 이벤트 기록
   */
  private recordEmotionEvent(metrics: EmotionMetrics, contextData: any): void {
    const event: EmotionContextEvent = {
      type: this.determineEventType(metrics),
      timestamp: new Date(),
      previousState: this.lastAnalysis || undefined,
      currentState: metrics,
      trigger: 'text_analysis',
      confidence: metrics.confidence,
      context: {
        documentLength: contextData.documentLength,
        sessionDuration: contextData.sessionDuration,
        timeOfDay: contextData.timeOfDay,
        genre: contextData.genre || 'general'
      }
    };

    this.eventHistory.unshift(event);
    
    // 최근 100개 이벤트만 유지
    if (this.eventHistory.length > 100) {
      this.eventHistory = this.eventHistory.slice(0, 100);
    }
  }

  /**
   * 이벤트 타입 결정
   */
  private determineEventType(metrics: EmotionMetrics): EmotionContextEvent['type'] {
    if (this.lastAnalysis) {
      if (metrics.sentiment !== this.lastAnalysis.sentiment) {
        return 'emotion_change';
      }
      if (metrics.writingFlow !== this.lastAnalysis.writingFlow) {
        return 'flow_state_change';
      }
      if (metrics.stressIndicators.hesitationScore > 0.7) {
        return 'stress_detected';
      }
      if (metrics.productivityIndicators.inspirationLevel > 0.8) {
        return 'inspiration_burst';
      }
    }
    return 'emotion_change';
  }

  /**
   * 실패 시 기본 결과 생성
   */
  private createFallbackResult(): EmotionAnalysisResult {
    const fallbackMetrics: EmotionMetrics = {
      sentiment: 'neutral',
      intensity: 0,
      confidence: 0.1,
      writingFlow: 'smooth',
      focusState: 'relaxed',
      writingMode: 'creative',
      stressIndicators: {
        deletionRate: 0,
        pauseFrequency: 0,
        revisionCount: 0,
        backspaceRatio: 0,
        hesitationScore: 0
      },
      productivityIndicators: {
        flowScore: 0.5,
        consistencyScore: 0.5,
        inspirationLevel: 0.5,
        effortLevel: 0.5
      },
      textAnalysis: {
        emotionalWords: [],
        complexityScore: 0.5,
        energyLevel: 0.5,
        sentenceVariety: 0.5
      },
      timestamp: new Date(),
      sessionDuration: 0,
      timeOfDay: new Date().getHours()
    };

    return {
      metrics: fallbackMetrics,
      insights: this.generateInsights(fallbackMetrics),
      recommendations: [],
      confidence: 0.1,
      processingTime: Date.now() - this.analysisStartTime
    };
  }

  /**
   * 최근 감정 이벤트 조회
   */
  getRecentEvents(count: number = 10): EmotionContextEvent[] {
    return this.eventHistory.slice(0, count);
  }

  /**
   * 현재 감정 상태 조회
   */
  getCurrentEmotionState(): EmotionMetrics | null {
    return this.lastAnalysis;
  }

  /**
   * 엔진 리셋
   */
  reset(): void {
    this.eventHistory = [];
    this.lastAnalysis = null;
    this.emotionProfile = null;
  }
}

// 싱글톤 인스턴스 export
export const emotionDetectionEngine = EmotionDetectionEngine.getInstance();