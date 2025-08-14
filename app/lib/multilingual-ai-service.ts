import {
  AIChatService,
  type ChatContext,
  type ChatAction,
} from "./ai-chat-service";
import type { SupportedLanguage } from "./multilingual-ghost-text-engine";

export interface MultilingualChatContext extends ChatContext {
  userLanguage: SupportedLanguage;
  culturalContext?: "korean" | "western" | "global";
}

export interface LocalizedPromptConfig {
  language: SupportedLanguage;
  culturalContext: string;
  writingStyle: string;
  responseFormat: string;
  examples: string[];
}

export class MultilingualAIService extends AIChatService {
  /**
   * Generates AI response with language-specific adaptations
   */
  static async generateMultilingualResponse(
    message: string,
    context: MultilingualChatContext,
    sessionId: string,
    mode: "general" | "writing_help" | "brainstorming" | "research" = "general"
  ) {
    // Enhance context with language-specific information
    const enhancedContext = this.enhanceContextWithLanguage(context);

    // Use parent class method with enhanced context
    return super.generateResponse(message, enhancedContext, sessionId, mode);
  }

  /**
   * Enhances context with language and cultural information
   */
  private static enhanceContextWithLanguage(
    context: MultilingualChatContext
  ): MultilingualChatContext {
    return {
      ...context,
      culturalContext: this.determineCulturalContext(context.userLanguage),
    };
  }

  /**
   * Determines cultural context based on language
   */
  private static determineCulturalContext(
    language: SupportedLanguage
  ): "korean" | "western" | "global" {
    switch (language) {
      case "ko":
        return "korean";
      case "en":
        return "western";
      default:
        return "global";
    }
  }

  /**
   * Gets language-specific configuration
   */
  private static getLanguageConfig(
    language: SupportedLanguage
  ): LocalizedPromptConfig {
    const configs: Record<SupportedLanguage, LocalizedPromptConfig> = {
      ko: {
        language: "ko",
        culturalContext: "한국의 창작 문화와 웹소설 생태계를 고려한 맥락",
        writingStyle: "한국어 특유의 높임법, 어미 변화, 의성어/의태어 활용",
        responseFormat: "정중하고 친근한 어조, 구체적인 예시 제공",
        examples: [
          "존댓말 사용 (습니다/세요 체)",
          "한국 문학의 서정적 표현 활용",
          "웹소설 독자층의 선호도 고려",
          "한국어 어순과 조사 활용의 자연스러움",
        ],
      },
      en: {
        language: "en",
        culturalContext:
          "Western literary traditions and contemporary writing practices",
        writingStyle:
          "Clear, direct communication with varied sentence structures",
        responseFormat: "Professional yet approachable tone, actionable advice",
        examples: [
          "Use active voice when possible",
          "Provide concrete examples and techniques",
          "Reference Western literary conventions",
          "Consider English-speaking audience preferences",
        ],
      },
    };

    return configs[language];
  }

