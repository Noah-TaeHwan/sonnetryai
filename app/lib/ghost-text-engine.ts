// Ghost Text Engine - Real-time AI writing suggestions
import { ClaudeAnalysisService } from './claude-api';
import { ghostTextCache, type CacheMetrics } from './ghost-text-cache';
import { GhostTextDebouncer } from './request-debouncer';
import { usageMonitor } from './usage-monitor';
import { getUserStyleProfiler, type UserStyleProfiler } from './user-style-profiler';

export interface WritingContext {
  // Text context
  previousText: string;        // Previous 500 characters
  currentParagraph: string;    // Current paragraph
  nextText?: string;          // Next 200 characters (if editing)
  
  // Story context
  activeCharacters: Character[];
  currentLocation?: Location;
  sceneType: 'dialogue' | 'action' | 'description' | 'internal' | 'transition';
  genre?: string;             // Project genre for context-aware suggestions
  
  // User style (will be implemented in task 4.4)
  userStyle?: WritingStyleProfile;
  
  // Session information
  sessionContext: {
    recentAcceptedSuggestions: string[];
    rejectedPatterns: string[];
    typingSpeed: number;
    currentMood: 'creative' | 'focused' | 'struggling';
  };
}

export interface Character {
  id: string;
  name: string;
  aliases?: string[];
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  description: string;
  traits: string[];
  dialogueStyle: string;
  relationships: Record<string, string>;
}

export interface Location {
  id: string;
  name: string;
  description: string;
  locationType: string;
}

export interface WritingStyleProfile {
  averageSentenceLength: number;
  vocabularyLevel: 'simple' | 'moderate' | 'complex';
  tonePreference: 'formal' | 'casual' | 'poetic';
  genreStyle: {
    dialogue: DialogueStyle;
    description: DescriptionStyle;
    action: ActionStyle;
  };
  favoriteExpressions: string[];
  avoidedPhrases: string[];
  characterVoiceConsistency: number; // 0-1
}

export interface DialogueStyle {
  averageLength: number;
  formalityLevel: number;
  emotionalIntensity: number;
}

export interface DescriptionStyle {
  detailLevel: number;
  sensoryFocus: string[];
  metaphorUsage: number;
}

export interface ActionStyle {
  pacing: 'fast' | 'moderate' | 'slow';
  verbTense: 'present' | 'past';
  sentenceStructure: 'simple' | 'complex';
}

export interface GhostTextSuggestion {
  text: string;
  confidence: number;
  type: 'completion' | 'continuation' | 'enhancement';
  reasoning: string;
  alternatives?: string[];
}

export interface GhostTextMetrics {
  responseTime: number;
  cacheHit: boolean;
  tokensUsed: number;
  cost: number;
  confidence: number;
}

export class GhostTextEngine {
  private static readonly API_BASE_URL = 'https://api.anthropic.com/v1';
  private static readonly MODEL = 'claude-3-5-sonnet-20241022';
  private static readonly MAX_TOKENS = 150; // Keep suggestions concise
  private static readonly RESPONSE_TIMEOUT = 300; // 300ms target

  private requestQueue = new Map<string, Promise<GhostTextSuggestion>>();
  private abortControllers = new Map<string, AbortController>();
  private debouncer: GhostTextDebouncer;
  private userId?: string;
  private styleProfiler?: UserStyleProfiler;
  private userSettings: {
    sensitivity: string;
    length: string;
  } = {
    sensitivity: 'balanced',
    length: 'medium'
  };

  constructor(userId?: string) {
    this.debouncer = new GhostTextDebouncer();
    this.debouncer.setExecutor(this.generateSuggestionInternal.bind(this));
    
    if (userId) {
      this.setUser(userId);
    }
  }

  /**
   * Set user for personalized suggestions
   */
  setUser(userId: string): void {
    this.userId = userId;
    this.styleProfiler = getUserStyleProfiler(userId);
  }

  /**
   * Update user settings for AI suggestions
   */
  updateSettings(settings: { sensitivity?: string; length?: string }): void {
    if (settings.sensitivity) {
      this.userSettings.sensitivity = settings.sensitivity;
    }
    if (settings.length) {
      this.userSettings.length = settings.length;
    }
  }

