import type { ChatContext } from './ai-chat-service';
import type { EmotionMetrics, EmotionSentiment, WritingFlow, FocusState } from '../types/emotion.types';

export type ResponseLength = 'brief' | 'detailed' | 'comprehensive';
export type CreativityLevel = 'conservative' | 'balanced' | 'creative';
export type Genre = 'fantasy' | 'romance' | 'mystery' | 'thriller' | 'sci-fi' | 'historical' | 'literary' | 'young-adult' | 'horror' | 'comedy' | 'drama' | 'general';

export interface ResponseQualitySettings {
  length: ResponseLength;
  creativity: CreativityLevel;
  genre?: Genre;
  userPreferences?: {
    formalityLevel: 'casual' | 'professional' | 'academic';
    includeExamples: boolean;
    includeExplanations: boolean;
    preferActionableAdvice: boolean;
  };
}

/**
 * 🧠 감정 인식 기반 품질 평가 설정 (Phase 4: AI Chat 감정 조정)
 */
export interface EmotionAwareQualitySettings extends ResponseQualitySettings {
  emotionWeights?: {
    empathy: number;          // 공감적 응답 중요도 (0-1)
    patience: number;         // 인내심 있는 접근 (0-1)
    engagement: number;       // 참여도와 상호작용 (0-1)
    clarity: number;          // 명확성과 이해도 (0-1)
    supportiveness: number;   // 지지적 태도 (0-1)
    adaptability: number;     // 상황 적응성 (0-1)
  };
  emotionSensitivity?: 'low' | 'medium' | 'high';
}

/**
 * 감정별 품질 가중치 매핑
 */
export interface EmotionQualityWeights {
  [key: string]: {
    empathy: number;
    patience: number;
    engagement: number;
    clarity: number;
    supportiveness: number;
    adaptability: number;
  };
}

/**
 * 감정 기반 피드백 데이터
 */
export interface EmotionAwareFeedbackData extends FeedbackData {
  emotionContext?: {
    sentiment: EmotionSentiment;
    writingFlow: WritingFlow;
    focusState: FocusState;
    stressLevel: number;
    emotionIntensity: number;
  };
  emotionMatching?: {
    appropriateTone: number;     // 톤 적절성 (0-1)
    emotionalSupport: number;    // 감정적 지지 (0-1)
    contextAwareness: number;    // 상황 인식 (0-1)
    responseRelevance: number;   // 응답 적절성 (0-1)
  };
}

export interface FeedbackData {
  messageId: string;
  sessionId: string;
  rating: 'positive' | 'negative';
  feedback?: string;
  timestamp: Date;
  context: {
    mode: string;
    settings: ResponseQualitySettings;
    messageLength: number;
    responseTime: number;
  };
}

export class AIResponseQualityManager {
  private static readonly GENRE_PROMPTS: Record<Genre, string> = {
    fantasy: `
판타지 장르 특성을 고려하여:
- 마법 시스템의 일관성 유지
- 세계관 설정의 논리적 구조
- 캐릭터의 능력과 한계 명확화
- 판타지 요소와 현실성의 균형
- 독자의 몰입을 위한 상세한 묘사`,

    romance: `
로맨스 장르 특성을 고려하여:
- 캐릭터 간 감정 발전의 자연스러움
- 로맨틱한 긴장감과 갈등 조성
- 대화를 통한 감정 표현 강화
- 내적 갈등과 외적 장애물의 균형
- 독자의 감정 이입을 위한 섬세한 묘사`,

    mystery: `
미스터리 장르 특성을 고려하여:
- 단서와 복선의 논리적 배치
- 독자의 추리 참여 유도
- 긴장감과 서스펜스 유지
- 캐릭터의 동기와 알리바이 설정
- 반전과 해결의 만족도 극대화`,

    thriller: `
스릴러 장르 특성을 고려하여:
- 긴박감과 위기감 조성
- 액션 시퀀스의 생동감
- 캐릭터의 심리적 압박감 표현
- 예측 불가능한 전개
- 독자의 심장박동을 높이는 연출`,

    'sci-fi': `
SF 장르 특성을 고려하여:
- 과학적 설정의 논리적 타당성
- 미래 기술과 사회의 상상력
- 철학적 주제 의식 포함
- 캐릭터와 기술의 상호작용
- 현실성과 상상력의 조화`,

    historical: `
역사 소설 특성을 고려하여:
- 시대적 배경의 정확성
- 당시 언어와 문화 반영
- 역사적 인물과 사건의 고증
- 현대적 해석과 역사적 사실의 균형
- 독자의 역사 이해 증진`,

    literary: `
문학 소설 특성을 고려하여:
- 깊이 있는 주제 의식
- 상징과 은유의 효과적 활용
- 캐릭터의 내적 성장과 변화
- 언어의 예술적 표현
- 독자의 사고와 감정에 미치는 영향`,

    'young-adult': `
청소년 소설 특성을 고려하여:
- 청소년 독자의 관심사 반영
- 성장과 정체성 탐구 주제
- 또래 관계와 가족 갈등
- 희망적이고 긍정적인 메시지
- 접근하기 쉬운 언어와 표현`,

    horror: `
호러 장르 특성을 고려하여:
- 공포감과 불안감 조성
- 심리적 공포와 물리적 공포의 균형
- 분위기와 긴장감 연출
- 예측 불가능한 공포 요소
- 독자의 상상력을 자극하는 묘사`,

    comedy: `
코미디 장르 특성을 고려하여:
- 유머와 웃음 요소 강화
- 캐릭터의 개성적 특징 활용
- 상황의 아이러니와 반전
- 독자의 공감을 이끄는 유머
- 밝고 경쾌한 분위기 조성`,

    drama: `
드라마 장르 특성을 고려하여:
- 인간관계의 복잡성과 갈등
- 감정의 깊이와 진정성
- 현실적이고 공감 가능한 상황
- 캐릭터의 성장과 변화
- 독자의 감정적 몰입 유도`,

    general: `
일반적인 창작 특성을 고려하여:
- 독자의 흥미와 몰입도 유지
- 명확하고 이해하기 쉬운 표현
- 적절한 갈등과 해결
- 캐릭터의 매력과 개성
- 스토리의 일관성과 완성도`
  };

