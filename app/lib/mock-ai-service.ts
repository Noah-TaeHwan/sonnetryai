/**
 * Mock AI Service for development and fallback scenarios
 * Provides realistic AI-like responses without external API calls
 */

export interface MockAIOptions {
  responseDelay: number;
  confidence: number;
  enableTypingSimulation: boolean;
  personalizeResponses: boolean;
}

export interface MockGhostTextSuggestion {
  text: string;
  confidence: number;
  source: 'mock';
  metadata: {
    processingTime: number;
    contextMatches: number;
  };
}

export interface MockChatResponse {
  content: string;
  actions: MockChatAction[];
  metadata: {
    tokensUsed: number;
    inputTokens: number;
    outputTokens: number;
    processingTime: number;
    confidence: number;
    cost: number;
  };
}

export interface MockChatAction {
  type: 'insert_text' | 'replace_selection' | 'create_character' | 'add_location';
  label: string;
  description: string;
  payload: any;
}

export class MockAIService {
  private options: MockAIOptions;
  private ghostTextSuggestions: Map<string, string[]> = new Map();
  private chatResponsePatterns: Map<string, string[]> = new Map();

  constructor(options: Partial<MockAIOptions> = {}) {
    this.options = {
      responseDelay: 800,
      confidence: 0.85,
      enableTypingSimulation: true,
      personalizeResponses: true,
      ...options
    };

    this.initializeMockData();
  }

  private initializeMockData() {
    // Ghost text suggestions by context
    this.ghostTextSuggestions.set('dialogue_start', [
      '"그런데 말이야,"',
      '"잠깐만, 뭔가 이상해."',
      '"정말 그렇게 생각해?"',
      '"아니, 그게 아니라..."',
      '"솔직히 말하면,"',
      '"너도 알다시피,"'
    ]);

    this.ghostTextSuggestions.set('action_scene', [
      '그 순간 문이 열렸다.',
      '갑자기 뒤에서 소리가 났다.',
      '심장이 빠르게 뛰기 시작했다.',
      '모든 것이 순식간에 일어났다.',
      '시간이 멈춘 것 같았다.',
      '숨을 죽이고 기다렸다.'
    ]);

    this.ghostTextSuggestions.set('description', [
      '햇살이 창문을 통해 스며들었다.',
      '공기 중에는 묘한 긴장감이 흘렀다.',
      '그곳은 생각보다 조용했다.',
      '바람이 나뭇잎을 흔들었다.',
      '먼지가 햇빛에 반짝였다.',
      '고요함이 모든 것을 감쌌다.'
    ]);

    this.ghostTextSuggestions.set('internal_monologue', [
      '이게 정말 맞는 선택일까?',
      '뭔가 놓치고 있는 게 있는 것 같다.',
      '예전에도 이런 일이 있었던 것 같은데.',
      '이상하게 익숙한 느낌이었다.',
      '마음 한편으로는 불안했다.',
      '확신이 서지 않았다.'
    ]);

    this.ghostTextSuggestions.set('transition', [
      '한편, 다른 곳에서는',
      '그로부터 며칠 후,',
      '같은 시각, 다른 장소에서',
      '잠시 후,',
      '그 다음날 아침,',
      '몇 시간이 지나고'
    ]);

    // Chat response patterns by mode
    this.chatResponsePatterns.set('writing_help', [
      '선택하신 텍스트를 더 생동감 있게 만들어보겠습니다.',
      '이 부분의 문체를 개선해보는 것은 어떨까요?',
      '캐릭터의 감정을 더 구체적으로 표현해보시면 좋겠습니다.',
      '대화 부분을 더 자연스럽게 다듬어보겠습니다.',
      '묘사 부분에 감각적 요소를 추가해보세요.',
      '문장의 리듬감을 개선해보겠습니다.'
    ]);

    this.chatResponsePatterns.set('brainstorming', [
      '흥미로운 아이디어를 몇 가지 제안해드리겠습니다.',
      '다음과 같은 방향으로 스토리를 전개해보는 것은 어떨까요?',
      '캐릭터 간의 새로운 갈등을 만들어보겠습니다.',
      '예상치 못한 반전을 추가해보는 것은 어떨까요?',
      '배경 설정을 활용한 독특한 상황을 만들어보세요.',
      '독자의 호기심을 자극할 요소를 추가해보겠습니다.'
    ]);

    this.chatResponsePatterns.set('research', [
      '설정의 일관성을 확인해보겠습니다.',
      '캐릭터들의 행동 패턴을 분석해보겠습니다.',
      '시간대와 장소 설정을 검토해보겠습니다.',
      '세계관의 규칙을 점검해보겠습니다.',
      '등장인물 간의 관계를 정리해보겠습니다.',
      '플롯의 논리적 흐름을 검증해보겠습니다.'
    ]);

    this.chatResponsePatterns.set('general', [
      '어떤 도움이 필요하신가요?',
      '프로젝트 작업에 도움을 드리겠습니다.',
      '구체적인 질문을 해주시면 더 정확한 답변을 드릴 수 있습니다.',
      '창작 과정에서 궁금한 점이 있으시면 언제든 물어보세요.',
      '현재 작업 중인 내용에 대해 알려주시면 맞춤형 조언을 드릴 수 있습니다.',
      '어떤 장르의 작품을 쓰고 계신가요?'
    ]);
  }

