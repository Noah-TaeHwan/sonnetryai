/**
 * Emotion Detection Types
 * 감정 인식 시스템을 위한 타입 정의
 */

// 기본 감정 상태
export type EmotionSentiment = 'positive' | 'negative' | 'neutral' | 'mixed';

// 글쓰기 흐름 상태
export type WritingFlow = 'smooth' | 'hesitant' | 'rushed' | 'blocked' | 'inspired';

// 작가의 작업 모드
export type WritingMode = 'creative' | 'editing' | 'planning' | 'research' | 'review';

// 집중 상태
export type FocusState = 'focused' | 'distracted' | 'overwhelmed' | 'relaxed';

// 감정 강도 (0-1)
export type EmotionIntensity = number;

// 신뢰도 점수 (0-1)
export type ConfidenceScore = number;

/**
 * 감정 메트릭스 인터페이스
 */
export interface EmotionMetrics {
  // 기본 감정 분석
  sentiment: EmotionSentiment;
  intensity: EmotionIntensity;
  confidence: ConfidenceScore;
  
  // 글쓰기 흐름 분석
  writingFlow: WritingFlow;
  focusState: FocusState;
  writingMode: WritingMode;
  
  // 스트레스 지표
  stressIndicators: {
    deletionRate: number;        // 삭제 빈도 (per minute)
    pauseFrequency: number;      // 일시정지 빈도
    revisionCount: number;       // 수정 횟수
    backspaceRatio: number;      // 백스페이스 비율 (0-1)
    hesitationScore: number;     // 망설임 점수 (0-1)
  };
  
  // 생산성 지표
  productivityIndicators: {
    flowScore: number;           // 흐름 점수 (0-1)
    consistencyScore: number;    // 일관성 점수 (0-1)
    inspirationLevel: number;    // 영감 수준 (0-1)
    effortLevel: number;         // 노력 수준 (0-1)
  };
  
  // 텍스트 분석 결과
  textAnalysis: {
    emotionalWords: string[];    // 감정적 단어들
    complexityScore: number;     // 복잡성 점수 (0-1)
    energyLevel: number;         // 에너지 수준 (0-1)
    sentenceVariety: number;     // 문장 다양성 (0-1)
  };
  
  // 시간 정보
  timestamp: Date;
  sessionDuration: number;       // 현재 세션 지속 시간 (ms)
  timeOfDay: number;            // 시간대 (0-23)
}

/**
 * 감정 기반 컨텍스트 이벤트
 */
export interface EmotionContextEvent {
  type: 'emotion_change' | 'flow_state_change' | 'stress_detected' | 'inspiration_burst';
  timestamp: Date;
  previousState?: Partial<EmotionMetrics>;
  currentState: EmotionMetrics;
  trigger: 'text_analysis' | 'typing_pattern' | 'pause_analysis' | 'deletion_pattern';
  confidence: ConfidenceScore;
  
  // 추가 컨텍스트 정보
  context: {
    wordCount: number;
    cursorPosition: number;
    currentParagraph: string;
    recentActions: string[];     // ['type', 'delete', 'pause', etc.]
  };
}

/**
 * 감정 기반 규칙 시스템
 */
export interface EmotionBasedRule {
  id: string;
  name: string;
  description: string;
  
  // 트리거 조건
  trigger: {
    emotionStates: EmotionSentiment[];
    flowStates: WritingFlow[];
    focusStates: FocusState[];
    stressThreshold?: number;    // 스트레스 임계값
    inspirationThreshold?: number; // 영감 임계값
  };
  
  // 실행할 액션
  action: {
    cardActions: {
      [cardId: string]: 'expand' | 'collapse' | 'peek' | 'highlight' | 'minimize';
    };
    duration?: number;           // 액션 지속 시간 (ms)
    priority: 'low' | 'medium' | 'high' | 'critical';
  };
  
  // 조건 확인 함수
  condition: (emotion: EmotionMetrics, context: any) => boolean;
  