  private static readonly LENGTH_MODIFIERS: Record<ResponseLength, string> = {
    brief: `
응답 길이: 간단명료 (100-200자)
- 핵심 포인트만 간결하게
- 즉시 실행 가능한 조언
- 불필요한 설명 최소화
- 명확한 결론 제시`,

    detailed: `
응답 길이: 상세 설명 (300-600자)
- 구체적인 예시와 설명 포함
- 단계별 실행 방안 제시
- 이유와 근거 설명
- 추가 고려사항 언급`,

    comprehensive: `
응답 길이: 매우 상세 (600자 이상)
- 포괄적이고 심층적인 분석
- 다양한 관점과 대안 제시
- 상세한 예시와 참고 자료
- 장기적 관점의 조언 포함`
  };

  private static readonly CREATIVITY_MODIFIERS: Record<CreativityLevel, string> = {
    conservative: `
창의성 수준: 보수적 접근
- 검증된 방법과 전통적 기법 활용
- 안전하고 확실한 조언 제공
- 위험 요소 최소화
- 점진적이고 단계적 개선 제안
- 기존 스타일과 톤 유지`,

    balanced: `
창의성 수준: 균형잡힌 접근
- 전통적 방법과 새로운 아이디어의 조화
- 적절한 도전과 안정성의 균형
- 다양한 옵션 제시
- 상황에 맞는 유연한 조언
- 독창성과 실용성 고려`,

    creative: `
창의성 수준: 창의적 접근
- 혁신적이고 독창적인 아이디어 제안
- 기존 관습에서 벗어난 접근
- 실험적이고 도전적인 방법 권장
- 예술적 표현과 독특한 스타일 추구
- 독자의 예상을 뒤엎는 전개 제안`
  };