  /**
   * Generate ghost text suggestion
   */
  async generateGhostText(context: {
    previousText: string;
    sceneType?: string;
    activeCharacters?: any[];
    currentLocation?: any;
  }): Promise<MockGhostTextSuggestion> {
    const startTime = Date.now();
    
    // Simulate processing delay
    await this.simulateDelay();

    const contextKey = this.analyzeContext(context.previousText, context.sceneType);
    const suggestions = this.ghostTextSuggestions.get(contextKey) || this.ghostTextSuggestions.get('description')!;
    
    // Select suggestion based on context
    const suggestion = this.selectBestSuggestion(suggestions, context);
    
    return {
      text: suggestion,
      confidence: this.options.confidence,
      source: 'mock',
      metadata: {
        processingTime: Date.now() - startTime,
        contextMatches: suggestions.length
      }
    };
  }

  /**
   * Generate chat response with streaming
   */
  async* generateChatResponse(
    message: string,
    context: any,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research' = 'general'
  ): AsyncGenerator<{
    content: string;
    isComplete: boolean;
    actions?: MockChatAction[];
    metadata?: any;
  }> {
    const startTime = Date.now();
    
    // Build response based on mode and context
    const response = await this.buildContextualResponse(message, context, mode);
    
    if (this.options.enableTypingSimulation) {
      // Simulate typing with streaming
      yield* this.simulateTyping(response, startTime, context);
    } else {
      // Return complete response immediately
      await this.simulateDelay();
      
      yield {
        content: response,
        isComplete: true,
        actions: this.generateActions(response, context),
        metadata: this.generateMetadata(response, startTime)
      };
    }
  }

  /**
   * Analyze context to determine appropriate suggestion type
   */
  private analyzeContext(previousText: string, sceneType?: string): string {
    if (sceneType) {
      switch (sceneType) {
        case 'dialogue':
          return 'dialogue_start';
        case 'action':
          return 'action_scene';
        case 'description':
          return 'description';
        case 'internal':
          return 'internal_monologue';
        case 'transition':
          return 'transition';
      }
    }

    // Analyze text content
    const lastSentence = previousText.split('.').pop()?.trim().toLowerCase() || '';
    
    if (lastSentence.includes('"') || lastSentence.includes('말했다') || lastSentence.includes('물었다')) {
      return 'dialogue_start';
    }
    
    if (lastSentence.includes('달렸다') || lastSentence.includes('뛰었다') || lastSentence.includes('움직였다')) {
      return 'action_scene';
    }
    
    if (lastSentence.includes('생각했다') || lastSentence.includes('느꼈다') || lastSentence.includes('마음')) {
      return 'internal_monologue';
    }
    
    if (lastSentence.includes('한편') || lastSentence.includes('그때') || lastSentence.includes('후')) {
      return 'transition';
    }
    
    return 'description';
  }