  /**
   * Generate AI-powered text suggestion based on context with caching
   */
  async generateSuggestion(context: WritingContext): Promise<GhostTextSuggestion> {
    const startTime = Date.now();
    
    // Early exit if AI features are disabled or API key is missing
    const aiEnabled = import.meta.env.VITE_ENABLE_AI_FEATURES === 'true';
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    
    if (!aiEnabled || !apiKey) {
      // Return empty suggestion without error to avoid disrupting user experience
      return {
        text: '',
        confidence: 0,
        reasoning: 'AI features disabled or API key missing',
        contextUsed: {
          previousText: context.previousText?.slice(-50) || '',
          genre: context.genre || 'unknown',
          sceneType: context.sceneType || 'unknown'
        }
      };
    }
    
    const cacheKey = this.generateCacheKey(context);

    try {
      // 1. Check cache first
      const cachedSuggestion = await ghostTextCache.get(context);
      if (cachedSuggestion) {
        const responseTime = Date.now() - startTime;
        this.recordMetrics({
          responseTime,
          cacheHit: true,
          tokensUsed: 0, // No API call made
          cost: 0,
          confidence: cachedSuggestion.confidence
        });
        return cachedSuggestion;
      }

      // 2. Check for duplicate requests
      if (this.requestQueue.has(cacheKey)) {
        return await this.requestQueue.get(cacheKey)!;
      }

      // 3. Create abort controller for timeout
      const abortController = new AbortController();
      this.abortControllers.set(cacheKey, abortController);

      // Set timeout
      const timeoutId = setTimeout(() => {
        abortController.abort();
      }, GhostTextEngine.RESPONSE_TIMEOUT);

      // 4. Create request promise with caching
      const requestPromise = this.generateSuggestionWithCache(context, abortController.signal);
      this.requestQueue.set(cacheKey, requestPromise);

      try {
        const result = await requestPromise;
        clearTimeout(timeoutId);
        
        // Record metrics
        const responseTime = Date.now() - startTime;
        this.recordMetrics({
          responseTime,
          cacheHit: false,
          tokensUsed: this.estimateTokens(result.text),
          cost: this.estimateCost(result.text),
          confidence: result.confidence
        });

        return result;
      } finally {
        // Cleanup
        this.requestQueue.delete(cacheKey);
        this.abortControllers.delete(cacheKey);
        clearTimeout(timeoutId);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Timeout occurred - return fallback suggestion
        return this.getFallbackSuggestion(context);
      }
      
      console.error('Ghost text generation error:', error);
      return this.getFallbackSuggestion(context);
    }
  }

  /**
   * Generate suggestion with caching support
   */
  private async generateSuggestionWithCache(
    context: WritingContext, 
    signal: AbortSignal
  ): Promise<GhostTextSuggestion> {
    // Generate suggestion using AI
    const suggestion = await this.generateSuggestionInternal(context, signal);
    
    // Cache the result for future use
    await ghostTextCache.set(context, suggestion);
    
    return suggestion;
  }

  /**
   * Internal method to generate suggestion using Claude API with usage monitoring
   */
  private async generateSuggestionInternal(
    context: WritingContext, 
    signal: AbortSignal
  ): Promise<GhostTextSuggestion> {
    const startTime = Date.now();
    
    // Check usage limits before making API call
    const usageCheck = usageMonitor.canMakeRequest();
    if (!usageCheck.allowed) {
      throw new Error(`Request blocked: ${usageCheck.reason}`);
    }

    const prompt = this.buildPrompt(context);
    
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('Anthropic API key not configured');
    }

    let success = false;
    let tokensUsed = 0;
    let cost = 0;