  /**
   * 🧠 감정별 품질 가중치 매핑 (Phase 4: AI Chat 감정 조정)
   */
  private static readonly EMOTION_QUALITY_WEIGHTS: EmotionQualityWeights = {
    // 감정 상태별 가중치
    negative: {
      empathy: 0.9,         // 부정적 감정 시 공감이 최우선
      patience: 0.8,        // 인내심 있는 접근 필요
      engagement: 0.6,      // 적당한 참여도 유지
      clarity: 0.8,         // 명확한 소통 중요
      supportiveness: 0.9,  // 지지적 태도 필수
      adaptability: 0.7     // 상황에 맞춘 적응
    },
    positive: {
      empathy: 0.6,         // 기본적인 공감 유지
      patience: 0.5,        // 빠른 진행 가능
      engagement: 0.9,      // 높은 참여도로 에너지 매칭
      clarity: 0.7,         // 명확성 유지
      supportiveness: 0.6,  // 적당한 지지
      adaptability: 0.8     // 창의적 도전 수용
    },
    neutral: {
      empathy: 0.7,         // 균형잡힌 공감
      patience: 0.7,        // 적당한 속도
      engagement: 0.7,      // 표준 참여도
      clarity: 0.8,         // 명확성 중시
      supportiveness: 0.7,  // 균형잡힌 지지
      adaptability: 0.8     // 유연한 대응
    },
    mixed: {
      empathy: 0.8,         // 복잡한 감정 상태 이해
      patience: 0.8,        // 신중한 접근
      engagement: 0.7,      // 적절한 참여
      clarity: 0.9,         // 혼란 방지를 위한 명확성
      supportiveness: 0.8,  // 안정감 제공
      adaptability: 0.9     // 상황 변화에 유연 대응
    },

    // 글쓰기 흐름별 가중치
    blocked: {
      empathy: 0.9,         // 블록 상태 이해
      patience: 0.9,        // 충분한 시간 허용
      engagement: 0.5,      // 부담 줄이는 참여
      clarity: 0.8,         // 명확한 단계 제시
      supportiveness: 0.9,  // 강한 지지와 격려
      adaptability: 0.8     // 다양한 해결책 제시
    },
    inspired: {
      empathy: 0.6,         // 기본적 이해
      patience: 0.4,        // 빠른 진행
      engagement: 0.9,      // 영감 유지를 위한 높은 참여
      clarity: 0.7,         // 흐름 방해하지 않는 선에서
      supportiveness: 0.6,  // 창의성 독려
      adaptability: 0.9     // 창의적 방향 수용
    },
    smooth: {
      empathy: 0.6,         // 적당한 공감
      patience: 0.6,        // 정상 속도
      engagement: 0.8,      // 좋은 흐름 유지
      clarity: 0.8,         // 지속적 명확성
      supportiveness: 0.7,  // 지속적 지지
      adaptability: 0.7     // 흐름 유지 우선
    },
    hesitant: {
      empathy: 0.8,         // 망설임 이해
      patience: 0.9,        // 충분한 시간 제공
      engagement: 0.6,      // 부담 없는 참여
      clarity: 0.9,         // 매우 명확한 안내
      supportiveness: 0.8,  // 확신 제공
      adaptability: 0.7     // 안전한 대안 제시
    },
    rushed: {
      empathy: 0.7,         // 급함 이해
      patience: 0.3,        // 빠른 대응
      engagement: 0.8,      // 효율적 참여
      clarity: 0.9,         // 즉시 이해 가능한 명확성
      supportiveness: 0.6,  // 효율성 우선
      adaptability: 0.8     // 빠른 해결책
    },

    // 집중 상태별 가중치
    focused: {
      empathy: 0.6,         // 기본적 이해
      patience: 0.7,        // 집중 방해하지 않는 속도
      engagement: 0.8,      // 집중력 유지 지원
      clarity: 0.9,         // 집중력 지원을 위한 명확성
      supportiveness: 0.6,  // 집중 유지 우선
      adaptability: 0.7     // 집중 흐름 고려
    },
    distracted: {
      empathy: 0.7,         // 산만함 이해
      patience: 0.8,        // 주의 집중을 위한 시간
      engagement: 0.9,      // 관심 끌기 위한 높은 참여
      clarity: 0.9,         // 주의 집중을 위한 명확성
      supportiveness: 0.7,  // 재집중 도움
      adaptability: 0.8     // 주의 끄는 다양한 방법
    },
    overwhelmed: {
      empathy: 0.9,         // 압도감 완전 이해
      patience: 0.9,        // 충분한 여유 제공
      engagement: 0.4,      // 부담 최소화
      clarity: 0.9,         // 단순명료함
      supportiveness: 0.9,  // 강한 지지와 안정감
      adaptability: 0.6     // 단순한 대안만 제시
    },
    relaxed: {
      empathy: 0.6,         // 편안함 유지
      patience: 0.6,        // 여유로운 속도
      engagement: 0.7,      // 편안한 참여
      clarity: 0.7,         // 적절한 명확성
      supportiveness: 0.6,  // 편안한 분위기 유지
      adaptability: 0.8     // 창의적 탐구 가능
    }
  };

  /**
   * 한국어 창작 특화 기본 프롬프트 생성
   */
  static buildKoreanWritingPrompt(): string {
    return `
당신은 한국어 창작 전문가입니다. 다음 특성을 고려하여 응답해주세요:

한국어 창작 특성:
- 한국어의 높임법과 존댓말 체계 활용
- 한국 문화와 정서에 맞는 표현
- 웹소설과 전통 문학의 특성 이해
- 한국 독자의 선호도와 트렌드 반영
- 한국어 특유의 의성어, 의태어 활용

문체 가이드라인:
- 자연스럽고 읽기 쉬운 문장 구성
- 적절한 문단 나누기와 호흡
- 감정 표현의 섬세함과 깊이
- 대화체의 생동감과 개성
- 묘사의 구체성과 생생함`;
  }

  /**
   * 장르별 특화 프롬프트 생성
   */
  static buildGenrePrompt(genre: Genre): string {
    return this.GENRE_PROMPTS[genre] || this.GENRE_PROMPTS.general;
  }

  /**
   * 응답 길이 설정 프롬프트 생성
   */
  static buildLengthPrompt(length: ResponseLength): string {
    return this.LENGTH_MODIFIERS[length];
  }

  /**
   * 창의성 수준 프롬프트 생성
   */
  static buildCreativityPrompt(creativity: CreativityLevel): string {
    return this.CREATIVITY_MODIFIERS[creativity];
  }