  /**
   * Select best suggestion from available options
   */
  private selectBestSuggestion(suggestions: string[], context: any): string {
    // Simple selection logic - can be enhanced with more sophisticated matching
    const randomIndex = Math.floor(Math.random() * suggestions.length);
    return suggestions[randomIndex];
  }

  /**
   * Build contextual response based on message and context
   */
  private async buildContextualResponse(
    message: string,
    context: any,
    mode: string
  ): Promise<string> {
    const patterns = this.chatResponsePatterns.get(mode) || this.chatResponsePatterns.get('general')!;
    let response = patterns[Math.floor(Math.random() * patterns.length)];

    // Add contextual information
    if (this.options.personalizeResponses) {
      response = await this.personalizeResponse(response, message, context, mode);
    }

    // Add mock mode indicator
    response += '\n\n💡 현재 목업 모드로 실행 중입니다. 실제 AI 서비스 연결 시 더 정확한 응답을 받을 수 있습니다.';

    return response;
  }

  /**
   * Personalize response based on context
   */
  private async personalizeResponse(
    baseResponse: string,
    message: string,
    context: any,
    mode: string
  ): Promise<string> {
    let personalizedResponse = baseResponse;

    switch (mode) {
      case 'writing_help':
        if (context?.selectedText) {
          personalizedResponse += `\n\n선택하신 텍스트: "${context.selectedText.slice(0, 100)}${context.selectedText.length > 100 ? '...' : ''}"\n\n`;
          personalizedResponse += '다음과 같이 개선해보는 것은 어떨까요?\n\n';
          personalizedResponse += '• 더 구체적인 감각적 묘사 추가\n';
          personalizedResponse += '• 캐릭터의 내적 갈등 강화\n';
          personalizedResponse += '• 리듬감 있는 문장 구성';
        }
        break;

      case 'brainstorming':
        personalizedResponse += '\n\n다음과 같은 아이디어들을 제안드립니다:\n\n';
        const ideas = [
          '예상치 못한 반전: 주인공이 믿고 있던 것이 사실은...',
          '캐릭터 갈등: 두 인물 간의 숨겨진 과거가 드러나면서...',
          '환경적 요소: 배경이 되는 장소 자체가 스토리에 영향을 미치는...',
          '시간적 압박: 제한된 시간 안에 해결해야 하는 문제가...',
          '도덕적 딜레마: 주인공이 어려운 선택을 해야 하는 상황...'
        ];
        
        const selectedIdeas = ideas.sort(() => 0.5 - Math.random()).slice(0, 3);
        selectedIdeas.forEach((idea, index) => {
          personalizedResponse += `${index + 1}. ${idea}\n`;
        });
        
        personalizedResponse += '\n이 중에서 어떤 방향이 흥미로우신가요?';
        break;

      case 'research':
        if (context?.activeCharacters?.length > 0) {
          personalizedResponse += '\n\n현재 캐릭터 일관성 분석:\n';
          context.activeCharacters.forEach((char: any) => {
            personalizedResponse += `• ${char.name}: ${char.role} 역할이 일관되게 유지되고 있습니다.\n`;
          });
        }
        
        if (context?.currentLocation) {
          personalizedResponse += `\n현재 장소 설정: ${context.currentLocation.name}\n`;
          personalizedResponse += '장소 설정이 스토리와 잘 어우러지고 있습니다.';
        }
        break;

      default:
        if (context?.projectId) {
          personalizedResponse += '\n\n현재 프로젝트에서 작업 중이신 내용을 바탕으로 맞춤형 조언을 제공할 수 있습니다.';
        }
    }

    return personalizedResponse;
  }