    try {
      const response = await fetch(`${GhostTextEngine.API_BASE_URL}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: GhostTextEngine.MODEL,
          max_tokens: GhostTextEngine.MAX_TOKENS,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7, // Balanced creativity
        }),
        signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Claude API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const suggestionText = data.content[0].text.trim();

      // Calculate usage metrics
      tokensUsed = this.estimateTokens(prompt) + this.estimateTokens(suggestionText);
      cost = this.estimateCost(suggestionText);
      success = true;

      const suggestion: GhostTextSuggestion = {
        text: suggestionText,
        confidence: this.calculateConfidence(suggestionText, context),
        type: this.determineSuggestionType(suggestionText, context),
        reasoning: 'AI-generated based on context analysis',
        alternatives: [] // Will be implemented in future iterations
      };

      return suggestion;
    } catch (error) {
      success = false;
      throw error;
    } finally {
      // Record usage metrics
      const responseTime = Date.now() - startTime;
      usageMonitor.recordUsage(tokensUsed, cost, responseTime, success);
    }
  }

  /**
   * Build optimized prompt for Ghost Text generation with enhanced context awareness and user style
   */
  private buildPrompt(context: WritingContext): string {
    // Use personalized prompt if style profiler is available
    if (this.styleProfiler) {
      return this.styleProfiler.generatePersonalizedPrompt(context);
    }

    // Fall back to generic prompt
    return this.buildGenericPrompt(context);
  }

  /**
   * Build generic prompt for users without style learning
   */
  private buildGenericPrompt(context: WritingContext): string {
    const { 
      previousText, 
      currentParagraph, 
      sceneType, 
      activeCharacters, 
      currentLocation,
      sessionContext 
    } = context;
    
    // Analyze the immediate writing context
    const contextAnalysis = this.analyzeImmediateContext(previousText, currentParagraph);
    
    let prompt = `당신은 한국어 창작 글쓰기 전문가입니다. 다음 맥락을 바탕으로 자연스럽게 이어질 텍스트를 1-15단어로 제안해주세요.

## 현재 상황
- 씬 유형: ${this.getSceneTypeDescription(sceneType)}
- 문맥 분석: ${contextAnalysis.description}
- 이전 텍스트: "${previousText.slice(-300)}"
- 현재 문단: "${currentParagraph}"`;

    // Add character context with detailed information
    if (activeCharacters.length > 0) {
      prompt += `\n\n## 활성 캐릭터`;
      activeCharacters.forEach((char, index) => {
        prompt += `\n${index + 1}. ${char.name} (${this.getRoleDescription(char.role)})`;
        if (char.description) {
          prompt += `\n   - 특징: ${char.description}`;
        }
        if (char.traits && char.traits.length > 0) {
          prompt += `\n   - 성격: ${char.traits.slice(0, 3).join(', ')}`;
        }
        if (char.dialogueStyle) {
          prompt += `\n   - 말투: ${char.dialogueStyle}`;
        }
      });
    }

    // Add location context
    if (currentLocation) {
      prompt += `\n\n## 현재 장소
- 위치: ${currentLocation.name}
- 설명: ${currentLocation.description}
- 유형: ${currentLocation.locationType}`;
    }

    // Add genre-specific guidance
    prompt += this.getGenreSpecificGuidance(sceneType, contextAnalysis);

    // Add user mood and session context
    if (sessionContext.currentMood) {
      prompt += `\n\n## 작가 상태: ${this.getMoodDescription(sessionContext.currentMood)}`;
    }

    // Add recent patterns to avoid repetition
    if (sessionContext.recentAcceptedSuggestions.length > 0) {
      const recentPatterns = sessionContext.recentAcceptedSuggestions.slice(-3);
      prompt += `\n\n## 최근 수락된 제안 (반복 피하기): ${recentPatterns.join(', ')}`;
    }

    prompt += `\n\n## 제안 요구사항
- 길이: 1-15단어
- 스타일: 자연스럽고 맥락에 맞는 연결
- 형식: 제안할 텍스트만 응답 (설명 없이)
- 품질: 높은 완성도와 창의성`;

    // Apply genre-specific characteristics
    const enhancedPrompt = this.applyGenreCharacteristics(context, prompt);

    return enhancedPrompt;
  }

  /**
   * Analyze immediate writing context for better suggestions
   */
  private analyzeImmediateContext(previousText: string, currentParagraph: string): {
    description: string;
    needsCompletion: boolean;
    isTransition: boolean;
    emotionalTone: string;
  } {
    const combinedText = (previousText + ' ' + currentParagraph).toLowerCase();
    
    // Check if sentence needs completion
    const needsCompletion = currentParagraph.endsWith(',') || 
                           currentParagraph.endsWith('그') ||
                           currentParagraph.endsWith('하') ||
                           Boolean(currentParagraph.match(/\w+\s*$/));

    // Check for transition indicators
    const isTransition = /그 후|한편|그러나|하지만|그런데|그러던 중|그때|순간/.test(combinedText);

    // Analyze emotional tone
    let emotionalTone = 'neutral';
    if (/슬프|우울|눈물|아픔|고통/.test(combinedText)) {
      emotionalTone = 'sad';
    } else if (/기쁘|행복|웃음|즐거|신나/.test(combinedText)) {
      emotionalTone = 'happy';
    } else if (/화나|분노|짜증|화가/.test(combinedText)) {
      emotionalTone = 'angry';
    } else if (/무서|두려|공포|긴장/.test(combinedText)) {
      emotionalTone = 'tense';
    }

    let description = '';
    if (needsCompletion) {
      description += '문장 완성 필요, ';
    }
    if (isTransition) {
      description += '장면 전환 중, ';
    }
    description += `감정 톤: ${emotionalTone}`;

    return {
      description,
      needsCompletion,
      isTransition,
      emotionalTone
    };
  }

