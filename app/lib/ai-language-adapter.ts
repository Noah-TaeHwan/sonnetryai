/**
 * AI Language Adapter
 * Ensures AI responses match user interface language and cultural context
 */

import { getAILanguageConfig, type SupportedLocale } from './cultural-localization';

export interface AIPromptConfig {
  locale: SupportedLocale;
  systemPrompt: string;
  userPrompt: string;
  context?: {
    projectLanguage?: SupportedLocale;
    genre?: string;
    writingStyle?: string;
  };
}

export class AILanguageAdapter {
  private locale: SupportedLocale;
  private config: ReturnType<typeof getAILanguageConfig>;

  constructor(locale: SupportedLocale) {
    this.locale = locale;
    this.config = getAILanguageConfig(locale);
  }

  adaptPromptForLanguage(prompt: string, context?: AIPromptConfig['context']): string {
    const basePrompt = this.buildBaseSystemPrompt(context);
    const languageInstructions = this.getLanguageInstructions();
    const culturalContext = this.getCulturalContext(context);

    return `${basePrompt}

${languageInstructions}

${culturalContext}

User Request: ${prompt}`;
  }

  private buildBaseSystemPrompt(context?: AIPromptConfig['context']): string {
    const basePrompts = {
      en: `You are an AI writing assistant specialized in helping authors with creative writing. You understand storytelling techniques, character development, and narrative structure.`,
      ko: `당신은 창작 글쓰기를 돕는 전문 AI 어시스턴트입니다. 스토리텔링 기법, 캐릭터 개발, 서사 구조를 잘 이해하고 있습니다.`
    };

    let systemPrompt = basePrompts[this.locale];

    if (context?.genre) {
      const genreContext = {
        en: `The current project is in the ${context.genre} genre.`,
        ko: `현재 프로젝트는 ${context.genre} 장르입니다.`
      };
      systemPrompt += ` ${genreContext[this.locale]}`;
    }

    if (context?.writingStyle) {
      const styleContext = {
        en: `The author's writing style is characterized by: ${context.writingStyle}.`,
        ko: `작가의 문체 특징: ${context.writingStyle}.`
      };
      systemPrompt += ` ${styleContext[this.locale]}`;
    }

    return systemPrompt;
  }

  private getLanguageInstructions(): string {
    const instructions = {
      en: `IMPORTANT: Respond in English only. Use clear, professional language appropriate for creative writing assistance. Avoid overly technical jargon unless specifically discussing writing craft.`,
      ko: `중요: 반드시 한국어로만 응답하세요. 창작 글쓰기 지원에 적합한 명확하고 정중한 한국어를 사용하세요. 글쓰기 기법을 논의할 때가 아니라면 지나치게 전문적인 용어는 피하세요.`
    };

    return instructions[this.locale];
  }

  private getCulturalContext(context?: AIPromptConfig['context']): string {
    const culturalContexts = {
      en: `Consider Western storytelling conventions, narrative structures, and reader expectations. When suggesting character names or cultural references, default to internationally recognizable options unless specifically asked otherwise.`,
      ko: `한국의 스토리텔링 관습, 웹소설 문화, 독자 기대를 고려하세요. 캐릭터 이름이나 문화적 참조를 제안할 때는 한국 독자에게 친숙한 것을 우선하되, 특별히 요청받지 않는 한 보편적으로 이해할 수 있는 것을 선택하세요.`
    };

    return culturalContexts[this.locale];
  }

  adaptGhostTextPrompt(previousText: string, context?: {
    sceneType?: 'dialogue' | 'action' | 'description' | 'internal';
    characters?: string[];
    location?: string;
  }): string {
    const basePrompts = {
      en: `Continue the following text naturally, maintaining the author's style and voice. Provide 1-3 words or a short phrase that flows seamlessly from the existing text.`,
      ko: `다음 텍스트를 작가의 문체와 목소리를 유지하며 자연스럽게 이어가세요. 기존 텍스트에서 매끄럽게 이어지는 1-3단어 또는 짧은 구문을 제공하세요.`
    };

    let prompt = basePrompts[this.locale];

    if (context?.sceneType) {
      const sceneContext = {
        en: {
          dialogue: 'This is a dialogue scene.',
          action: 'This is an action scene.',
          description: 'This is a descriptive scene.',
          internal: 'This is an internal monologue scene.'
        },
        ko: {
          dialogue: '이것은 대화 장면입니다.',
          action: '이것은 액션 장면입니다.',
          description: '이것은 묘사 장면입니다.',
          internal: '이것은 내적 독백 장면입니다.'
        }
      };
      prompt += ` ${sceneContext[this.locale][context.sceneType]}`;
    }

    if (context?.characters && context.characters.length > 0) {
      const characterContext = {
        en: `Active characters: ${context.characters.join(', ')}.`,
        ko: `등장 인물: ${context.characters.join(', ')}.`
      };
      prompt += ` ${characterContext[this.locale]}`;
    }

    const textContext = {
      en: `\n\nText to continue: "${previousText}"`,
      ko: `\n\n이어갈 텍스트: "${previousText}"`
    };
    prompt += textContext[this.locale];

    const responseFormat = {
      en: `\n\nRespond with only the continuation text, no explanations or quotes.`,
      ko: `\n\n설명이나 인용 부호 없이 이어갈 텍스트만 응답하세요.`
    };
    prompt += responseFormat[this.locale];

    return prompt;
  }