  /**
   * Gets language-specific instructions for different modes
   */
  private static getLanguageSpecificInstructions(
    language: SupportedLanguage,
    mode: "general" | "writing_help" | "brainstorming" | "research"
  ): string {
    const instructions = {
      ko: {
        general: `
한국어 응답 가이드라인:
- 정중하고 친근한 존댓말 사용
- 구체적이고 실용적인 조언 제공
- 한국 창작 환경의 특성 고려
- 웹소설 독자의 취향과 트렌드 반영
`,
        writing_help: `
한국어 글쓰기 지원 가이드라인:
- 한국어 문체의 리듬감과 호흡 고려
- 높임법과 어미 변화의 적절한 사용
- 의성어, 의태어의 효과적 활용
- 한국 독자가 선호하는 서술 방식 제안
- 문장의 자연스러운 연결과 흐름 중시
`,
        brainstorming: `
한국어 아이디어 생성 가이드라인:
- 한국 문화와 정서에 맞는 소재 제안
- K-컨텐츠 트렌드와 독자 선호도 반영
- 한국적 갈등 구조와 해결 방식 고려
- 전통과 현대의 조화로운 융합 아이디어
`,
        research: `
한국어 연구 지원 가이드라인:
- 한국의 역사, 문화, 사회적 맥락 고려
- 한국어 표현의 정확성과 적절성 검토
- 한국 독자의 상식과 배경지식 수준 고려
- 문화적 민감성과 적절성 검증
`,
      },
      en: {
        general: `
English Response Guidelines:
- Use clear, professional yet friendly tone
- Provide actionable and specific advice
- Consider Western literary traditions
- Reference contemporary writing practices
`,
        writing_help: `
English Writing Support Guidelines:
- Focus on clarity, flow, and readability
- Suggest varied sentence structures
- Emphasize show-don't-tell techniques
- Consider genre conventions and reader expectations
- Provide specific examples of improvements
`,
        brainstorming: `
English Brainstorming Guidelines:
- Generate diverse and creative concepts
- Consider universal themes with unique angles
- Reference successful story structures
- Suggest contemporary and relevant ideas
- Balance originality with market appeal
`,
        research: `
English Research Guidelines:
- Verify factual accuracy and consistency
- Consider cultural sensitivity and representation
- Reference credible sources when applicable
- Check for logical consistency in world-building
- Ensure authenticity in character development
`,
      },
    };

    return instructions[language][mode];
  }

  /**
   * Gets cultural adaptations for responses
   */
  private static getCulturalAdaptations(
    language: SupportedLanguage,
    _culturalContext?: "korean" | "western" | "global"
  ): string {
    if (language === "ko") {
      return `
한국 문화적 맥락 고려사항:
- 집단주의적 가치관과 개인주의적 가치관의 균형
- 세대 간 갈등과 화합의 주제
- 한국 사회의 현실적 이슈 반영
- 전통 문화와 현대 문화의 조화
- 한국인의 정서와 감성에 어필하는 표현
- 웹소설 플랫폼의 특성과 독자 참여 문화

문체적 특징:
- 감정 표현의 섬세함과 깊이
- 상황에 맞는 적절한 높임법 사용
- 의성어, 의태어를 통한 생동감 표현
- 여운과 운율을 고려한 문장 구성
`;
    } else {
      return `
Western Cultural Context Considerations:
- Individual agency and personal growth themes
- Direct communication and explicit character development
- Contemporary social issues and universal themes
- Genre conventions and reader expectations
- Market trends and publishing industry standards

Stylistic Features:
- Clear and concise expression
- Varied sentence structures for rhythm
- Strong dialogue and character voice
- Balanced pacing and tension building
`;
    }
  }

  /**
   * Generates language-appropriate actions
   */
  private static generateMultilingualActions(
    content: string,
    context: MultilingualChatContext
  ): ChatAction[] {
    // Create basic actions manually since parent method is private
    const baseActions: ChatAction[] = [
      {
        type: "regenerate",
        label: "다시 생성",
        description: "다른 방식으로 다시 생성합니다",
        payload: { content },
      },
    ];

    // Localize action labels and descriptions
    return baseActions.map((action) => ({
      ...action,
      label: this.localizeActionLabel(action.label, context.userLanguage),
      description: this.localizeActionDescription(
        action.description,
        context.userLanguage
      ),
    }));
  }

  /**
   * Localizes action labels
   */
  private static localizeActionLabel(
    label: string,
    language: SupportedLanguage
  ): string {
    const translations = {
      ko: {
        "다시 생성": "다시 생성",
        "선택 영역 대체": "선택 영역 대체",
        "에디터에 삽입": "에디터에 삽입",
        "새 문단으로 삽입": "새 문단으로 삽입",
        "캐릭터 생성": "캐릭터 생성",
        "장소 추가": "장소 추가",
      } as Record<string, string>,
      en: {
        "다시 생성": "Regenerate",
        "선택 영역 대체": "Replace Selection",
        "에디터에 삽입": "Insert to Editor",
        "새 문단으로 삽입": "Insert as New Paragraph",
        "캐릭터 생성": "Create Character",
        "장소 추가": "Add Location",
      } as Record<string, string>,
    };

    return translations[language][label] || label;
  }

