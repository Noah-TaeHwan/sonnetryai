import { GhostTextEngine, type WritingContext, type GhostTextSuggestion } from './ghost-text-engine';
import { ghostTextCache } from './ghost-text-cache';
// Define SupportedLanguage type locally to avoid import issues
export type SupportedLanguage = 'ko' | 'en';

export interface MultilingualWritingContext extends WritingContext {
  userLanguage: SupportedLanguage;
  culturalContext?: 'korean' | 'western' | 'global';
}

export interface LanguageSpecificPrompt {
  language: SupportedLanguage;
  systemPrompt: string;
  styleInstructions: string;
  examples: string[];
}

export class MultilingualGhostTextEngine extends GhostTextEngine {
  
  /**
   * Generates language-appropriate Ghost Text suggestions
   */
  static async generateSuggestion(context: MultilingualWritingContext): Promise<GhostTextSuggestion> {
    // Check cache first
    const cached = await ghostTextCache.get(context);
    if (cached) {
      return cached;
    }

    try {
      // Generate suggestion with language context
      const suggestion = await this.generateLanguageAwareSuggestion(context);
      
      // Cache the result
      await ghostTextCache.set(context, suggestion);
      
      return suggestion;
    } catch (error) {
      console.error('Failed to generate multilingual Ghost Text:', error);
      return this.generateFallbackSuggestion(context);
    }
  }

  /**
   * Generates language-aware suggestion
   */
  private static async generateLanguageAwareSuggestion(
    context: MultilingualWritingContext
  ): Promise<GhostTextSuggestion> {
    const prompt = this.buildLanguageSpecificPrompt(context);
    
    // Use mock response for development
    if (this.shouldUseMockResponse()) {
      return this.generateMockSuggestion(context);
    }

    // Call Claude API with language-specific prompt
    const response = await this.callClaudeAPI(prompt);
    
    return {
      text: response.text,
      confidence: response.confidence || 0.8,
      type: this.determineSuggestionType(response.text, context),
      reasoning: `Generated for ${context.userLanguage} with ${context.culturalContext || 'global'} context`
    };
  }

  /**
   * Builds language-specific prompt for Ghost Text generation
   */
  private static buildLanguageSpecificPrompt(context: MultilingualWritingContext): string {
    const languageConfig = this.getLanguageConfig(context.userLanguage);
    
    const basePrompt = `
${languageConfig.systemPrompt}

${languageConfig.styleInstructions}

현재 맥락:
- 이전 텍스트: "${context.previousText.slice(-200)}"
- 현재 문단: "${context.currentParagraph}"
- 씬 유형: ${context.sceneType}
${context.activeCharacters.length > 0 ? `- 활성 캐릭터: ${context.activeCharacters.map(c => c.name).join(', ')}` : ''}
${context.currentLocation ? `- 현재 장소: ${context.currentLocation.name}` : ''}
${context.genre ? `- 장르: ${context.genre}` : ''}

${this.getLanguageSpecificInstructions(context.userLanguage, context.sceneType)}

다음에 올 텍스트를 1-15단어로 자연스럽게 제안해주세요:
`;

    return basePrompt;
  }

  /**
   * Gets language-specific configuration
   */
  private static getLanguageConfig(language: SupportedLanguage): LanguageSpecificPrompt {
    const configs: Record<SupportedLanguage, LanguageSpecificPrompt> = {
      ko: {
        language: 'ko',
        systemPrompt: `
당신은 한국어 창작 전문 AI입니다. 작가의 글쓰기 스타일을 학습하여 자연스러운 다음 텍스트를 제안합니다.

한국어 특성:
- 높임법과 어미 변화의 적절한 사용
- 의성어, 의태어를 통한 생동감 표현
- 문장의 리듬감과 호흡 고려
- 한국 독자의 정서와 감성에 맞는 표현
`,
        styleInstructions: `
문체 가이드라인:
- 자연스러운 한국어 어순 유지
- 상황에 맞는 적절한 높임법 사용
- 감정 표현의 섬세함과 여운
- 의성어/의태어 활용으로 생동감 부여
- 문장 간 자연스러운 연결
`,
        examples: [
          '그는 천천히 고개를 들었다.',
          '"정말 그럴까요?" 그녀가 속삭였다.',
          '바람이 살랑살랑 불어왔다.',
          '마음 한구석이 아려왔다.'
        ]
      },
      en: {
        language: 'en',
        systemPrompt: `
You are an AI writing assistant specialized in English creative writing. You learn the writer's style and suggest natural continuations.

English characteristics:
- Clear and varied sentence structures
- Active voice when appropriate
- Strong character voice and dialogue
- Balanced pacing and rhythm
`,
        styleInstructions: `
Style Guidelines:
- Use varied sentence lengths for rhythm
- Maintain consistent point of view
- Show emotions through actions and dialogue
- Create vivid imagery with concrete details
- Ensure smooth transitions between ideas
`,
        examples: [
          'She turned slowly, her heart racing.',
          '"Are you sure about this?" he whispered.',
          'The wind rustled through the leaves.',
          'A chill ran down her spine.'
        ]
      }
    };

    return configs[language];
  }