  /**
   * Get detailed scene type description
   */
  private getSceneTypeDescription(sceneType: WritingContext['sceneType']): string {
    const descriptions = {
      dialogue: '대화 (캐릭터 간 상호작용)',
      action: '액션 (역동적인 움직임과 사건)',
      description: '묘사 (환경, 인물, 상황 설명)',
      internal: '내적 독백 (캐릭터의 생각과 감정)',
      transition: '전환 (장면이나 시간의 변화)'
    };
    return descriptions[sceneType] || sceneType;
  }

  /**
   * Get role description in Korean
   */
  private getRoleDescription(role: string): string {
    const descriptions = {
      protagonist: '주인공',
      antagonist: '적대자',
      supporting: '조연',
      minor: '단역'
    } as const;
    return descriptions[role as keyof typeof descriptions] || role;
  }

  /**
   * Get genre-specific writing guidance
   */
  private getGenreSpecificGuidance(
    sceneType: WritingContext['sceneType'], 
    contextAnalysis: {
      description: string;
      needsCompletion: boolean;
      isTransition: boolean;
      emotionalTone: string;
    }
  ): string {
    let guidance = `\n\n## 장면별 가이드라인`;
    
    switch (sceneType) {
      case 'dialogue':
        guidance += `
- 캐릭터의 개성과 관계가 드러나는 대화
- 자연스러운 말의 흐름과 리듬
- 감정과 의도가 담긴 표현
- 상황에 맞는 존댓말/반말 사용`;
        break;
        
      case 'action':
        guidance += `
- 긴장감과 속도감 있는 문장
- 구체적이고 생생한 동작 묘사
- 짧고 강렬한 표현 선호
- 감각적 디테일 포함`;
        break;
        
      case 'description':
        guidance += `
- 오감을 자극하는 구체적 묘사
- 분위기와 정서가 느껴지는 표현
- 적절한 비유와 은유 사용
- 독자의 상상력을 자극하는 디테일`;
        break;
        
      case 'internal':
        guidance += `
- 캐릭터의 진솔한 내면 표현
- 복잡한 감정과 생각의 흐름
- 자연스러운 의식의 흐름
- 개인적이고 은밀한 톤`;
        break;
        
      case 'transition':
        guidance += `
- 자연스러운 장면 연결
- 시간이나 공간의 변화 표현
- 독자의 이해를 돕는 명확한 전환
- 다음 장면에 대한 기대감 조성`;
        break;
    }

    // Add emotional tone guidance
    if (contextAnalysis.emotionalTone !== 'neutral') {
      guidance += `\n- 감정 톤: ${contextAnalysis.emotionalTone}에 맞는 어조와 표현 사용`;
    }

    return guidance;
  }

  /**
   * Get mood-based writing guidance
   */
  private getMoodDescription(mood: 'creative' | 'focused' | 'struggling'): string {
    const descriptions = {
      creative: '창의적 흐름 (다양하고 독창적인 제안)',
      focused: '집중 상태 (정확하고 효율적인 제안)',
      struggling: '어려움 겪는 중 (단순하고 도움이 되는 제안)'
    };
    return descriptions[mood];
  }

  /**
   * Apply genre-specific characteristics to suggestions
   */
  private applyGenreCharacteristics(context: WritingContext, basePrompt: string): string {
    if (!context.genre) return basePrompt;

    const genreGuidance = this.getGenreSpecificCharacteristics(context.genre, context.sceneType);
    
    if (genreGuidance) {
      return basePrompt + `\n\n## 장르별 특성 (${context.genre})
${genreGuidance}`;
    }

    return basePrompt;
  }