  /**
   * Localizes action descriptions
   */
  private static localizeActionDescription(
    description: string,
    language: SupportedLanguage
  ): string {
    const translations = {
      ko: {
        "다른 방식으로 다시 생성합니다": "다른 방식으로 다시 생성합니다",
        "선택된 텍스트를 AI 제안으로 대체합니다":
          "선택된 텍스트를 AI 제안으로 대체합니다",
        "현재 커서 위치에 텍스트를 삽입합니다":
          "현재 커서 위치에 텍스트를 삽입합니다",
        "새 문단을 만들어 텍스트를 삽입합니다":
          "새 문단을 만들어 텍스트를 삽입합니다",
        "언급된 캐릭터를 프로젝트에 추가합니다":
          "언급된 캐릭터를 프로젝트에 추가합니다",
        "언급된 장소를 프로젝트에 추가합니다":
          "언급된 장소를 프로젝트에 추가합니다",
      } as Record<string, string>,
      en: {
        "다른 방식으로 다시 생성합니다": "Generate a different response",
        "선택된 텍스트를 AI 제안으로 대체합니다":
          "Replace selected text with AI suggestion",
        "현재 커서 위치에 텍스트를 삽입합니다":
          "Insert text at current cursor position",
        "새 문단을 만들어 텍스트를 삽입합니다":
          "Insert text as a new paragraph",
        "언급된 캐릭터를 프로젝트에 추가합니다":
          "Add mentioned characters to project",
        "언급된 장소를 프로젝트에 추가합니다":
          "Add mentioned locations to project",
      } as Record<string, string>,
    };

    return translations[language][description] || description;
  }



  /**
   * Generates Korean mock response
   */
  private static generateKoreanMockResponse(
    message: string,
    _context: MultilingualChatContext,
    mode: "general" | "writing_help" | "brainstorming" | "research"
  ): string {
    switch (mode) {
      case "writing_help":
        return (
          `안녕하세요! 글쓰기 지원 모드입니다. "${message}"에 대해 도움을 드리겠습니다.\n\n` +
          `한국어 창작의 특성을 고려하여, 다음과 같은 방향으로 개선해보시는 것은 어떨까요?\n\n` +
          `1. **문체의 리듬감**: 한국어 특유의 어미 변화를 활용해 문장의 호흡을 조절해보세요.\n` +
          `2. **감정 표현의 섬세함**: 직접적인 표현보다는 여운을 남기는 서정적 표현을 고려해보세요.\n` +
          `3. **독자와의 공감대**: 한국 독자들이 공감할 수 있는 문화적 맥락을 자연스럽게 녹여보세요.\n\n` +
          `구체적인 텍스트를 선택해주시면 더 정확한 피드백을 드릴 수 있습니다.`
        );

      case "brainstorming":
        return (
          `창의적 아이디어 생성 모드입니다! "${message}"에 대한 한국적 감성이 담긴 아이디어를 제안해드리겠습니다.\n\n` +
          `**한국 문화에 뿌리를 둔 아이디어들:**\n\n` +
          `1. **전통과 현대의 만남**: 조선시대 궁중 문화가 현대 기업 문화와 만나는 설정\n` +
          `2. **정(情)의 힘**: 혈연이 아닌 사람들 사이의 깊은 유대감이 초자연적 힘으로 발현\n` +
          `3. **한(恨)의 승화**: 개인적 아픔이 타인을 치유하는 능력으로 변화하는 이야기\n\n` +
          `이 중에서 어떤 방향이 흥미로우신가요? 더 구체적으로 발전시켜보겠습니다.`
        );

      case "research":
        return (
          `연구 모드입니다. "${message}"에 대해 한국적 맥락을 고려한 설정 검증을 도와드리겠습니다.\n\n` +
          `**한국 문화적 맥락 검토:**\n\n` +
          `현재 설정이 한국 독자들에게 자연스럽게 받아들여질 수 있는지 확인해보겠습니다. ` +
          `특히 다음 사항들을 중점적으로 살펴보겠습니다:\n\n` +
          `- 사회적 관계와 위계질서의 적절성\n` +
          `- 언어 사용의 자연스러움 (높임법, 호칭 등)\n` +
          `- 문화적 관습과 가치관의 일관성\n` +
          `- 현실적 배경의 정확성\n\n` +
          `구체적인 설정이나 상황을 알려주시면 더 정밀한 검토를 해드리겠습니다.`
        );

      default:
        return (
          `안녕하세요! AI 어시스턴트입니다. "${message}"에 대해 한국어로 도움을 드리겠습니다.\n\n` +
          `한국 창작 환경의 특성을 고려하여 맞춤형 조언을 제공해드립니다. ` +
          `웹소설 독자들의 취향과 한국어의 언어적 특성을 반영한 구체적인 가이드를 받으실 수 있습니다.\n\n` +
          `**이용 가능한 전문 모드:**\n` +
          `📝 **글쓰기 지원**: 문체 개선, 표현력 향상\n` +
          `💡 **아이디어 생성**: 한국적 소재와 트렌드 반영\n` +
          `🔍 **설정 검증**: 문화적 적절성과 일관성 확인\n\n` +
          `어떤 도움이 필요하신지 구체적으로 말씀해주세요!`
        );
    }
  }