  /**
   * Gets language-specific instructions based on scene type
   */
  private static getLanguageSpecificInstructions(
    language: SupportedLanguage,
    sceneType: 'dialogue' | 'action' | 'description' | 'internal' | 'transition'
  ): string {
    const instructions = {
      ko: {
        dialogue: `
대화 씬 가이드라인:
- 캐릭터별 말투와 성격 반영
- 자연스러운 한국어 대화체 사용
- 높임법과 반말의 적절한 구분
- 감정이 드러나는 어조와 억양
`,
        action: `
액션 씬 가이드라인:
- 짧고 강렬한 문장으로 긴장감 조성
- 의성어, 의태어로 생동감 표현
- 시간의 흐름과 동작의 연속성
- 독자의 몰입도를 높이는 표현
`,
        description: `
묘사 씬 가이드라인:
- 오감을 활용한 섬세한 묘사
- 한국어 특유의 서정적 표현
- 분위기와 정서를 전달하는 어휘
- 여운을 남기는 시적 표현
`,
        internal: `
내적 독백 가이드라인:
- 캐릭터의 심리 상태 반영
- 자연스러운 생각의 흐름
- 감정의 미묘한 변화 표현
- 독자와의 공감대 형성
`,
        transition: `
전환 씬 가이드라인:
- 자연스러운 장면 전환
- 시간과 공간의 변화 표현
- 이전 씬과의 연결고리 유지
- 다음 씬에 대한 기대감 조성
`
      },
      en: {
        dialogue: `
Dialogue Scene Guidelines:
- Reflect character personality and voice
- Use natural, conversational English
- Show emotion through word choice and rhythm
- Maintain distinct speaking patterns per character
`,
        action: `
Action Scene Guidelines:
- Use short, punchy sentences for tension
- Focus on concrete, specific actions
- Maintain clear sequence and pacing
- Create visceral, immediate impact
`,
        description: `
Description Scene Guidelines:
- Use vivid, sensory details
- Balance showing with telling
- Create atmosphere and mood
- Engage multiple senses
`,
        internal: `
Internal Scene Guidelines:
- Reflect character's mental state
- Use stream-of-consciousness when appropriate
- Show emotional complexity
- Connect thoughts to external events
`,
        transition: `
Transition Scene Guidelines:
- Smooth scene changes
- Clear time and place shifts
- Maintain narrative flow
- Build anticipation for next scene
`
      }
    };

    return instructions[language][sceneType];
  }

  /**
   * Generates mock suggestion with language-appropriate content
   */
  private static generateMockSuggestion(context: MultilingualWritingContext): GhostTextSuggestion {
    const suggestions = this.getMockSuggestions(context.userLanguage, context.sceneType);
    const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    
    return {
      text: randomSuggestion,
      confidence: 0.85,
      type: this.determineSuggestionType(randomSuggestion, context),
      reasoning: `Mock suggestion for ${context.userLanguage} ${context.sceneType} scene`
    };
  }