  /**
   * 통합 품질 프롬프트 생성
   */
  static buildQualityPrompt(
    settings: ResponseQualitySettings,
    context: ChatContext,
    mode: string
  ): string {
    let qualityPrompt = this.buildKoreanWritingPrompt();

    // 장르별 특화
    if (settings.genre) {
      qualityPrompt += '\n\n' + this.buildGenrePrompt(settings.genre);
    }

    // 응답 길이 설정
    qualityPrompt += '\n\n' + this.buildLengthPrompt(settings.length);

    // 창의성 수준 설정
    qualityPrompt += '\n\n' + this.buildCreativityPrompt(settings.creativity);

    // 사용자 선호도 반영
    if (settings.userPreferences) {
      const prefs = settings.userPreferences;
      qualityPrompt += '\n\n사용자 선호도:';
      
      if (prefs.formalityLevel) {
        const formalityMap = {
          casual: '친근하고 편안한 톤',
          professional: '전문적이고 정중한 톤',
          academic: '학술적이고 정확한 톤'
        };
        qualityPrompt += `\n- 톤: ${formalityMap[prefs.formalityLevel]}`;
      }

      if (prefs.includeExamples) {
        qualityPrompt += '\n- 구체적인 예시와 샘플 텍스트 포함';
      }

      if (prefs.includeExplanations) {
        qualityPrompt += '\n- 조언의 이유와 근거 상세 설명';
      }

      if (prefs.preferActionableAdvice) {
        qualityPrompt += '\n- 즉시 실행 가능한 구체적 조언 우선';
      }
    }

    // 모드별 추가 지침
    switch (mode) {
      case 'writing_help':
        qualityPrompt += '\n\n글쓰기 지원 모드 특별 지침:\n- 선택된 텍스트가 있다면 구체적인 개선안 제시\n- 수정 전후 비교 예시 포함\n- 개선 이유와 효과 설명';
        break;
      case 'brainstorming':
        qualityPrompt += '\n\n브레인스토밍 모드 특별 지침:\n- 다양한 아이디어 옵션 제시 (3-5개)\n- 각 아이디어의 장단점 분석\n- 창의적이고 독창적인 접근 권장';
        break;
      case 'research':
        qualityPrompt += '\n\n연구 모드 특별 지침:\n- 설정의 논리적 일관성 검증\n- 잠재적 문제점과 해결책 제시\n- 참고 자료나 추가 조사 방향 안내';
        break;
    }

    return qualityPrompt;
  }

  /**
   * 🧠 감정 인식 기반 품질 가중치 계산 (Phase 4: AI Chat 감정 조정)
   */
  static calculateEmotionAwareWeights(emotion: EmotionMetrics): EmotionAwareQualitySettings['emotionWeights'] {
    const sentiment = emotion.sentiment;
    const writingFlow = emotion.writingFlow;
    const focusState = emotion.focusState;
    const stressLevel = emotion.stressIndicators.hesitationScore;

    // 기본 감정 상태 가중치
    let baseWeights = this.EMOTION_QUALITY_WEIGHTS[sentiment] || this.EMOTION_QUALITY_WEIGHTS.neutral;

    // 글쓰기 흐름 가중치
    const flowWeights = this.EMOTION_QUALITY_WEIGHTS[writingFlow] || this.EMOTION_QUALITY_WEIGHTS.smooth;

    // 집중 상태 가중치
    const focusWeights = this.EMOTION_QUALITY_WEIGHTS[focusState] || this.EMOTION_QUALITY_WEIGHTS.focused;

    // 가중치 조합 (기본 50%, 흐름 30%, 집중 20%)
    const combinedWeights: EmotionAwareQualitySettings['emotionWeights'] = {
      empathy: Math.min(1, baseWeights.empathy * 0.5 + flowWeights.empathy * 0.3 + focusWeights.empathy * 0.2),
      patience: Math.min(1, baseWeights.patience * 0.5 + flowWeights.patience * 0.3 + focusWeights.patience * 0.2),
      engagement: Math.min(1, baseWeights.engagement * 0.5 + flowWeights.engagement * 0.3 + focusWeights.engagement * 0.2),
      clarity: Math.min(1, baseWeights.clarity * 0.5 + flowWeights.clarity * 0.3 + focusWeights.clarity * 0.2),
      supportiveness: Math.min(1, baseWeights.supportiveness * 0.5 + flowWeights.supportiveness * 0.3 + focusWeights.supportiveness * 0.2),
      adaptability: Math.min(1, baseWeights.adaptability * 0.5 + flowWeights.adaptability * 0.3 + focusWeights.adaptability * 0.2)
    };

    // 스트레스 수준에 따른 조정
    if (stressLevel > 0.7) {
      // 높은 스트레스: 공감과 지지 강화, 참여도 감소
      combinedWeights.empathy = Math.min(1, combinedWeights.empathy! * 1.2);
      combinedWeights.supportiveness = Math.min(1, combinedWeights.supportiveness! * 1.2);
      combinedWeights.engagement = Math.max(0, combinedWeights.engagement! * 0.7);
      combinedWeights.clarity = Math.min(1, combinedWeights.clarity! * 1.1);
    } else if (stressLevel < 0.3) {
      // 낮은 스트레스: 참여도와 적응성 강화
      combinedWeights.engagement = Math.min(1, combinedWeights.engagement! * 1.2);
      combinedWeights.adaptability = Math.min(1, combinedWeights.adaptability! * 1.1);
    }

    return combinedWeights;
  }