  /**
   * Generates English mock response
   */
  private static generateEnglishMockResponse(
    message: string,
    _context: MultilingualChatContext,
    mode: "general" | "writing_help" | "brainstorming" | "research"
  ): string {
    switch (mode) {
      case "writing_help":
        return (
          `Hello! I'm here to help with your writing. Regarding "${message}", let me provide some targeted assistance.\n\n` +
          `Based on Western literary conventions, here are some suggestions for improvement:\n\n` +
          `1. **Clarity and Flow**: Consider varying your sentence structure to create better rhythm and readability.\n` +
          `2. **Show Don't Tell**: Look for opportunities to demonstrate character emotions through actions rather than exposition.\n` +
          `3. **Voice and Tone**: Ensure your narrative voice remains consistent and engaging throughout.\n\n` +
          `If you select specific text, I can provide more detailed feedback and concrete suggestions for enhancement.`
        );

      case "brainstorming":
        return (
          `Creative brainstorming mode activated! Let me help you explore ideas around "${message}".\n\n` +
          `**Fresh Concept Directions:**\n\n` +
          `1. **Subverted Expectations**: What if the traditional hero's journey was told from the villain's perspective?\n` +
          `2. **Contemporary Relevance**: How might current social issues create compelling character conflicts?\n` +
          `3. **Genre Blending**: Consider mixing unexpected genres to create something unique and engaging.\n\n` +
          `Which direction interests you most? I can help develop any of these concepts further with specific plot points, character arcs, and thematic elements.`
        );

      case "research":
        return (
          `Research mode engaged. I'll help verify the accuracy and consistency of "${message}" within your story world.\n\n` +
          `**Consistency Check Areas:**\n\n` +
          `Let me examine your setting for logical coherence and authenticity. I'll focus on:\n\n` +
          `- Character behavior alignment with established personalities\n` +
          `- World-building rules and their consistent application\n` +
          `- Historical or technical accuracy where applicable\n` +
          `- Cultural representation and sensitivity\n\n` +
          `Please share specific details about your setting or characters, and I'll provide thorough analysis and suggestions for improvement.`
        );

      default:
        return (
          `Hello! I'm your AI writing assistant, ready to help with "${message}" in English.\n\n` +
          `I can provide comprehensive support tailored to Western literary traditions and contemporary writing practices. ` +
          `Whether you're working on character development, plot structure, or prose refinement, I'm here to assist.\n\n` +
          `**Available Specialized Modes:**\n` +
          `✍️ **Writing Help**: Style improvement, clarity, and flow\n` +
          `💭 **Brainstorming**: Creative concepts and plot development\n` +
          `🔍 **Research**: Fact-checking and consistency verification\n\n` +
          `What specific aspect of your writing would you like to work on today?`
        );
    }
  }
}