  /**
   * Gets mock suggestions based on language and scene type
   */
  private static getMockSuggestions(
    language: SupportedLanguage,
    sceneType: 'dialogue' | 'action' | 'description' | 'internal' | 'transition'
  ): string[] {
    const suggestions = {
      ko: {
        dialogue: [
          '"정말 그럴까요?"',
          '그가 조심스럽게 말했다.',
          '"아니에요, 그게 아니라..."',
          '그녀의 목소리가 떨렸다.',
          '"잠깐만요."'
        ],
        action: [
          '그는 재빨리 몸을 돌렸다.',
          '문이 쾅 하고 닫혔다.',
          '발걸음 소리가 멀어져갔다.',
          '그녀가 뛰기 시작했다.',
          '순간 모든 것이 멈춘 듯했다.'
        ],
        description: [
          '바람이 살랑살랑 불어왔다.',
          '석양이 창문을 물들였다.',
          '고요한 정적이 흘렀다.',
          '달빛이 은은하게 비쳤다.',
          '공기 중에 향기가 맴돌았다.'
        ],
        internal: [
          '마음 한구석이 아려왔다.',
          '그런 생각이 들었다.',
          '왠지 모를 불안감이 엄습했다.',
          '기억이 되살아났다.',
          '복잡한 감정이 교차했다.'
        ],
        transition: [
          '그로부터 며칠 후,',
          '한편 그 시각,',
          '다음 날 아침,',
          '잠시 후,',
          '그때였다.'
        ]
      },
      en: {
        dialogue: [
          '"Are you sure about this?"',
          'he said quietly.',
          '"Wait, that\'s not what I meant."',
          'Her voice trembled.',
          '"Just give me a moment."'
        ],
        action: [
          'He spun around quickly.',
          'The door slammed shut.',
          'Footsteps echoed down the hall.',
          'She broke into a run.',
          'Everything seemed to freeze.'
        ],
        description: [
          'A gentle breeze stirred the air.',
          'Sunlight filtered through the window.',
          'Silence settled over the room.',
          'Moonlight cast long shadows.',
          'The scent of flowers lingered.'
        ],
        internal: [
          'A pang of regret hit her.',
          'The thought occurred to him.',
          'Anxiety crept into her mind.',
          'The memory came flooding back.',
          'Mixed emotions swirled within.'
        ],
        transition: [
          'A few days later,',
          'Meanwhile,',
          'The next morning,',
          'Moments later,',
          'That\'s when it happened.'
        ]
      }
    };

    return suggestions[language][sceneType];
  }

  /**
   * Generates fallback suggestion when main generation fails
   */
  private static generateFallbackSuggestion(context: MultilingualWritingContext): GhostTextSuggestion {
    const fallbackText = context.userLanguage === 'ko' 
      ? '계속 써보세요...' 
      : 'Continue writing...';
    
    return {
      text: fallbackText,
      confidence: 0.3,
      type: 'continuation',
      reasoning: `Fallback suggestion for ${context.userLanguage}`
    };
  }

  /**
   * Determines suggestion type based on content and context
   */
  private static determineSuggestionType(
    text: string, 
    context: MultilingualWritingContext
  ): 'completion' | 'continuation' | 'enhancement' {
    if (context.userLanguage === 'ko') {
      if (text.includes('"') || text.includes('말했다') || text.includes('물었다')) {
        return 'enhancement';
      } else if (text.length > 10) {
        return 'continuation';
      } else {
        return 'completion';
      }
    } else {
      if (text.includes('"') || text.includes(' said') || text.includes(' asked')) {
        return 'enhancement';
      } else if (text.split(' ').length > 3) {
        return 'continuation';
      } else {
        return 'completion';
      }
    }
  }



  /**
   * Checks if should use mock response (for development)
   */
  private static shouldUseMockResponse(): boolean {
    const apiKey = typeof window !== 'undefined' 
      ? import.meta.env.VITE_ANTHROPIC_API_KEY 
      : process.env.ANTHROPIC_API_KEY;
    
    return !apiKey || apiKey === 'your_anthropic_api_key';
  }

  /**
   * Calls Claude API with language-specific handling
   */
  private static async callClaudeAPI(_prompt: string): Promise<{
    text: string;
    confidence?: number;
    processingTime?: number;
    tokensUsed?: number;
  }> {
    // This would be implemented with actual Claude API call
    // For now, return mock response
    return {
      text: 'Mock response',
      confidence: 0.8,
      processingTime: 200,
      tokensUsed: 15
    };
  }
}