  adaptChatPrompt(userMessage: string, context?: {
    projectTitle?: string;
    currentChapter?: string;
    selectedText?: string;
    chatMode?: 'writing' | 'brainstorming' | 'research';
  }): string {
    const modePrompts = {
      en: {
        writing: 'You are helping with writing improvement and text editing.',
        brainstorming: 'You are helping with creative brainstorming and idea generation.',
        research: 'You are helping with research and fact-checking for the story.'
      },
      ko: {
        writing: '글쓰기 개선과 텍스트 편집을 도와주고 있습니다.',
        brainstorming: '창의적 브레인스토밍과 아이디어 생성을 도와주고 있습니다.',
        research: '스토리를 위한 리서치와 사실 확인을 도와주고 있습니다.'
      }
    };

    let prompt = this.buildBaseSystemPrompt();

    if (context?.chatMode) {
      prompt += ` ${modePrompts[this.locale][context.chatMode]}`;
    }

    if (context?.projectTitle) {
      const projectContext = {
        en: `Current project: "${context.projectTitle}".`,
        ko: `현재 프로젝트: "${context.projectTitle}".`
      };
      prompt += ` ${projectContext[this.locale]}`;
    }

    if (context?.currentChapter) {
      const chapterContext = {
        en: `Currently working on: ${context.currentChapter}.`,
        ko: `현재 작업 중인 챕터: ${context.currentChapter}.`
      };
      prompt += ` ${chapterContext[this.locale]}`;
    }

    if (context?.selectedText) {
      const selectionContext = {
        en: `Selected text for reference: "${context.selectedText}"`,
        ko: `참고용 선택된 텍스트: "${context.selectedText}"`
      };
      prompt += ` ${selectionContext[this.locale]}`;
    }

    prompt += `\n\n${this.getLanguageInstructions()}`;
    prompt += `\n\n${this.getCulturalContext()}`;

    const userContext = {
      en: `\n\nUser question: ${userMessage}`,
      ko: `\n\n사용자 질문: ${userMessage}`
    };
    prompt += userContext[this.locale];

    return prompt;
  }

  adaptAnalysisPrompt(documentText: string, analysisType: 'structure' | 'characters' | 'style' | 'worldbuilding'): string {
    const analysisPrompts = {
      en: {
        structure: 'Analyze the document structure, identifying chapters, scenes, and narrative flow.',
        characters: 'Extract and analyze characters, their roles, relationships, and development.',
        style: 'Analyze the writing style, tone, voice, and literary techniques used.',
        worldbuilding: 'Identify and analyze the story world, settings, locations, and world-building elements.'
      },
      ko: {
        structure: '문서 구조를 분석하여 챕터, 씬, 서사 흐름을 파악하세요.',
        characters: '등장인물을 추출하고 그들의 역할, 관계, 발전을 분석하세요.',
        style: '문체, 어조, 목소리, 사용된 문학적 기법을 분석하세요.',
        worldbuilding: '스토리 세계, 설정, 장소, 세계관 구축 요소를 파악하고 분석하세요.'
      }
    };

    let prompt = this.buildBaseSystemPrompt();
    prompt += ` ${analysisPrompts[this.locale][analysisType]}`;
    prompt += `\n\n${this.getLanguageInstructions()}`;

    const documentContext = {
      en: `\n\nDocument to analyze:\n${documentText}`,
      ko: `\n\n분석할 문서:\n${documentText}`
    };
    prompt += documentContext[this.locale];

    const responseFormat = {
      en: `\n\nProvide a structured analysis in JSON format with clear, descriptive results.`,
      ko: `\n\n명확하고 서술적인 결과를 포함한 구조화된 JSON 형식으로 분석을 제공하세요.`
    };
    prompt += responseFormat[this.locale];

    return prompt;
  }

  validateResponseLanguage(response: string): boolean {
    if (this.locale === 'ko') {
      // Check if response contains Korean characters
      const koreanRegex = /[\u3131-\u3163\uac00-\ud7a3]/;
      return koreanRegex.test(response);
    } else {
      // For English, check if it's primarily Latin characters
      const latinRegex = /^[\x00-\x7F\s]*$/;
      return latinRegex.test(response) || response.length === 0;
    }
  }

  formatErrorMessage(error: string): string {
    const errorMessages = {
      en: `I apologize, but I encountered an error while processing your request: ${error}. Please try again or rephrase your question.`,
      ko: `죄송합니다. 요청을 처리하는 중에 오류가 발생했습니다: ${error}. 다시 시도하거나 질문을 다시 표현해 주세요.`
    };

    return errorMessages[this.locale];
  }

  formatLoadingMessage(action: string): string {
    const loadingMessages = {
      en: `${action}...`,
      ko: `${action} 중...`
    };

    return loadingMessages[this.locale];
  }

  getTypingIndicatorText(): string {
    const indicators = {
      en: 'AI is thinking...',
      ko: 'AI가 생각하고 있습니다...'
    };

    return indicators[this.locale];
  }
}

// Utility function to create adapter based on current locale
export function createAILanguageAdapter(locale: SupportedLocale): AILanguageAdapter {
  return new AILanguageAdapter(locale);
}

// Hook for React components
export function useAILanguageAdapter(locale: SupportedLocale): AILanguageAdapter {
  return new AILanguageAdapter(locale);
}