  /**
   * Simulate typing with streaming response
   */
  private async* simulateTyping(
    response: string,
    startTime: number,
    context: any
  ): AsyncGenerator<{
    content: string;
    isComplete: boolean;
    actions?: MockChatAction[];
    metadata?: any;
  }> {
    const words = response.split(' ');
    let currentContent = '';

    for (let i = 0; i < words.length; i++) {
      currentContent += (i > 0 ? ' ' : '') + words[i];
      
      yield {
        content: currentContent,
        isComplete: false
      };

      // Variable delay based on word length and punctuation
      const word = words[i];
      let delay = 30; // Base delay
      
      if (word.includes('.') || word.includes('!') || word.includes('?')) {
        delay += 200; // Pause at sentence end
      } else if (word.includes(',')) {
        delay += 100; // Pause at comma
      }
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Final response with actions and metadata
    yield {
      content: response,
      isComplete: true,
      actions: this.generateActions(response, context),
      metadata: this.generateMetadata(response, startTime)
    };
  }

  /**
   * Generate mock actions based on response content
   */
  private generateActions(response: string, context: any): MockChatAction[] {
    const actions: MockChatAction[] = [];

    // Always add insert text action
    actions.push({
      type: 'insert_text',
      label: '제안 삽입',
      description: '커서 위치에 제안 텍스트 삽입',
      payload: { text: '제안된 텍스트 내용...' }
    });

    // Add replace action if there's selected text
    if (context?.selectedText) {
      actions.push({
        type: 'replace_selection',
        label: '텍스트 교체',
        description: '선택된 텍스트를 개선된 버전으로 교체',
        payload: { improvedText: '개선된 텍스트...' }
      });
    }

    // Add character creation action for brainstorming mode
    if (response.includes('캐릭터') || response.includes('인물')) {
      actions.push({
        type: 'create_character',
        label: '캐릭터 생성',
        description: '새로운 캐릭터를 프로젝트에 추가',
        payload: {
          name: '새 캐릭터',
          role: 'supporting',
          description: '캐릭터 설명...'
        }
      });
    }

    // Add location action if location is mentioned
    if (response.includes('장소') || response.includes('배경')) {
      actions.push({
        type: 'add_location',
        label: '장소 추가',
        description: '새로운 장소를 프로젝트에 추가',
        payload: {
          name: '새 장소',
          description: '장소 설명...'
        }
      });
    }

    return actions;
  }

  /**
   * Generate metadata for response
   */
  private generateMetadata(response: string, startTime: number): any {
    const processingTime = Date.now() - startTime;
    const estimatedTokens = Math.floor(response.length / 4);

    return {
      tokensUsed: estimatedTokens,
      inputTokens: Math.floor(estimatedTokens * 0.3),
      outputTokens: Math.floor(estimatedTokens * 0.7),
      processingTime,
      confidence: this.options.confidence,
      cost: 0, // Mock service is free
      source: 'mock'
    };
  }

  /**
   * Simulate processing delay
   */
  private async simulateDelay(): Promise<void> {
    const delay = this.options.responseDelay + (Math.random() * 200 - 100); // Add some jitter
    return new Promise(resolve => setTimeout(resolve, Math.max(delay, 100)));
  }

  /**
   * Update mock options
   */
  updateOptions(options: Partial<MockAIOptions>): void {
    this.options = { ...this.options, ...options };
  }

  /**
   * Add custom ghost text suggestions
   */
  addGhostTextSuggestions(contextKey: string, suggestions: string[]): void {
    const existing = this.ghostTextSuggestions.get(contextKey) || [];
    this.ghostTextSuggestions.set(contextKey, [...existing, ...suggestions]);
  }

  /**
   * Add custom chat response patterns
   */
  addChatResponsePatterns(mode: string, patterns: string[]): void {
    const existing = this.chatResponsePatterns.get(mode) || [];
    this.chatResponsePatterns.set(mode, [...existing, ...patterns]);
  }

  /**
   * Get service health status
   */
  getHealthStatus(): {
    isHealthy: boolean;
    service: string;
    responseTime: number;
    features: string[];
  } {
    return {
      isHealthy: true,
      service: 'Mock AI Service',
      responseTime: this.options.responseDelay,
      features: [
        'Ghost Text Generation',
        'Chat Responses',
        'Contextual Suggestions',
        'Action Generation'
      ]
    };
  }
}