  // 개인화 가중치
  personalWeight: number;       // 사용자별 가중치 (0-2)
  learningFactor: number;       // 학습 반영도 (0-1)
}

/**
 * 감정 패턴 프로필
 */
export interface EmotionProfile {
  userId: string;
  
  // 기본 감정 패턴
  baselineEmotion: EmotionSentiment;
  emotionalRange: {
    min: EmotionIntensity;
    max: EmotionIntensity;
    average: EmotionIntensity;
  };
  
  // 글쓰기 스타일 패턴
  writingStylePatterns: {
    preferredFlow: WritingFlow;
    optimalFocusState: FocusState;
    productiveEmotions: EmotionSentiment[];
    stressThresholds: {
      warning: number;           // 경고 임계값
      critical: number;          // 위험 임계값
    };
  };
  
  // 시간대별 패턴
  temporalPatterns: {
    [hour: number]: {
      typicalEmotion: EmotionSentiment;
      productivityLevel: number;
      focusCapability: number;
    };
  };
  
  // 학습 메타데이터
  learningMetrics: {
    samplesCollected: number;
    lastUpdated: Date;
    confidenceLevel: ConfidenceScore;
    adaptationRate: number;      // 학습 속도 (0-1)
  };
}

/**
 * 감정 분석 설정
 */
export interface EmotionAnalysisConfig {
  // 분석 강도
  analysisDepth: 'basic' | 'standard' | 'detailed' | 'comprehensive';
  
  // 업데이트 간격
  updateInterval: number;        // ms
  
  // 감도 설정
  sensitivity: {
    emotionDetection: number;    // 감정 감지 감도 (0-1)
    stressDetection: number;     // 스트레스 감지 감도 (0-1)
    flowDetection: number;       // 흐름 감지 감도 (0-1)
  };
  
  // 임계값 설정
  thresholds: {
    significantChange: number;   // 유의미한 변화 임계값
    emergencyIntervention: number; // 긴급 개입 임계값
    inspirationDetection: number; // 영감 감지 임계값
  };
  
  // 개인화 설정
  personalization: {
    enabled: boolean;
    adaptationSpeed: number;     // 적응 속도 (0-1)
    useHistoricalData: boolean;
    confidenceThreshold: number; // 개인화 적용 신뢰도 임계값
  };
}

/**
 * 감정 인사이트 데이터
 */
export interface EmotionInsights {
  // 현재 세션 요약
  sessionSummary: {
    dominantEmotion: EmotionSentiment;
    averageFlow: WritingFlow;
    stressEpisodes: number;
    inspirationMoments: number;
    productivityScore: number;
  };
  
  // 패턴 분석
  patterns: {
    emotionalConsistency: number;
    flowStability: number;
    stressManagement: number;
    creativityLevel: number;
  };
  
  // 개선 제안
  recommendations: {
    type: 'break' | 'environment_change' | 'writing_mode_switch' | 'topic_change';
    message: string;
    confidence: ConfidenceScore;
    urgency: 'low' | 'medium' | 'high';
  }[];
  
  // 진행 상황
  progress: {
    emotionalWellbeing: number;  // 감정 웰빙 점수 (0-1)
    writingEffectiveness: number; // 글쓰기 효과성 (0-1)
    overallSatisfaction: number; // 전체 만족도 (0-1)
  };
}

/**
 * 감정 이벤트 로그
 */
export interface EmotionEventLog {
  events: EmotionContextEvent[];
  sessionId: string;
  startTime: Date;
  endTime?: Date;
  summary?: EmotionInsights;
}

/**
 * 감정 분석 결과
 */
export interface EmotionAnalysisResult {
  metrics: EmotionMetrics;
  insights: EmotionInsights;
  recommendations: EmotionInsights['recommendations'];
  confidence: ConfidenceScore;
  processingTime: number;       // 분석 소요 시간 (ms)
}