  /**
   * Get genre-specific writing characteristics
   */
  private getGenreSpecificCharacteristics(genre: string, sceneType: WritingContext['sceneType']): string {
    const genreMap: Record<string, Record<string, string>> = {
      '판타지': {
        dialogue: '- 세계관에 맞는 독특한 어투와 표현 사용\n- 마법이나 특수 능력 관련 용어 자연스럽게 포함\n- 계급이나 종족에 따른 말투 차별화',
        action: '- 마법 전투나 초자연적 능력 묘사\n- 환상적이고 역동적인 액션 시퀀스\n- 특수 무기나 마법 아이템 활용',
        description: '- 환상적이고 신비로운 분위기 조성\n- 마법적 요소나 비현실적 풍경 묘사\n- 독특한 생물이나 현상에 대한 생생한 표현',
        internal: '- 마법적 감각이나 초자연적 직감 표현\n- 운명이나 예언에 대한 고민\n- 특별한 능력에 대한 내적 갈등',
        transition: '- 마법적 이동이나 차원 이동 표현\n- 시공간의 변화를 환상적으로 묘사\n- 신비로운 분위기 전환'
      },
      '로맨스': {
        dialogue: '- 감정이 풍부하고 섬세한 대화\n- 미묘한 감정 변화와 떨림 표현\n- 로맨틱한 분위기를 조성하는 말투',
        action: '- 감정적 긴장감이 높은 상황\n- 로맨틱한 스킨십이나 접촉 묘사\n- 마음을 움직이는 행동과 제스처',
        description: '- 로맨틱한 분위기와 설정 묘사\n- 감성적이고 아름다운 풍경\n- 캐릭터의 매력적인 외모나 매너 표현',
        internal: '- 사랑에 대한 복잡한 감정 표현\n- 설렘, 질투, 그리움 등의 섬세한 심리\n- 관계에 대한 고민과 갈등',
        transition: '- 감정의 변화를 부드럽게 연결\n- 로맨틱한 분위기 전환\n- 관계 발전 단계의 자연스러운 이동'
      },
      '미스터리': {
        dialogue: '- 의미심장하고 암시적인 대화\n- 단서를 숨기거나 드러내는 말투\n- 긴장감 있는 심문이나 추궁',
        action: '- 긴장감 넘치는 추격이나 수사\n- 예상치 못한 반전과 사건\n- 단서 발견이나 증거 수집 과정',
        description: '- 음산하고 의심스러운 분위기\n- 단서가 될 수 있는 세밀한 묘사\n- 불안감을 조성하는 환경 설정',
        internal: '- 의심과 추리 과정의 내적 독백\n- 불안감과 긴장감 표현\n- 진실에 대한 갈망과 두려움',
        transition: '- 긴장감을 유지하는 장면 전환\n- 새로운 단서나 사건으로의 연결\n- 미스터리 분위기 지속'
      },
      '스릴러': {
        dialogue: '- 긴박하고 날카로운 대화\n- 위협적이거나 불안한 어조\n- 생존을 위한 절박한 소통',
        action: '- 숨막히는 추격과 도주\n- 생명을 위협하는 위험한 상황\n- 빠르고 강렬한 액션 시퀀스',
        description: '- 위험하고 불안한 분위기 조성\n- 긴장감을 높이는 환경 묘사\n- 위협적인 요소들의 생생한 표현',
        internal: '- 극도의 공포와 불안감\n- 생존 본능과 절망감\n- 위기 상황에서의 심리적 압박',
        transition: '- 긴장감을 지속시키는 전환\n- 위기에서 위기로의 연결\n- 숨막히는 속도감 유지'
      },
      'SF': {
        dialogue: '- 과학 기술 용어를 자연스럽게 포함\n- 미래적이거나 첨단 기술 관련 대화\n- 새로운 개념이나 현상에 대한 설명',
        action: '- 첨단 기술을 활용한 액션\n- 우주나 미래 환경에서의 전투\n- 과학적 원리를 바탕으로 한 사건',
        description: '- 미래적이고 과학적인 환경 묘사\n- 첨단 기술이나 장비의 구체적 표현\n- 새로운 세계나 현상의 생생한 설명',
        internal: '- 과학적 사고와 논리적 추론\n- 미래나 기술에 대한 철학적 고민\n- 인간성과 기술의 갈등',
        transition: '- 시공간 이동이나 차원 변화\n- 과학적 현상을 통한 장면 전환\n- 미래적 분위기 유지'
      }
    };

    const genreKey = Object.keys(genreMap).find(key => 
      genre.toLowerCase().includes(key.toLowerCase()) || 
      key.toLowerCase().includes(genre.toLowerCase())
    );

    if (genreKey && genreMap[genreKey][sceneType]) {
      return genreMap[genreKey][sceneType];
    }

    return '';
  }

  /**
   * Enhanced scene type detection with genre awareness
   */
  static detectSceneTypeWithGenre(text: string, genre?: string): WritingContext['sceneType'] {
    const baseSceneType = this.detectSceneType(text);
    
    // Genre-specific scene type refinement
    if (genre) {
      const lowerText = text.toLowerCase();
      
      if (genre.includes('판타지') || genre.includes('fantasy')) {
        if (lowerText.includes('마법') || lowerText.includes('주문') || lowerText.includes('마나')) {
          return baseSceneType === 'description' ? 'action' : baseSceneType;
        }
      }
      
      if (genre.includes('로맨스') || genre.includes('romance')) {
        if (lowerText.includes('사랑') || lowerText.includes('마음') || lowerText.includes('설렘')) {
          return baseSceneType === 'description' ? 'internal' : baseSceneType;
        }
      }
      
      if (genre.includes('미스터리') || genre.includes('mystery') || genre.includes('스릴러')) {
        if (lowerText.includes('단서') || lowerText.includes('의심') || lowerText.includes('추리')) {
          return baseSceneType === 'description' ? 'internal' : baseSceneType;
        }
      }
    }
    
    return baseSceneType;
  }

