import type { ChatContext } from './ai-chat-service';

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