  /**
   * 감정 인식 기반 통합 품질 프롬프트 생성
   */
  static buildEmotionAwareQualityPrompt(
    settings: EmotionAwareQualitySettings,
    emotion: EmotionMetrics,
    context: ChatContext,
    mode: string
  ): string {
    // 기본 품질 프롬프트 생성
    let qualityPrompt = this.buildQualityPrompt(settings, context, mode);

    // 감정 가중치 계산
    const emotionWeights = settings.emotionWeights || this.calculateEmotionAwareWeights(emotion);
    
    // 감정 인식 기반 추가 지침
    qualityPrompt += '\n\n📊 감정 인식 기반 응답 품질 조정:';
    
    // 높은 가중치 영역들에 대한 구체적 지침
    const highPriorityAreas = Object.entries(emotionWeights)
      .filter(([_, weight]) => weight >= 0.8)
      .map(([area, weight]) => ({ area, weight }))
      .sort((a, b) => b.weight - a.weight);

    if (highPriorityAreas.length > 0) {
      qualityPrompt += '\n\n최우선 품질 요소:';
      highPriorityAreas.forEach(({ area, weight }) => {
        switch (area) {
          case 'empathy':
            qualityPrompt += `\n- 공감적 이해 (${Math.round(weight * 100)}%): 작가의 감정을 깊이 이해하고 공감하는 톤 사용`;
            break;
          case 'patience':
            qualityPrompt += `\n- 인내심 있는 접근 (${Math.round(weight * 100)}%): 충분한 시간과 여유를 제공하는 조언`;
            break;
          case 'engagement':
            qualityPrompt += `\n- 높은 참여도 (${Math.round(weight * 100)}%): 작가의 관심을 끌고 동기를 부여하는 상호작용`;
            break;
          case 'clarity':
            qualityPrompt += `\n- 명확성 (${Math.round(weight * 100)}%): 혼란 없이 즉시 이해할 수 있는 명확한 설명`;
            break;
          case 'supportiveness':
            qualityPrompt += `\n- 지지적 태도 (${Math.round(weight * 100)}%): 격려와 지지를 통한 자신감 증진`;
            break;
          case 'adaptability':
            qualityPrompt += `\n- 상황 적응성 (${Math.round(weight * 100)}%): 현재 상황에 맞춘 유연한 접근법`;
            break;
        }
      });
    }

    // 감정 상태 특화 지침
    qualityPrompt += this.buildEmotionSpecificGuidelines(emotion);

    // 감정 민감도 조정
    if (settings.emotionSensitivity) {
      qualityPrompt += `\n\n감정 민감도 수준: ${settings.emotionSensitivity}`;
      switch (settings.emotionSensitivity) {
        case 'high':
          qualityPrompt += '\n- 감정 변화에 매우 민감하게 반응하여 세밀한 조정';
          break;
        case 'medium':
          qualityPrompt += '\n- 감정 상태를 적절히 고려한 균형잡힌 접근';
          break;
        case 'low':
          qualityPrompt += '\n- 감정적 요소를 참고하되 객관적 조언 우선';
          break;
      }
    }

    return qualityPrompt;
  }

  /**
   * 감정 상태별 특화 지침 생성
   */
  private static buildEmotionSpecificGuidelines(emotion: EmotionMetrics): string {
    let guidelines = '\n\n현재 감정 상태별 특화 지침:';

    // 감정 상태별 구체적 지침
    switch (emotion.sentiment) {
      case 'negative':
        guidelines += '\n- 부정적 감정: 위로와 격려 중심, 실현 가능한 작은 단계 제시';
        if (emotion.intensity > 0.7) {
          guidelines += '\n- 강한 부정 감정: 즉각적인 지지와 안정감 제공 우선';
        }
        break;
      case 'positive':
        guidelines += '\n- 긍정적 감정: 에너지를 활용한 창의적 도전 권장';
        if (emotion.intensity > 0.7) {
          guidelines += '\n- 강한 긍정 감정: 현재 흐름을 최대한 활용하는 방향 제시';
        }
        break;
      case 'mixed':
        guidelines += '\n- 복합 감정: 감정의 복잡성을 인정하고 단계적 접근';
        break;
    }

    // 글쓰기 흐름별 지침
    switch (emotion.writingFlow) {
      case 'blocked':
        guidelines += '\n- 창작 블록: 압박감 해소, 다양한 해결 방법 제시, 작은 성취감 제공';
        break;
      case 'inspired':
        guidelines += '\n- 영감 상태: 창의적 흐름 지속 지원, 아이디어 확장 도움';
        break;
      case 'hesitant':
        guidelines += '\n- 망설임: 확신을 주는 명확한 지침, 안전한 첫 단계 제시';
        break;
      case 'rushed':
        guidelines += '\n- 급박함: 즉시 적용 가능한 핵심 조언, 효율성 중시';
        break;
    }

    // 집중 상태별 지침
    switch (emotion.focusState) {
      case 'overwhelmed':
        guidelines += '\n- 압도 상태: 정보량 최소화, 단순하고 명확한 단계 제시';
        break;
      case 'distracted':
        guidelines += '\n- 산만함: 주의 집중을 위한 흥미로운 요소, 구체적 집중 방법';
        break;
      case 'focused':
        guidelines += '\n- 집중 상태: 흐름 방해 최소화, 집중력 유지 지원';
        break;
    }

    return guidelines;
  }