  /**
   * Generate cache key for request deduplication
   */
  private generateCacheKey(context: WritingContext): string {
    const keyData = {
      previousText: context.previousText.slice(-100), // Last 100 chars
      currentParagraph: context.currentParagraph,
      sceneType: context.sceneType,
      activeCharacters: context.activeCharacters.map(c => c.id).sort()
    };
    
    // UTF-8 안전한 base64 인코딩 사용
    const jsonString = JSON.stringify(keyData);
    try {
      // btoa() 대신 UTF-8을 지원하는 base64 인코딩 사용
      return btoa(unescape(encodeURIComponent(jsonString))).slice(0, 32);
    } catch (error) {
      console.warn('🔤 [CACHE_KEY] UTF-8 encoding fallback:', error);
      // 폴백: 한글 제거한 후 인코딩
      const fallbackString = jsonString.replace(/[^\x00-\x7F]/g, '');
      return btoa(fallbackString).slice(0, 32);
    }
  }

  /**
   * Calculate confidence score for suggestion
   */
  private calculateConfidence(suggestion: string, context: WritingContext): number {
    let confidence = 0.7; // Base confidence
    
    // Boost confidence for contextually appropriate suggestions
    if (context.sceneType === 'dialogue' && (suggestion.includes('"') || suggestion.includes('「'))) {
      confidence += 0.1;
    }
    
    if (context.sceneType === 'action' && this.containsActionWords(suggestion)) {
      confidence += 0.1;
    }
    
    // Reduce confidence for very short or very long suggestions
    const wordCount = suggestion.split(/\s+/).length;
    if (wordCount < 2 || wordCount > 20) {
      confidence -= 0.2;
    }
    
    // Ensure confidence is between 0 and 1
    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Determine the type of suggestion
   */
  private determineSuggestionType(suggestion: string, context: WritingContext): 'completion' | 'continuation' | 'enhancement' {
    const currentText = context.currentParagraph;
    
    // If current paragraph is empty or very short, it's likely a continuation
    if (currentText.length < 10) {
      return 'continuation';
    }
    
    // If suggestion completes an incomplete sentence
    if (currentText.endsWith(' ') || currentText.endsWith(',')) {
      return 'completion';
    }
    
    return 'enhancement';
  }

  /**
   * Check if text contains action-related words
   */
  private containsActionWords(text: string): boolean {
    const actionWords = ['달려', '뛰어', '움직', '잡아', '던져', '밀어', '당겨', 'jumped', 'ran', 'grabbed', 'threw'];
    return actionWords.some(word => text.includes(word));
  }

  /**
   * Get fallback suggestion when AI fails
   */
  private getFallbackSuggestion(context: WritingContext): GhostTextSuggestion {
    const fallbacks = {
      dialogue: ['"그렇다면..."', '"하지만..."', '"정말로?"'],
      action: ['그 순간', '갑자기', '천천히'],
      description: ['어둠이 내려앉았다.', '바람이 불어왔다.', '고요함이 흘렀다.'],
      internal: ['생각해보니', '그런데', '문득'],
      transition: ['그 후', '한편', '그러나']
    };
    
    const suggestions = fallbacks[context.sceneType] || fallbacks.transition;
    const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    
    return {
      text: randomSuggestion,
      confidence: 0.3, // Low confidence for fallback
      type: 'continuation',
      reasoning: 'Fallback suggestion due to API timeout or error'
    };
  }

  /**
   * Estimate token count for cost calculation
   */
  private estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token for Korean/English mixed text
    return Math.ceil(text.length / 4);
  }

  /**
   * Estimate API cost
   */
  private estimateCost(text: string): number {
    const tokens = this.estimateTokens(text);
    // Claude 3.5 Sonnet: $3 per million input tokens, $15 per million output tokens
    const inputCost = (tokens * 3) / 1000000;
    const outputCost = (tokens * 15) / 1000000;
    return inputCost + outputCost;
  }

  /**
   * Record performance metrics
   */
  private recordMetrics(metrics: GhostTextMetrics): void {
    // In a real implementation, this would send metrics to a monitoring service
    console.log('Ghost Text Metrics:', {
      ...metrics,
      timestamp: new Date().toISOString()
    });
    
    // Alert if response time exceeds target
    if (metrics.responseTime > GhostTextEngine.RESPONSE_TIMEOUT) {
      console.warn(`Ghost Text response time exceeded target: ${metrics.responseTime}ms`);
    }
  }

  /**
   * Cancel all pending requests (useful for cleanup)
   */
  cancelAllRequests(): void {
    for (const controller of this.abortControllers.values()) {
      controller.abort();
    }
    this.abortControllers.clear();
    this.requestQueue.clear();
    this.debouncer.cancelAll();
  }

  /**
   * Get comprehensive performance metrics
   */
  getPerformanceMetrics(): {
    cache: CacheMetrics;
    usage: ReturnType<typeof usageMonitor.getMetrics>;
    debouncer: {
      pendingRequests: number;
      queuedBatchRequests: number;
      activeTimers: number;
    };
    engine: {
      activeRequests: number;
      queueSize: number;
    };
  } {
    return {
      cache: ghostTextCache.getMetrics(),
      usage: usageMonitor.getMetrics(),
      debouncer: this.debouncer.getStats(),
      engine: {
        activeRequests: this.abortControllers.size,
        queueSize: this.requestQueue.size
      }
    };
  }

  /**
   * Get usage alerts
   */
  getUsageAlerts(): ReturnType<typeof usageMonitor.getAlerts> {
    return usageMonitor.getAlerts();
  }

  /**
   * Check if system is healthy and can handle requests
   */
  isHealthy(): { healthy: boolean; issues: string[] } {
    const issues: string[] = [];
    
    // Check usage limits
    const usageCheck = usageMonitor.canMakeRequest();
    if (!usageCheck.allowed) {
      issues.push(`Usage limit: ${usageCheck.reason}`);
    }
    
    // Check cache performance
    const cacheMetrics = ghostTextCache.getMetrics();
    if (cacheMetrics.hitRate < 0.3 && cacheMetrics.totalRequests > 10) {
      issues.push('Low cache hit rate');
    }
    
    // Check response times
    const usageMetrics = usageMonitor.getMetrics();
    if (usageMetrics.averageResponseTime > 1000) {
      issues.push('High response times');
    }
    
    // Check error rate
    if (usageMetrics.errorRate > 0.1) {
      issues.push('High error rate');
    }
    
    // Check queue size
    if (this.requestQueue.size > 10) {
      issues.push('High request queue size');
    }
    
    return {
      healthy: issues.length === 0,
      issues
    };
  }

  /**
   * Record user feedback for style learning
   */
  recordUserFeedback(
    suggestionId: string,
    suggestion: GhostTextSuggestion,
    context: WritingContext,
    accepted: boolean,
    partialAcceptance?: { acceptedPortion: string; rejectedPortion: string }
  ): void {
    // Record feedback for performance monitoring
    GhostTextPerformanceMonitor.recordUserFeedback(accepted);
    
    // Record feedback for style learning if profiler is available
    if (this.styleProfiler) {
      this.styleProfiler.recordFeedback(
        suggestionId,
        suggestion,
        context,
        accepted,
        partialAcceptance
      );
    }
  }

  /**
   * Get user style statistics
   */
  getUserStyleStats(): ReturnType<UserStyleProfiler['getStyleStats']> | { error: string } {
    if (!this.styleProfiler) {
      return { error: 'No style profiler available' };
    }
    
    return this.styleProfiler.getStyleStats();
  }

  /**
   * Get user style profile
   */
  getUserStyleProfile(): WritingStyleProfile | null {
    if (!this.styleProfiler) {
      return null;
    }
    
    return this.styleProfiler.getStyleProfile();
  }

  /**
   * Predict acceptance probability for a suggestion
   */
  predictAcceptance(suggestion: GhostTextSuggestion, context: WritingContext): number {
    if (!this.styleProfiler) {
      return 0.5; // Default probability
    }
    
    return this.styleProfiler.predictAcceptance(suggestion, context);
  }