  /**
   * 피드백 데이터 저장
   */
  static async saveFeedback(feedback: FeedbackData): Promise<void> {
    try {
      const { supabase } = await import('./supabase');
      
      const { error } = await supabase
        .from('ai_response_feedback')
        .insert({
          message_id: feedback.messageId,
          session_id: feedback.sessionId,
          rating: feedback.rating,
          feedback_text: feedback.feedback,
          context: feedback.context,
          created_at: feedback.timestamp.toISOString()
        });

      if (error) {
        console.error('Failed to save feedback:', error);
      }
    } catch (error) {
      console.error('Error saving feedback:', error);
    }
  }

  /**
   * 피드백 기반 품질 분석
   */
  static async analyzeFeedbackTrends(sessionId: string): Promise<{
    positiveRate: number;
    commonIssues: string[];
    recommendations: string[];
  }> {
    try {
      const { supabase } = await import('./supabase');
      
      const { data, error } = await supabase
        .from('ai_response_feedback')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error || !data) {
        return {
          positiveRate: 0,
          commonIssues: [],
          recommendations: []
        };
      }

      const totalFeedback = data.length;
      const positiveFeedback = data.filter(f => f.rating === 'positive').length;
      const positiveRate = totalFeedback > 0 ? positiveFeedback / totalFeedback : 0;

      // 부정적 피드백에서 공통 이슈 추출
      const negativeFeedback = data.filter(f => f.rating === 'negative');
      const commonIssues = this.extractCommonIssues(negativeFeedback);

      // 개선 권장사항 생성
      const recommendations = this.generateRecommendations(positiveRate, commonIssues);

      return {
        positiveRate,
        commonIssues,
        recommendations
      };
    } catch (error) {
      console.error('Error analyzing feedback trends:', error);
      return {
        positiveRate: 0,
        commonIssues: [],
        recommendations: []
      };
    }
  }

  /**
   * 공통 이슈 추출
   */
  private static extractCommonIssues(negativeFeedback: any[]): string[] {
    const issues: string[] = [];
    
    // 피드백 텍스트에서 키워드 분석
    const keywords = ['너무 길다', '너무 짧다', '창의적이지 않다', '실용적이지 않다', '이해하기 어렵다'];
    
    keywords.forEach(keyword => {
      const count = negativeFeedback.filter(f => 
        f.feedback_text && f.feedback_text.includes(keyword)
      ).length;
      
      if (count > negativeFeedback.length * 0.2) { // 20% 이상에서 언급
        issues.push(keyword);
      }
    });

    return issues;
  }

  /**
   * 개선 권장사항 생성
   */
  private static generateRecommendations(positiveRate: number, commonIssues: string[]): string[] {
    const recommendations: string[] = [];

    if (positiveRate < 0.6) {
      recommendations.push('전반적인 응답 품질 개선이 필요합니다');
    }

    if (commonIssues.includes('너무 길다')) {
      recommendations.push('응답 길이를 더 간결하게 조정해보세요');
    }

    if (commonIssues.includes('너무 짧다')) {
      recommendations.push('더 상세한 설명과 예시를 포함해보세요');
    }

    if (commonIssues.includes('창의적이지 않다')) {
      recommendations.push('창의성 수준을 높여보세요');
    }

    if (commonIssues.includes('실용적이지 않다')) {
      recommendations.push('더 실행 가능한 조언을 요청해보세요');
    }

    if (recommendations.length === 0) {
      recommendations.push('현재 설정이 잘 작동하고 있습니다');
    }

    return recommendations;
  }

  /**
   * 기본 품질 설정 반환
   */
  static getDefaultSettings(): ResponseQualitySettings {
    return {
      length: 'detailed',
      creativity: 'balanced',
      genre: 'general',
      userPreferences: {
        formalityLevel: 'professional',
        includeExamples: true,
        includeExplanations: true,
        preferActionableAdvice: true
      }
    };
  }

  /**
   * 🧠 감정 인식 기반 기본 설정 반환 (Phase 4: AI Chat 감정 조정)
   */
  static getDefaultEmotionAwareSettings(): EmotionAwareQualitySettings {
    return {
      ...this.getDefaultSettings(),
      emotionWeights: {
        empathy: 0.7,
        patience: 0.7,
        engagement: 0.7,
        clarity: 0.8,
        supportiveness: 0.7,
        adaptability: 0.8
      },
      emotionSensitivity: 'medium'
    };
  }

  /**
   * 감정 기반 피드백 데이터 저장
   */
  static async saveEmotionAwareFeedback(feedback: EmotionAwareFeedbackData): Promise<void> {
    try {
      const { supabase } = await import('./supabase');
      
      const { error } = await supabase
        .from('ai_response_feedback')
        .insert({
          message_id: feedback.messageId,
          session_id: feedback.sessionId,
          rating: feedback.rating,
          feedback_text: feedback.feedback,
          context: {
            ...feedback.context,
            emotionContext: feedback.emotionContext,
            emotionMatching: feedback.emotionMatching
          },
          created_at: feedback.timestamp.toISOString()
        });

      if (error) {
        console.error('Failed to save emotion-aware feedback:', error);
      } else {
        console.log('🧠 [AI_QUALITY] 감정 기반 피드백 저장 완료:', {
          messageId: feedback.messageId,
          rating: feedback.rating,
          hasEmotionContext: !!feedback.emotionContext,
          hasEmotionMatching: !!feedback.emotionMatching
        });
      }
    } catch (error) {
      console.error('Error saving emotion-aware feedback:', error);
    }
  }

  /**
   * 감정 기반 피드백 트렌드 분석
   */
  static async analyzeEmotionAwareFeedbackTrends(sessionId: string): Promise<{
    positiveRate: number;
    commonIssues: string[];
    recommendations: string[];
    emotionMetrics: {
      toneAppropriateness: number;
      emotionalSupportEffectiveness: number;
      contextAwarenessScore: number;
      responseRelevanceScore: number;
    };
  }> {
    try {
      const { supabase } = await import('./supabase');
      
      const { data, error } = await supabase
        .from('ai_response_feedback')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error || !data) {
        return {
          positiveRate: 0,
          commonIssues: [],
          recommendations: [],
          emotionMetrics: {
            toneAppropriateness: 0,
            emotionalSupportEffectiveness: 0,
            contextAwarenessScore: 0,
            responseRelevanceScore: 0
          }
        };
      }

      const totalFeedback = data.length;
      const positiveFeedback = data.filter(f => f.rating === 'positive').length;
      const positiveRate = totalFeedback > 0 ? positiveFeedback / totalFeedback : 0;

      // 감정 매칭 메트릭 계산
      const emotionMatchingData = data
        .filter(f => f.context?.emotionMatching)
        .map(f => f.context.emotionMatching);

      const emotionMetrics = {
        toneAppropriateness: emotionMatchingData.length > 0 
          ? emotionMatchingData.reduce((sum, em) => sum + (em.appropriateTone || 0), 0) / emotionMatchingData.length 
          : 0,
        emotionalSupportEffectiveness: emotionMatchingData.length > 0
          ? emotionMatchingData.reduce((sum, em) => sum + (em.emotionalSupport || 0), 0) / emotionMatchingData.length
          : 0,
        contextAwarenessScore: emotionMatchingData.length > 0
          ? emotionMatchingData.reduce((sum, em) => sum + (em.contextAwareness || 0), 0) / emotionMatchingData.length
          : 0,
        responseRelevanceScore: emotionMatchingData.length > 0
          ? emotionMatchingData.reduce((sum, em) => sum + (em.responseRelevance || 0), 0) / emotionMatchingData.length
          : 0
      };

      // 감정 인식 기반 공통 이슈 추출
      const negativeFeedback = data.filter(f => f.rating === 'negative');
      const commonIssues = this.extractEmotionAwareCommonIssues(negativeFeedback);

      // 감정 기반 개선 권장사항 생성
      const recommendations = this.generateEmotionAwareRecommendations(positiveRate, commonIssues, emotionMetrics);

      console.log('🧠 [AI_QUALITY] 감정 기반 피드백 분석 완료:', {
        positiveRate: Math.round(positiveRate * 100),
        emotionMetrics: {
          tone: Math.round(emotionMetrics.toneAppropriateness * 100),
          support: Math.round(emotionMetrics.emotionalSupportEffectiveness * 100),
          awareness: Math.round(emotionMetrics.contextAwarenessScore * 100),
          relevance: Math.round(emotionMetrics.responseRelevanceScore * 100)
        }
      });

      return {
        positiveRate,
        commonIssues,
        recommendations,
        emotionMetrics
      };
    } catch (error) {
      console.error('Error analyzing emotion-aware feedback trends:', error);
      return {
        positiveRate: 0,
        commonIssues: [],
        recommendations: [],
        emotionMetrics: {
          toneAppropriateness: 0,
          emotionalSupportEffectiveness: 0,
          contextAwarenessScore: 0,
          responseRelevanceScore: 0
        }
      };
    }
  }

  /**
   * 감정 인식 기반 공통 이슈 추출
   */
  private static extractEmotionAwareCommonIssues(negativeFeedback: any[]): string[] {
    const issues: string[] = [];
    
    // 기존 키워드에 감정 관련 키워드 추가
    const keywords = [
      '너무 길다', '너무 짧다', '창의적이지 않다', '실용적이지 않다', '이해하기 어렵다',
      '공감하지 않는다', '무시하는 느낌', '차가운 톤', '급하게 느껴진다', '부담스럽다',
      '감정을 이해하지 못한다', '상황에 맞지 않다', '지지적이지 않다'
    ];
    
    keywords.forEach(keyword => {
      const count = negativeFeedback.filter(f => 
        f.feedback_text && f.feedback_text.includes(keyword)
      ).length;
      
      if (count > negativeFeedback.length * 0.2) { // 20% 이상에서 언급
        issues.push(keyword);
      }
    });

    // 감정 매칭 점수가 낮은 영역 식별
    const emotionMatchingData = negativeFeedback
      .filter(f => f.context?.emotionMatching)
      .map(f => f.context.emotionMatching);

    if (emotionMatchingData.length > 0) {
      const avgTone = emotionMatchingData.reduce((sum, em) => sum + (em.appropriateTone || 0), 0) / emotionMatchingData.length;
      const avgSupport = emotionMatchingData.reduce((sum, em) => sum + (em.emotionalSupport || 0), 0) / emotionMatchingData.length;
      const avgAwareness = emotionMatchingData.reduce((sum, em) => sum + (em.contextAwareness || 0), 0) / emotionMatchingData.length;

      if (avgTone < 0.5) issues.push('톤이 적절하지 않다');
      if (avgSupport < 0.5) issues.push('감정적 지지가 부족하다');
      if (avgAwareness < 0.5) issues.push('상황 맥락을 이해하지 못한다');
    }

    return issues;
  }

  /**
   * 감정 기반 개선 권장사항 생성
   */
  private static generateEmotionAwareRecommendations(
    positiveRate: number, 
    commonIssues: string[], 
    emotionMetrics: any
  ): string[] {
    const recommendations: string[] = [];

    // 기본 품질 기반 권장사항
    if (positiveRate < 0.6) {
      recommendations.push('전반적인 응답 품질과 감정 인식 정확도 개선이 필요합니다');
    }

    // 감정 특화 권장사항
    if (commonIssues.includes('공감하지 않는다') || emotionMetrics.emotionalSupportEffectiveness < 0.6) {
      recommendations.push('공감적 표현과 감정적 지지를 강화해보세요');
    }

    if (commonIssues.includes('톤이 적절하지 않다') || emotionMetrics.toneAppropriateness < 0.6) {
      recommendations.push('현재 감정 상태에 맞는 톤 조정이 필요합니다');
    }

    if (commonIssues.includes('상황에 맞지 않다') || emotionMetrics.contextAwarenessScore < 0.6) {
      recommendations.push('감정 상황에 대한 맥락 이해도를 높여보세요');
    }

    if (commonIssues.includes('부담스럽다')) {
      recommendations.push('감정 민감도를 낮추거나 참여도를 조절해보세요');
    }

    if (commonIssues.includes('급하게 느껴진다')) {
      recommendations.push('인내심 있는 접근 방식을 늘려보세요');
    }

    // 기존 권장사항들
    if (commonIssues.includes('너무 길다')) {
      recommendations.push('응답 길이를 더 간결하게 조정해보세요');
    }

    if (commonIssues.includes('너무 짧다')) {
      recommendations.push('더 상세한 설명과 예시를 포함해보세요');
    }

    if (recommendations.length === 0) {
      recommendations.push('감정 인식 기반 응답 품질이 잘 작동하고 있습니다');
    }

    return recommendations;
  }

  /**
   * 사용자별 설정 저장
   */
  static async saveUserSettings(userId: string, settings: ResponseQualitySettings): Promise<void> {
    // AI 기능이 비활성화된 경우 저장하지 않음
    if (import.meta.env.VITE_ENABLE_AI_FEATURES !== 'true') {
      console.log('🚧 AI features disabled: Skipping saveUserSettings');
      return;
    }

    try {
      const { supabase } = await import('./supabase');
      
      const { error } = await supabase
        .from('user_ai_preferences')
        .upsert({
          user_id: userId,
          response_quality_settings: settings,
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Failed to save user settings:', error);
      }
    } catch (error) {
      console.error('Error saving user settings:', error);
    }
  }

  /**
   * 사용자별 설정 로드
   */
  static async loadUserSettings(userId: string): Promise<ResponseQualitySettings> {
    try {
      // AI 기능이 비활성화된 경우 기본 설정 반환
      if (import.meta.env.VITE_ENABLE_AI_FEATURES !== 'true') {
        console.log('🚧 AI features disabled: Using default settings');
        return this.getDefaultSettings();
      }

      // Test mode check: skip Supabase API calls
      if (this.isTestMode()) {
        console.log('🧪 Test Mode: Skipping loadUserSettings, using default settings');
        return this.getDefaultSettings();
      }

      const { supabase } = await import('./supabase');
      
      const { data, error } = await supabase
        .from('user_ai_preferences')
        .select('response_quality_settings')
        .eq('user_id', userId)
        .single();

      if (error || !data) {
        return this.getDefaultSettings();
      }

      return data.response_quality_settings as ResponseQualitySettings;
    } catch (error) {
      console.error('Error loading user settings:', error);
      return this.getDefaultSettings();
    }
  }

  /**
   * Check if we're in test mode (bypassAuth enabled)
   */
  private static isTestMode(): boolean {
    if (typeof window === 'undefined') return false;
    const bypassAuth = new URLSearchParams(window.location.search).get('bypassAuth');
    return bypassAuth === 'true';
  }
}