  /**
   * Generate multiple suggestions and rank them by predicted acceptance
   */
  async generateRankedSuggestions(
    context: WritingContext, 
    count: number = 3
  ): Promise<Array<GhostTextSuggestion & { acceptanceProbability: number }>> {
    const suggestions: Array<GhostTextSuggestion & { acceptanceProbability: number }> = [];
    
    // Generate multiple suggestions with slight variations
    for (let i = 0; i < count; i++) {
      try {
        // Modify context slightly for variation
        const modifiedContext = {
          ...context,
          sessionContext: {
            ...context.sessionContext,
            currentMood: i === 0 ? context.sessionContext.currentMood : 
                       i === 1 ? 'creative' as const : 'focused' as const
          }
        };
        
        const suggestion = await this.generateSuggestion(modifiedContext);
        const acceptanceProbability = this.predictAcceptance(suggestion, context);
        
        suggestions.push({
          ...suggestion,
          acceptanceProbability
        });
      } catch (error) {
        console.error(`Failed to generate suggestion ${i + 1}:`, error);
      }
    }
    
    // Sort by acceptance probability
    return suggestions.sort((a, b) => b.acceptanceProbability - a.acceptanceProbability);
  }

  /**
   * Optimize performance based on current metrics
   */
  optimizePerformance(): void {
    const metrics = this.getPerformanceMetrics();
    
    // Clear cache if hit rate is very low
    if (metrics.cache.hitRate < 0.1 && metrics.cache.totalRequests > 50) {
      console.log('Clearing cache due to low hit rate');
      ghostTextCache.clear();
    }
    
    // Cancel old requests if queue is too large
    if (this.requestQueue.size > 5) {
      console.log('Cancelling old requests due to queue size');
      this.cancelAllRequests();
    }
  }

  /**
   * Detect scene type from text context
   */
  static detectSceneType(text: string): WritingContext['sceneType'] {
    const lowerText = text.toLowerCase();
    
    // Check for dialogue indicators
    if (text.includes('"') || text.includes('「') || text.includes('『') || 
        lowerText.includes('말했다') || lowerText.includes('대답했다')) {
      return 'dialogue';
    }
    
    // Check for action indicators
    if (lowerText.includes('달려') || lowerText.includes('뛰어') || 
        lowerText.includes('움직') || lowerText.includes('잡아')) {
      return 'action';
    }
    
    // Check for internal thought indicators
    if (lowerText.includes('생각했다') || lowerText.includes('느꼈다') || 
        lowerText.includes('마음') || lowerText.includes('생각')) {
      return 'internal';
    }
    
    // Default to description
    return 'description';
  }
}

// Performance monitoring utilities
export class GhostTextPerformanceMonitor {
  private static metrics = {
    responseTime: [] as number[],
    acceptanceRate: [] as number[],
    cacheHitRate: [] as number[],
    dailyCost: 0
  };

  static recordSuggestionRequest(responseTime: number, cacheHit: boolean, cost: number) {
    this.metrics.responseTime.push(responseTime);
    this.metrics.cacheHitRate.push(cacheHit ? 1 : 0);
    this.metrics.dailyCost += cost;
    
    // Keep only last 100 measurements
    if (this.metrics.responseTime.length > 100) {
      this.metrics.responseTime.shift();
      this.metrics.cacheHitRate.shift();
    }
    
    // Alert on performance issues
    if (responseTime > 500) {
      console.warn(`Slow Ghost Text response: ${responseTime}ms`);
    }
    
    if (this.metrics.dailyCost > 5) { // $5 daily limit
      console.warn(`High daily Ghost Text cost: $${this.metrics.dailyCost.toFixed(2)}`);
    }
  }

  static recordUserFeedback(accepted: boolean) {
    this.metrics.acceptanceRate.push(accepted ? 1 : 0);
    
    // Keep only last 1000 measurements
    if (this.metrics.acceptanceRate.length > 1000) {
      this.metrics.acceptanceRate.shift();
    }
    
    // Alert on low acceptance rate
    const recentAcceptanceRate = this.getAverageAcceptanceRate();
    if (recentAcceptanceRate < 0.2) {
      console.warn(`Low Ghost Text acceptance rate: ${(recentAcceptanceRate * 100).toFixed(1)}%`);
    }
  }

  static getAverageResponseTime(): number {
    if (this.metrics.responseTime.length === 0) return 0;
    return this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length;
  }

  static getAverageAcceptanceRate(): number {
    if (this.metrics.acceptanceRate.length === 0) return 0;
    return this.metrics.acceptanceRate.reduce((a, b) => a + b, 0) / this.metrics.acceptanceRate.length;
  }

  static getCacheHitRate(): number {
    if (this.metrics.cacheHitRate.length === 0) return 0;
    return this.metrics.cacheHitRate.reduce((a, b) => a + b, 0) / this.metrics.cacheHitRate.length;
  }

  static getDailyCost(): number {
    return this.metrics.dailyCost;
  }

  static resetDailyCost(): void {
    this.metrics.dailyCost = 0;
  }
}