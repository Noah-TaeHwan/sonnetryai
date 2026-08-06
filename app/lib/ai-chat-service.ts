import { supabase } from './supabase';
import { advancedContextManager } from './advanced-context-manager';
import { AIResponseQualityManager, type ResponseQualitySettings } from './ai-response-quality-manager';
import type { ChatSession, ChatMessage, Project, Character, Location, Document } from './database.types';
import type { EmotionMetrics, EmotionInsights, EmotionAnalysisConfig } from '../types/emotion.types';
import { contextAwarenessEngine } from './context-awareness-engine';

export interface ChatContext {
  projectId: string;
  currentDocument?: Document;
  selectedText?: string;
  activeCharacters: Character[];
  currentLocation?: Location;
  sceneType?: 'dialogue' | 'action' | 'description' | 'internal' | 'transition';
  previousText?: string;
  
  // 📊 감정 기반 컨텍스트 (Phase 4: AI Chat 감정 조정)
  currentEmotion?: EmotionMetrics;     // 현재 감정 상태
  emotionHistory?: EmotionMetrics[];   // 최근 5개 감정 이력 (응답 조정용)
  emotionInsights?: EmotionInsights;   // 감정 인사이트 요약
  emotionConfig?: {                    // 응답 조정 설정
    enableEmotionAdjustment: boolean;
    sensitivityLevel: 'low' | 'medium' | 'high';
    responseStyle: 'empathetic' | 'professional' | 'adaptive';
  };
}

export interface ChatAction {
  type: 'insert_text' | 'replace_selection' | 'create_character' | 'add_location' | 'regenerate' | 'undo_action';
  label: string;
  description: string;
  payload: any;
  insertPosition?: 'cursor' | 'paragraph_end' | 'new_paragraph';
}

export interface ChatMessageWithActions {
  id: string;
  session_id: string;
  role: string;
  content: string;
  context: any;
  actions: ChatAction[];
  metadata: any;
  created_at: string;
}

export interface StreamingResponse {
  content: string;
  isComplete: boolean;
  actions?: ChatAction[];
  metadata?: {
    tokensUsed: number;
    inputTokens?: number;
    outputTokens?: number;
    processingTime: number;
    confidence: number;
    cost?: number;
  };
}

export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_usd: number;
}

export class AIChatService {
  private static readonly API_BASE_URL = 'https://api.anthropic.com/v1';
  private static readonly MODEL = 'claude-3-5-sonnet-20241022';
  private static readonly MAX_TOKENS = 4000;

  /**
   * Creates a new chat session for a project
   */
  static async createChatSession(
    projectId: string, 
    userId: string, 
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research' = 'general',
    title?: string
  ): Promise<ChatSession> {
    const { data, error } = await supabase
      .from('chat_sessions')
      .insert({
        project_id: projectId,
        user_id: userId,
        title: title || 'New Conversation',
        mode,
        context: {}
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create chat session: ${error.message}`);
    }

    // Initialize advanced context management for this session
    try {
      await advancedContextManager.initializeSession(data.id, projectId);
    } catch (contextError) {
      console.warn('Failed to initialize advanced context management:', contextError);
      // Don't fail the session creation if context initialization fails
    }

    return data;
  }

  /**
   * Gets all chat sessions for a project
   */
  static async getChatSessions(projectId: string): Promise<ChatSession[]> {
    // Test mode check: skip Supabase API calls
    if (this.isTestMode()) {
      console.log('🧪 Test Mode: Skipping getChatSessions, returning empty array');
      return [];
    }

    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('project_id', projectId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get chat sessions: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Check if we're in test mode (bypassAuth enabled)
   */
  private static isTestMode(): boolean {
    if (typeof window === 'undefined') return false;
    const bypassAuth = new URLSearchParams(window.location.search).get('bypassAuth');
    return bypassAuth === 'true';
  }

  /**
   * Gets messages for a chat session
   */
  static async getChatMessages(sessionId: string): Promise<ChatMessageWithActions[]> {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get chat messages: ${error.message}`);
    }

    // Convert to ChatMessageWithActions format
    return (data || []).map(msg => ({
      id: msg.id,
      session_id: msg.session_id,
      role: msg.role,
      content: msg.content,
      context: msg.context,
      actions: (msg.actions as unknown as ChatAction[]) || [],
      metadata: msg.metadata,
      created_at: msg.created_at
    }));
  }

  /**
   * Saves a message to the database
   */
  static async saveMessage(
    sessionId: string,
    role: 'user' | 'assistant',
    content: string,
    context?: any,
    actions?: ChatAction[],
    metadata?: any
  ): Promise<ChatMessageWithActions> {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        session_id: sessionId,
        role,
        content,
        context: context || {},
        actions: (actions || []) as any, // Cast to Json type
        metadata: metadata || {}
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to save message: ${error.message}`);
    }

    // Update session's updated_at timestamp
    await supabase
      .from('chat_sessions')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', sessionId);

    // Convert to ChatMessageWithActions format
    const messageWithActions = {
      id: data.id,
      session_id: data.session_id,
      role: data.role,
      content: data.content,
      context: data.context,
      actions: (data.actions as unknown as ChatAction[]) || [],
      metadata: data.metadata,
      created_at: data.created_at
    };

    // Add message to advanced context manager
    try {
      advancedContextManager.addMessageToHistory(sessionId, messageWithActions, context || {});
    } catch (contextError) {
      console.warn('Failed to add message to context manager:', contextError);
    }

    return messageWithActions;
  }

  /**
   * Updates chat session title
   */
  static async updateSessionTitle(sessionId: string, title: string): Promise<void> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ 
        title,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to update session title: ${error.message}`);
    }
  }

  /**
   * Deletes a chat session and all its messages
   */
  static async deleteSession(sessionId: string): Promise<void> {
    // Clean up advanced context manager first
    try {
      advancedContextManager.cleanupSession(sessionId);
    } catch (contextError) {
      console.warn('Failed to cleanup context manager:', contextError);
    }

    // Delete messages first (due to foreign key constraint)
    const { error: messagesError } = await supabase
      .from('chat_messages')
      .delete()
      .eq('session_id', sessionId);

    if (messagesError) {
      throw new Error(`Failed to delete messages: ${messagesError.message}`);
    }

    // Delete session
    const { error: sessionError } = await supabase
      .from('chat_sessions')
      .delete()
      .eq('id', sessionId);

    if (sessionError) {
      throw new Error(`Failed to delete session: ${sessionError.message}`);
    }
  }

  /**
   * Clears all messages from a session
   */
  static async clearSession(sessionId: string): Promise<void> {
    const { error } = await supabase
      .from('chat_messages')
      .delete()
      .eq('session_id', sessionId);

    if (error) {
      throw new Error(`Failed to clear session: ${error.message}`);
    }

    // Update session timestamp
    await supabase
      .from('chat_sessions')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', sessionId);
  }

  /**
   * Updates document editing context for real-time synchronization
   */
  static updateDocumentContext(
    sessionId: string,
    documentId: string,
    content: string,
    cursorPosition: number,
    selectedText?: string,
    debounceMs: number = 1000
  ): void {
    try {
      advancedContextManager.updateDocumentContext(
        sessionId,
        documentId,
        content,
        cursorPosition,
        selectedText,
        debounceMs
      );
    } catch (error) {
      console.warn('Failed to update document context:', error);
    }
  }

  /**
   * Gets optimized context for a session
   */
  static getOptimizedContext(sessionId: string, projectId: string) {
    try {
      return advancedContextManager.getOptimizedContext(sessionId, projectId);
    } catch (error) {
      console.warn('Failed to get optimized context:', error);
      return {
        conversationHistory: [],
        projectContext: null,
        documentContext: null,
        totalTokens: 0
      };
    }
  }

  /**
   * Forces refresh of project context
   */
  static async refreshProjectContext(projectId: string) {
    try {
      return await advancedContextManager.refreshProjectContext(projectId);
    } catch (error) {
      console.warn('Failed to refresh project context:', error);
      return null;
    }
  }

  /**
   * Generates AI response with streaming support, cancellation, and enhanced error handling
   */
  static async generateResponseWithCancellation(
    message: string,
    context: ChatContext,
    sessionId: string,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research' = 'general',
    abortController?: AbortController,
    userId?: string
  ): Promise<AsyncGenerator<StreamingResponse>> {
    const startTime = Date.now();
    
    try {
      // Check if API key is configured
      const apiKey = typeof window !== 'undefined' 
        ? import.meta.env.VITE_ANTHROPIC_API_KEY 
        : process.env.ANTHROPIC_API_KEY;
      
      if (!apiKey || apiKey === 'your_anthropic_api_key') {
        // Return mock response for development
        return this.generateMockResponse(message, context, startTime, mode, abortController);
      }

      // Check usage limits if userId is provided
      if (userId) {
        const prompt = await this.buildContextualPrompt(message, context, mode, sessionId, userId);
        const estimatedInputTokens = this.estimateTokens(prompt);
        const estimatedOutputTokens = this.MAX_TOKENS * 0.5; // Estimate 50% of max tokens
        
        // Check with new AI usage tracker
        const { AIUsageTracker } = await import('./ai-usage-tracker');
        const canMakeRequest = await AIUsageTracker.canMakeRequest(
          userId,
          'ai_chat',
          estimatedInputTokens,
          estimatedOutputTokens
        );
        
        if (!canMakeRequest.allowed) {
          // Use graceful degradation instead of hard limit
          const { GracefulDegradationService } = await import('./graceful-degradation');
          return GracefulDegradationService.generateMockResponse(
            message,
            context,
            mode,
            {
              responseTime: 800,
              confidence: 0.7,
              includeActions: true,
              personalizeToContext: true
            }
          );
        }

        // Also check subscription limits for free users
        const { usageLimiter } = await import('./usage-limiter');
        const usageCheck = await usageLimiter.checkAIChatUsage(userId, estimatedInputTokens, estimatedOutputTokens);
        
        if (!usageCheck.allowed) {
          return this.generateUsageLimitResponse(usageCheck, startTime);
        }
      }
      
      // Build contextual prompt
      const prompt = await this.buildContextualPrompt(message, context, mode, sessionId, userId);
      
      // Call Claude API with streaming, cancellation, and enhanced error handling
      const response = await this.callClaudeAPIStreamingWithRetry(prompt, sessionId, abortController);
      
      return this.processStreamingResponseWithCancellation(response, startTime, context, userId, prompt, abortController);
    } catch (error) {
      console.error('AI response generation error:', error);
      
      // Handle cancellation gracefully
      if (error instanceof Error && error.name === 'AbortError') {
        return this.generateCancelledResponse(startTime);
      }
      
      // Use enhanced error handling
      const { getAIChatErrorHandler } = await import('./ai-chat-error-handler');
      const errorHandler = getAIChatErrorHandler();
      
      const errorContext = {
        sessionId,
        message,
        context,
        mode,
        userId,
        attemptNumber: 0,
        originalError: error as Error
      };
      
      return errorHandler.handleChatError(error as Error, errorContext, {
        enableRetry: true,
        enableOfflineStorage: true,
        enableGracefulDegradation: true,
        maxRetries: 3,
        userFriendlyMessages: true
      });
    }
  }

  /**
   * Generates AI response with streaming support and enhanced error handling (legacy method)
   */
  static async generateResponse(
    message: string,
    context: ChatContext,
    sessionId: string,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research' = 'general',
    userId?: string
  ): Promise<AsyncGenerator<StreamingResponse>> {
    return this.generateResponseWithCancellation(message, context, sessionId, mode, undefined, userId);
  }

  private async generateResponseWithCancellation(
    message: ChatMessage,
    context: ChatContext,
    sessionId?: string,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research' = 'general',
    abortController?: AbortController,
    userId?: string
  ): Promise<AsyncGenerator<StreamingResponse>> {
    const startTime = Date.now();
    
    try {
      // Check if API key is configured
      const apiKey = typeof window !== 'undefined' 
        ? import.meta.env.VITE_ANTHROPIC_API_KEY 
        : process.env.ANTHROPIC_API_KEY;
      
      if (!apiKey || apiKey === 'your_anthropic_api_key') {
        // Return mock response for development
        return this.generateMockResponse(message, context, startTime, mode);
      }

      // Check usage limits if userId is provided
      if (userId) {
        const prompt = await this.buildContextualPrompt(message, context, mode, sessionId, userId);
        const estimatedInputTokens = this.estimateTokens(prompt);
        const estimatedOutputTokens = this.MAX_TOKENS * 0.5; // Estimate 50% of max tokens
        
        // Check with new AI usage tracker
        const { AIUsageTracker } = await import('./ai-usage-tracker');
        const canMakeRequest = await AIUsageTracker.canMakeRequest(
          userId,
          'ai_chat',
          estimatedInputTokens,
          estimatedOutputTokens
        );
        
        if (!canMakeRequest.allowed) {
          // Use graceful degradation instead of hard limit
          const { GracefulDegradationService } = await import('./graceful-degradation');
          return GracefulDegradationService.generateMockResponse(
            message,
            context,
            mode,
            {
              responseTime: 800,
              confidence: 0.7,
              includeActions: true,
              personalizeToContext: true
            }
          );
        }

        // Also check subscription limits for free users
        const { usageLimiter } = await import('./usage-limiter');
        const usageCheck = await usageLimiter.checkAIChatUsage(userId, estimatedInputTokens, estimatedOutputTokens);
        
        if (!usageCheck.allowed) {
          return this.generateUsageLimitResponse(usageCheck, startTime);
        }
      }
      
      // Build contextual prompt
      const prompt = await this.buildContextualPrompt(message, context, mode, sessionId, userId);
      
      // Call Claude API with streaming and enhanced error handling
      const response = await this.callClaudeAPIStreamingWithRetry(prompt, sessionId);
      
      return this.processStreamingResponse(response, startTime, context, userId, prompt);
    } catch (error) {
      console.error('AI response generation error:', error);
      
      // Use enhanced error handling
      const { getAIChatErrorHandler } = await import('./ai-chat-error-handler');
      const errorHandler = getAIChatErrorHandler();
      
      const errorContext = {
        sessionId,
        message,
        context,
        mode,
        userId,
        attemptNumber: 0,
        originalError: error as Error
      };
      
      return errorHandler.handleChatError(error as Error, errorContext, {
        enableRetry: true,
        enableOfflineStorage: true,
        enableGracefulDegradation: true,
        maxRetries: 3,
        userFriendlyMessages: true
      });
    }
  }

  /**
   * Generates cancelled response
   */
  private static async* generateCancelledResponse(startTime: number): AsyncGenerator<StreamingResponse> {
    yield {
      content: '⚠️ 응답 생성이 취소되었습니다.',
      isComplete: true,
      metadata: {
        tokensUsed: 0,
        inputTokens: 0,
        outputTokens: 0,
        processingTime: Date.now() - startTime,
        confidence: 0,
        cost: 0
      }
    };
  }

  /**
   * Saves user feedback for AI response quality
   */
  static async saveFeedback(
    messageId: string,
    sessionId: string,
    rating: 'positive' | 'negative',
    feedback?: string,
    context?: any
  ): Promise<void> {
    try {
      await AIResponseQualityManager.saveFeedback({
        messageId,
        sessionId,
        rating,
        feedback,
        timestamp: new Date(),
        context: context || {}
      });
    } catch (error) {
      console.error('Failed to save feedback:', error);
    }
  }

  /**
   * Updates user quality settings
   */
  static async updateQualitySettings(
    userId: string,
    settings: ResponseQualitySettings
  ): Promise<void> {
    try {
      await AIResponseQualityManager.saveUserSettings(userId, settings);
    } catch (error) {
      console.error('Failed to update quality settings:', error);
    }
  }

  /**
   * Gets user quality settings
   */
  static async getQualitySettings(userId: string): Promise<ResponseQualitySettings> {
    try {
      return await AIResponseQualityManager.loadUserSettings(userId);
    } catch (error) {
      console.error('Failed to load quality settings:', error);
      return AIResponseQualityManager.getDefaultSettings();
    }
  }

  /**
   * Analyzes feedback trends for a session
   */
  static async analyzeFeedbackTrends(sessionId: string) {
    try {
      return await AIResponseQualityManager.analyzeFeedbackTrends(sessionId);
    } catch (error) {
      console.error('Failed to analyze feedback trends:', error);
      return {
        positiveRate: 0,
        commonIssues: [],
        recommendations: []
      };
    }
  }

  /**
   * Generates mock response for development/testing with cancellation support
   */
  private static async* generateMockResponse(
    message: string,
    context: ChatContext,
    startTime: number,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research',
    abortController?: AbortController
  ): AsyncGenerator<StreamingResponse> {
    // Simulate typing delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    let mockResponse = '';
    
    switch (mode) {
      case 'writing_help':
        mockResponse = `안녕하세요! 글쓰기 지원 모드입니다. "${message}"에 대해 도움을 드리겠습니다.\n\n`;
        if (context.selectedText) {
          mockResponse += `선택하신 텍스트를 분석해보니, 다음과 같이 개선할 수 있을 것 같습니다:\n\n`;
          mockResponse += `"${context.selectedText.slice(0, 100)}${context.selectedText.length > 100 ? '...' : ''}"\n\n`;
          mockResponse += `이 부분을 더 생동감 있게 표현하려면 감각적 묘사를 추가하거나, 캐릭터의 내적 갈등을 더 구체적으로 드러내는 것이 좋겠습니다.`;
        } else {
          mockResponse += `현재 작업 중인 내용에 대해 구체적인 조언을 드리려면, 개선하고 싶은 텍스트를 선택해주세요.`;
        }
        break;
        
      case 'brainstorming':
        mockResponse = `창의적 아이디어 생성 모드입니다! "${message}"에 대한 브레인스토밍을 시작해보겠습니다.\n\n`;
        mockResponse += `다음과 같은 아이디어들을 제안드립니다:\n\n`;
        mockResponse += `1. 예상치 못한 반전: 주인공이 믿고 있던 것이 사실은...\n`;
        mockResponse += `2. 캐릭터 갈등: 두 인물 간의 숨겨진 과거가 드러나면서...\n`;
        mockResponse += `3. 환경적 요소: 배경이 되는 장소 자체가 스토리에 영향을 미치는...\n\n`;
        mockResponse += `이 중에서 어떤 방향이 흥미로우신가요?`;
        break;
        
      case 'research':
        mockResponse = `연구 모드입니다. "${message}"에 대해 설정 검증을 도와드리겠습니다.\n\n`;
        if (context.activeCharacters.length > 0) {
          mockResponse += `현재 활성 캐릭터들의 일관성을 확인해보겠습니다:\n\n`;
          context.activeCharacters.forEach(char => {
            mockResponse += `- ${char.name}: ${char.role} 역할로 설정되어 있으며, 지금까지의 행동 패턴이 일관성 있게 유지되고 있습니다.\n`;
          });
        } else {
          mockResponse += `프로젝트의 설정 일관성을 확인하려면 구체적인 질문을 해주세요. 예를 들어:\n`;
          mockResponse += `- 캐릭터의 행동이 성격과 일치하는지\n`;
          mockResponse += `- 시간대나 장소 설정에 모순이 없는지\n`;
          mockResponse += `- 세계관의 규칙이 일관되게 적용되고 있는지`;
        }
        break;
        
      default:
        mockResponse = `안녕하세요! AI 어시스턴트입니다. "${message}"에 대해 도움을 드리겠습니다.\n\n`;
        mockResponse += `현재 프로젝트에서 작업 중이신 내용을 바탕으로 맞춤형 조언을 제공할 수 있습니다. `;
        mockResponse += `구체적인 질문이나 도움이 필요한 부분을 알려주시면 더 정확한 답변을 드릴 수 있습니다.\n\n`;
        mockResponse += `💡 팁: 상단의 모드 버튼을 사용하여 글쓰기 지원, 아이디어 생성, 연구 등 특화된 도움을 받아보세요!`;
    }
    
    // Simulate streaming by yielding chunks
    const words = mockResponse.split(' ');
    let currentContent = '';
    
    for (let i = 0; i < words.length; i++) {
      // Check for cancellation
      if (abortController?.signal.aborted) {
        return;
      }
      
      currentContent += (i > 0 ? ' ' : '') + words[i];
      
      yield {
        content: currentContent,
        isComplete: false
      };
      
      // Small delay between words to simulate streaming
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    // Final response with actions
    const actions = this.generateActions(mockResponse, context);
    const processingTime = Date.now() - startTime;
    const tokenUsage = this.estimateTokenUsage('Mock prompt', mockResponse);
    
    yield {
      content: mockResponse,
      isComplete: true,
      actions,
      metadata: {
        tokensUsed: tokenUsage.total_tokens,
        inputTokens: tokenUsage.input_tokens,
        outputTokens: tokenUsage.output_tokens,
        processingTime,
        confidence: 0.95,
        cost: tokenUsage.cost_usd
      }
    };
  }

  /**
   * Builds contextual prompt based on project data and user message with advanced context management
   * 🧠 Phase 4: AI Chat 감정 조정 - 감정 인식 기반 프롬프트 생성
   */
  private static async buildContextualPrompt(
    message: string,
    context: ChatContext,
    mode: 'general' | 'writing_help' | 'brainstorming' | 'research',
    sessionId?: string,
    userId?: string,
    qualitySettings?: ResponseQualitySettings
  ): Promise<string> {
    // Load user quality settings if userId is provided
    let settings = qualitySettings;
    if (!settings && userId) {
      settings = await AIResponseQualityManager.loadUserSettings(userId);
    }
    if (!settings) {
      settings = AIResponseQualityManager.getDefaultSettings();
    }

    // 🧠 Phase 4: 감정 데이터 수집 및 컨텍스트 확장
    let emotionAwareContext = { ...context };
    
    try {
      // Context Awareness Engine에서 현재 감정 상태 가져오기
      if (!context.currentEmotion) {
        const currentEmotion = contextAwarenessEngine.getCurrentEmotion();
        if (currentEmotion) {
          emotionAwareContext.currentEmotion = currentEmotion;
        }
      }

      // 감정 이력이 없는 경우 생성 (최근 5개)
      if (!context.emotionHistory && emotionAwareContext.currentEmotion) {
        emotionAwareContext.emotionHistory = [emotionAwareContext.currentEmotion];
      }

      // 감정 설정이 없는 경우 기본 설정 적용
      if (!context.emotionConfig) {
        emotionAwareContext.emotionConfig = {
          enableEmotionAdjustment: true,
          sensitivityLevel: 'medium',
          responseStyle: 'adaptive'
        };
      }

      console.log('🧠 [AI_CHAT] 감정 데이터 수집 완료:', {
        hasEmotion: !!emotionAwareContext.currentEmotion,
        sentiment: emotionAwareContext.currentEmotion?.sentiment,
        writingFlow: emotionAwareContext.currentEmotion?.writingFlow,
        config: emotionAwareContext.emotionConfig
      });
    } catch (error) {
      console.warn('🧠 [AI_CHAT] 감정 데이터 수집 실패:', error);
      // 감정 데이터 수집 실패 시에도 기본 AI Chat 기능은 유지
    }

    // Build quality-enhanced system prompt with emotion awareness
    let systemPrompt = AIResponseQualityManager.buildQualityPrompt(settings, emotionAwareContext, mode);
    
    // 감정 기반 프롬프트 모디파이어 추가
    const emotionPromptModifier = this.buildEmotionAwarePrompt(
      emotionAwareContext.currentEmotion,
      emotionAwareContext.emotionConfig
    );
    
    if (emotionPromptModifier) {
      systemPrompt += emotionPromptModifier;
      console.log('🧠 [AI_CHAT] 감정 기반 프롬프트 조정 적용됨');
    }
    
    // Add legacy mode-specific prompts for backward compatibility
    switch (mode) {
      case 'writing_help':
        systemPrompt += '\n\n' + this.buildWritingSupportPrompt();
        break;
      case 'brainstorming':
        systemPrompt += '\n\n' + this.buildBrainstormingPrompt();
        break;
      case 'research':
        systemPrompt += '\n\n' + this.buildResearchPrompt();
        break;
      default:
        systemPrompt += '\n\n' + this.buildGeneralPrompt();
    }

    // Use advanced context manager if session ID is available
    if (sessionId) {
      try {
        const optimizedContext = advancedContextManager.getOptimizedContext(
          sessionId,
          emotionAwareContext.projectId,
          {
            maxContextTokens: 6000, // Leave room for response
            maxHistoryMessages: 10,
            prioritizeRecentMessages: true,
            includeProjectContext: true,
            includeDocumentContext: true
          }
        );

        // Build enhanced contextual prompt
        let enhancedPrompt = systemPrompt + '\n\n';

        // Add conversation history
        if (optimizedContext.conversationHistory.length > 0) {
          enhancedPrompt += '최근 대화 기록:\n';
          optimizedContext.conversationHistory.forEach((msg, index) => {
            const role = msg.role === 'user' ? '사용자' : 'AI';
            enhancedPrompt += `${role}: ${msg.content.slice(0, 200)}${msg.content.length > 200 ? '...' : ''}\n`;
          });
          enhancedPrompt += '\n';
        }

        // Add project context
        if (optimizedContext.projectContext) {
          const project = optimizedContext.projectContext.project;
          enhancedPrompt += `현재 프로젝트 정보:
- 제목: ${project.title}
- 장르: ${project.genre || '알 수 없음'}
- 타입: ${project.project_type || '알 수 없음'}
- 진행률: ${project.current_word_count || 0}/${project.target_word_count || '목표 미설정'}단어

`;

          // Add characters
          if (optimizedContext.projectContext.characters.length > 0) {
            enhancedPrompt += '프로젝트 캐릭터:\n';
            optimizedContext.projectContext.characters.forEach(char => {
              enhancedPrompt += `- ${char.name} (${char.role}): ${char.description?.slice(0, 100) || '설명 없음'}\n`;
              if (char.traits && char.traits.length > 0) {
                enhancedPrompt += `  특징: ${char.traits.join(', ')}\n`;
              }
            });
            enhancedPrompt += '\n';
          }

          // Add locations
          if (optimizedContext.projectContext.locations.length > 0) {
            enhancedPrompt += '프로젝트 장소:\n';
            optimizedContext.projectContext.locations.forEach(loc => {
              enhancedPrompt += `- ${loc.name}: ${loc.description?.slice(0, 100) || '설명 없음'}\n`;
            });
            enhancedPrompt += '\n';
          }
        }

        // Add document context
        if (optimizedContext.documentContext) {
          enhancedPrompt += `현재 편집 중인 문서:
- 문서 ID: ${optimizedContext.documentContext.documentId}
- 단어 수: ${optimizedContext.documentContext.wordCount}
- 마지막 수정: ${optimizedContext.documentContext.lastModified.toLocaleString()}

`;

          if (optimizedContext.documentContext.selectedText) {
            enhancedPrompt += `선택된 텍스트: "${optimizedContext.documentContext.selectedText}"\n\n`;
          }

          // Add recent content context (last 500 characters)
          const recentContent = optimizedContext.documentContext.content.slice(-500);
          if (recentContent) {
            enhancedPrompt += `최근 작성 내용: "${recentContent}"\n\n`;
          }
        }

        // Add current context from the request
        if (emotionAwareContext.activeCharacters.length > 0) {
          enhancedPrompt += '현재 활성 캐릭터:\n';
          emotionAwareContext.activeCharacters.forEach(char => {
            enhancedPrompt += `- ${char.name} (${char.role})\n`;
          });
          enhancedPrompt += '\n';
        }

        if (emotionAwareContext.currentLocation) {
          enhancedPrompt += `현재 장소: ${emotionAwareContext.currentLocation.name}\n\n`;
        }

        if (emotionAwareContext.sceneType) {
          enhancedPrompt += `현재 씬 유형: ${emotionAwareContext.sceneType}\n\n`;
        }

        // 🧠 감정 컨텍스트 정보 추가 (Phase 4)
        if (emotionAwareContext.currentEmotion && emotionAwareContext.emotionConfig?.enableEmotionAdjustment) {
          enhancedPrompt += `📊 작가 감정 상태 분석:
- 현재 감정: ${emotionAwareContext.currentEmotion.sentiment} (강도: ${Math.round(emotionAwareContext.currentEmotion.intensity * 100)}%)
- 글쓰기 흐름: ${emotionAwareContext.currentEmotion.writingFlow}
- 집중 상태: ${emotionAwareContext.currentEmotion.focusState}
- 생산성 점수: ${Math.round(emotionAwareContext.currentEmotion.productivityIndicators.flowScore * 100)}%
- 스트레스 수준: ${Math.round(emotionAwareContext.currentEmotion.stressIndicators.hesitationScore * 100)}%

`;
        }

        enhancedPrompt += `사용자 메시지: ${message}

응답 가이드라인:
- 대화 기록을 참고하여 일관성 있는 응답 제공
- 프로젝트 맥락을 충분히 활용
- 현재 편집 중인 내용과 연관성 고려
- 한국어 창작 특성 고려
- 캐릭터 일관성 유지
- 필요시 실행 가능한 액션 제안

토큰 사용량: 약 ${optimizedContext.totalTokens} 토큰`;

        return enhancedPrompt;

      } catch (error) {
        console.warn('Failed to use advanced context manager, falling back to basic context:', error);
        // Fall through to basic context building
      }
    }

    // Fallback to basic context building
    const project = await this.getProjectInfo(emotionAwareContext.projectId);
    
    const contextualPrompt = `
${systemPrompt}

현재 프로젝트 정보:
- 제목: ${project?.title || '알 수 없음'}
- 장르: ${project?.genre || '알 수 없음'}
- 타입: ${project?.project_type || '알 수 없음'}
- 진행률: ${project?.current_word_count || 0}/${project?.target_word_count || '목표 미설정'}단어

${emotionAwareContext.activeCharacters.length > 0 ? `
활성 캐릭터:
${emotionAwareContext.activeCharacters.map(char => `
- ${char.name} (${char.role}): ${char.description || '설명 없음'}
  특징: ${char.traits?.join(', ') || '없음'}
  말투: ${char.dialogue_style || '없음'}
`).join('')}
` : ''}

${emotionAwareContext.currentLocation ? `
현재 장소: ${emotionAwareContext.currentLocation.name}
- 설명: ${emotionAwareContext.currentLocation.description || '설명 없음'}
- 유형: ${emotionAwareContext.currentLocation.location_type || '알 수 없음'}
` : ''}

${emotionAwareContext.currentDocument ? `
현재 문서: ${emotionAwareContext.currentDocument.title}
- 유형: ${emotionAwareContext.currentDocument.document_type}
- 단어 수: ${emotionAwareContext.currentDocument.word_count || 0}단어
` : ''}

${emotionAwareContext.selectedText ? `
선택된 텍스트: "${emotionAwareContext.selectedText}"
` : ''}

${emotionAwareContext.previousText ? `
이전 텍스트 맥락: "${emotionAwareContext.previousText.slice(-300)}"
` : ''}

${emotionAwareContext.sceneType ? `
현재 씬 유형: ${emotionAwareContext.sceneType}
` : ''}

${emotionAwareContext.currentEmotion && emotionAwareContext.emotionConfig?.enableEmotionAdjustment ? `
📊 작가 감정 상태 분석:
- 현재 감정: ${emotionAwareContext.currentEmotion.sentiment} (강도: ${Math.round(emotionAwareContext.currentEmotion.intensity * 100)}%)
- 글쓰기 흐름: ${emotionAwareContext.currentEmotion.writingFlow}
- 집중 상태: ${emotionAwareContext.currentEmotion.focusState}
- 생산성 점수: ${Math.round(emotionAwareContext.currentEmotion.productivityIndicators.flowScore * 100)}%
- 스트레스 수준: ${Math.round(emotionAwareContext.currentEmotion.stressIndicators.hesitationScore * 100)}%
` : ''}

사용자 메시지: ${message}

응답 가이드라인:
- 구체적이고 실행 가능한 조언 제공
- 프로젝트 맥락을 충분히 활용
- 한국어 창작 특성 고려
- 캐릭터 일관성 유지
- 필요시 실행 가능한 액션 제공
${emotionAwareContext.currentEmotion && emotionAwareContext.emotionConfig?.enableEmotionAdjustment ? 
  '- 작가의 현재 감정 상태에 맞춘 톤과 내용으로 응답' : ''}
`;

    return contextualPrompt;
  }

  /**
   * Gets project information with related data
   */
  private static async getProjectInfo(projectId: string): Promise<Project | null> {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (error) {
      console.error('Failed to get project info:', error);
      return null;
    }

    return data;
  }

  /**
   * Builds writing support mode prompt
   */
  private static buildWritingSupportPrompt(): string {
    return `
당신은 전문 소설 편집자이자 창작 멘토입니다. 작가의 글쓰기를 직접적으로 도와주는 역할을 합니다.

주요 기능:
1. 텍스트 개선 및 수정 제안
2. 문체와 톤 조정
3. 대화의 자연스러움 향상
4. 묘사와 서술 강화
5. 문법 및 표현 개선

응답 시 다음을 포함하세요:
- 구체적인 개선 제안
- 수정된 텍스트 예시
- 개선 이유 설명
- 추가 개선 방향 제시

새로운 캐릭터나 장소를 언급할 때는 다음 형식을 사용하세요:
- 캐릭터: "김철수(주인공, 성실하고 용감한 성격)"
- 장소: "서울대학교(교육기관, 주인공이 다니는 대학)"
`;
  }

  /**
   * Builds brainstorming mode prompt
   */
  private static buildBrainstormingPrompt(): string {
    return `
당신은 창의적인 스토리텔링 파트너입니다. 작가의 아이디어 발전과 플롯 개발을 도와줍니다.

주요 기능:
1. 플롯 아이디어 생성
2. 캐릭터 개발 지원
3. 갈등과 긴장감 조성
4. 세계관 확장
5. 창의적 해결책 제시

응답 시 다음을 포함하세요:
- 다양한 아이디어 옵션 (3-5개)
- 각 아이디어의 장단점
- 스토리 발전 가능성
- 독자 반응 예측

새로운 캐릭터를 제안할 때는 다음 형식을 사용하세요:
- "이영희(조연, 주인공의 친구, 밝고 활발한 성격, '안녕!' 같은 친근한 말투)"

새로운 장소를 제안할 때는 다음 형식을 사용하세요:
- "카페 모모(상업시설, 주인공들이 자주 만나는 아늑한 카페)"
`;
  }

  /**
   * Builds research mode prompt
   */
  private static buildResearchPrompt(): string {
    return `
당신은 창작 연구 전문가입니다. 작가의 설정 검증과 일관성 유지를 도와줍니다.

주요 기능:
1. 설정 일관성 체크
2. 캐릭터 행동 논리성 검증
3. 세계관 설정 확인
4. 시대적 배경 검토
5. 전문 지식 제공

응답 시 다음을 포함하세요:
- 설정의 논리적 타당성
- 잠재적 모순점 지적
- 개선 방안 제시
- 참고 자료 추천
`;
  }

  /**
   * Builds general mode prompt
   */
  private static buildGeneralPrompt(): string {
    return `
당신은 종합적인 창작 어시스턴트입니다. 작가의 모든 창작 활동을 지원합니다.

주요 기능:
1. 글쓰기 전반적 지원
2. 창작 과정 가이드
3. 동기 부여 및 격려
4. 기술적 조언
5. 창작 워크플로우 최적화

응답 시 다음을 포함하세요:
- 상황에 맞는 적절한 조언
- 단계별 실행 방안
- 격려와 동기 부여
- 추가 도움 제안
`;
  }

  /**
   * 🧠 감정 기반 응답 조정을 위한 프롬프트 모디파이어 생성 (Phase 4: AI Chat 감정 조정)
   */
  private static buildEmotionAwarePrompt(emotion?: EmotionMetrics, config?: ChatContext['emotionConfig']): string {
    if (!emotion || !config?.enableEmotionAdjustment) {
      return '';
    }

    const emotionPrompt = `

📊 감정 인식 기반 응답 조정:
현재 작가의 감정 상태: ${this.getEmotionDescription(emotion)}
- 감정: ${emotion.sentiment} (강도: ${Math.round(emotion.intensity * 100)}%)
- 글쓰기 흐름: ${emotion.writingFlow}
- 집중 상태: ${emotion.focusState}
- 작업 모드: ${emotion.writingMode}

응답 스타일 가이드라인:
${this.getResponseStyleGuidelines(emotion, config)}

톤 조정 요구사항:
${this.getToneAdjustmentRequirements(emotion, config)}
`;

    return emotionPrompt;
  }

  /**
   * 감정 상태 설명 생성
   */
  private static getEmotionDescription(emotion: EmotionMetrics): string {
    const stressLevel = emotion.stressIndicators.hesitationScore;
    const flowLevel = emotion.productivityIndicators.flowScore;
    
    if (stressLevel > 0.7) {
      return "높은 스트레스 상태 - 작가가 어려움을 겪고 있음";
    } else if (flowLevel > 0.8) {
      return "최적의 창작 흐름 상태 - 집중력과 영감이 높음";
    } else if (emotion.sentiment === 'negative' && emotion.intensity > 0.6) {
      return "부정적 감정 상태 - 격려와 지지가 필요함";
    } else if (emotion.sentiment === 'positive' && emotion.intensity > 0.7) {
      return "긍정적 에너지 상태 - 창의적 도전이 가능함";
    } else {
      return "안정적인 작업 상태 - 균형잡힌 지원이 적절함";
    }
  }

  /**
   * 응답 스타일 가이드라인 생성
   */
  private static getResponseStyleGuidelines(emotion: EmotionMetrics, config: ChatContext['emotionConfig']): string {
    const { responseStyle, sensitivityLevel } = config;
    const intensityMultiplier = sensitivityLevel === 'high' ? 1.2 : sensitivityLevel === 'low' ? 0.8 : 1.0;
    
    let guidelines = '';

    // 감정별 기본 가이드라인
    switch (emotion.sentiment) {
      case 'negative':
        if (emotion.intensity * intensityMultiplier > 0.6) {
          guidelines += "- 공감적이고 지지적인 톤 사용\n";
          guidelines += "- 점진적이고 실현 가능한 제안 제공\n";
          guidelines += "- 작가의 노력을 인정하고 격려\n";
        }
        break;
      
      case 'positive':
        if (emotion.intensity * intensityMultiplier > 0.7) {
          guidelines += "- 에너지 있고 활발한 톤 매칭\n";
          guidelines += "- 창의적 도전과 확장 제안\n";
          guidelines += "- 현재 흐름을 최대한 활용하도록 안내\n";
        }
        break;
        
      case 'neutral':
        guidelines += "- 균형잡힌 전문적 톤 유지\n";
        guidelines += "- 명확하고 체계적인 조언 제공\n";
        break;
    }

    // 글쓰기 흐름별 추가 가이드라인
    if (emotion.writingFlow === 'blocked') {
      guidelines += "- 창작 블록 극복을 위한 구체적 방법 제시\n";
      guidelines += "- 압박감을 줄이는 대안적 접근법 제안\n";
    } else if (emotion.writingFlow === 'inspired') {
      guidelines += "- 영감을 구체화할 수 있는 방향 제시\n";
      guidelines += "- 창의적 흐름을 지속하는 방법 안내\n";
    }

    // 스트레스 수준별 조정
    if (emotion.stressIndicators.hesitationScore > 0.7) {
      guidelines += "- 단순하고 명확한 단계 제공\n";
      guidelines += "- 부담을 줄이는 소형 목표 설정\n";
    }

    return guidelines || "- 상황에 맞는 균형잡힌 응답 제공";
  }

  /**
   * 톤 조정 요구사항 생성
   */
  private static getToneAdjustmentRequirements(emotion: EmotionMetrics, config: ChatContext['emotionConfig']): string {
    const requirements = [];

    // 응답 스타일별 톤 조정
    if (config.responseStyle === 'empathetic') {
      requirements.push("공감적 이해와 정서적 지지를 우선시");
      if (emotion.sentiment === 'negative') {
        requirements.push("위로와 격려의 언어 사용");
      }
    } else if (config.responseStyle === 'professional') {
      requirements.push("객관적이고 전문적인 조언 중심");
      requirements.push("감정을 인정하되 실용적 해결책 제시");
    } else { // adaptive
      if (emotion.productivityIndicators.flowScore > 0.8) {
        requirements.push("창의적 에너지를 유지하는 활발한 톤");
      } else if (emotion.stressIndicators.hesitationScore > 0.6) {
        requirements.push("안정감을 주는 차분하고 지지적인 톤");
      } else {
        requirements.push("현재 상태에 맞는 적응적 톤 조절");
      }
    }

    // 집중 상태별 추가 요구사항
    if (emotion.focusState === 'overwhelmed') {
      requirements.push("정보 과부하를 피하고 핵심만 간결하게");
    } else if (emotion.focusState === 'distracted') {
      requirements.push("주의를 집중시키는 명확하고 구체적인 언어");
    }

    return requirements.length > 0 ? requirements.map(req => `- ${req}`).join('\n') : "- 현재 감정 상태에 자연스럽게 맞춤";
  }

  /**
   * Calls Claude API with streaming support
   */
  private static async callClaudeAPIStreaming(prompt: string): Promise<Response> {
    // Check for API key in environment variables
    const apiKey = typeof window !== 'undefined' 
      ? import.meta.env.VITE_ANTHROPIC_API_KEY 
      : process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey) {
      throw new Error('Anthropic API key not configured. Please set ANTHROPIC_API_KEY environment variable.');
    }

    const response = await fetch(`${this.API_BASE_URL}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.MODEL,
        max_tokens: this.MAX_TOKENS,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(`Claude API error: ${response.status} - ${errorData.error?.message || response.statusText}`) as any;
      error.status = response.status;
      error.response = response;
      error.errorData = errorData;
      throw error;
    }

    return response;
  }

  /**
   * Calls Claude API with streaming support and enhanced error handling
   */
  private static async callClaudeAPIStreamingWithRetry(
    prompt: string, 
    sessionId: string,
    controller?: AbortController
  ): Promise<Response> {
    const { getNetworkErrorHandler } = await import('./network-error-handler');
    const { getAIChatErrorHandler } = await import('./ai-chat-error-handler');
    
    const networkHandler = getNetworkErrorHandler();
    const errorHandler = getAIChatErrorHandler();
    
    // Create abort controller if not provided
    if (!controller) {
      controller = new AbortController();
    }
    
    // Register stream for cancellation
    errorHandler.registerStream(sessionId, controller);
    
    // Set timeout
    const timeoutId = setTimeout(() => {
      controller!.abort();
    }, 60000); // 60 second timeout
    
    try {
      const response = await networkHandler.retryWithBackoff(
        async () => {
          const apiKey = typeof window !== 'undefined' 
            ? import.meta.env.VITE_ANTHROPIC_API_KEY 
            : process.env.ANTHROPIC_API_KEY;
          
          if (!apiKey) {
            throw new Error('Anthropic API key not configured. Please set ANTHROPIC_API_KEY environment variable.');
          }

          const fetchResponse = await fetch(`${this.API_BASE_URL}/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
              model: this.MODEL,
              max_tokens: this.MAX_TOKENS,
              messages: [
                {
                  role: 'user',
                  content: prompt,
                },
              ],
              stream: true,
            }),
            signal: controller!.signal
          });

          if (!fetchResponse.ok) {
            const errorData = await fetchResponse.json().catch(() => ({}));
            const error = new Error(`Claude API error: ${fetchResponse.status} - ${errorData.error?.message || fetchResponse.statusText}`) as any;
            error.status = fetchResponse.status;
            error.response = fetchResponse;
            error.errorData = errorData;
            
            // Add retry-after header for rate limiting
            if (fetchResponse.status === 429) {
              error.headers = fetchResponse.headers;
            }
            
            throw error;
          }

          return fetchResponse;
        },
        {
          maxRetries: 3,
          baseDelay: 1000,
          maxDelay: 30000,
          backoffFactor: 2,
          retryCondition: (error: Error) => {
            // Retry on network errors
            if (error.message.includes('Failed to fetch') || 
                error.message.includes('NetworkError') ||
                error.name === 'NetworkError') {
              return true;
            }
            
            // Retry on timeout
            if (error.name === 'AbortError' && !controller!.signal.aborted) {
              return true;
            }
            
            // Retry on server errors and rate limits
            if ('status' in error) {
              const status = (error as any).status;
              return status >= 500 || status === 429 || status === 408;
            }
            
            return false;
          },
          onRetry: (attempt: number, error: Error) => {
            console.warn(`Claude API retry attempt ${attempt}:`, error.message);
          }
        }
      );
      
      clearTimeout(timeoutId);
      return response;
      
    } catch (error) {
      clearTimeout(timeoutId);
      errorHandler.cancelStream(sessionId);
      throw error;
    }
  }

  /**
   * Processes streaming response from Claude API with cancellation and enhanced error handling
   */
  private static async* processStreamingResponseWithCancellation(
    response: Response,
    startTime: number,
    context: ChatContext,
    userId?: string,
    prompt?: string,
    abortController?: AbortController
  ): AsyncGenerator<StreamingResponse> {
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body reader available');
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let fullContent = '';
    let actualTokenUsage: TokenUsage | null = null;
    let lastChunkTime = Date.now();
    const chunkTimeout = 30000; // 30 seconds timeout between chunks

    try {
      while (true) {
        // Check for cancellation
        if (abortController?.signal.aborted) {
          break;
        }

        // Set up timeout for chunk reading
        const chunkPromise = reader.read();
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error('Streaming timeout: No data received for 30 seconds'));
          }, chunkTimeout);
        });

        let result;
        try {
          result = await Promise.race([chunkPromise, timeoutPromise]);
        } catch (error) {
          // Handle timeout or other errors
          if (error instanceof Error && error.message.includes('timeout')) {
            // If we have partial content, yield it as incomplete
            if (fullContent) {
              yield {
                content: fullContent + '\n\n⚠️ 연결이 중단되었습니다. 응답이 완전하지 않을 수 있습니다.',
                isComplete: true,
                actions: [{
                  type: 'regenerate',
                  label: '다시 시도',
                  description: '연결이 중단된 메시지를 다시 생성합니다',
                  payload: { retry: true }
                }],
                metadata: {
                  tokensUsed: this.estimateTokens(fullContent),
                  inputTokens: this.estimateTokens(prompt || ''),
                  outputTokens: this.estimateTokens(fullContent),
                  processingTime: Date.now() - startTime,
                  confidence: 0.5,
                  cost: 0
                }
              };
              return;
            }
          }
          throw error;
        }

        const { done, value } = result;
        lastChunkTime = Date.now();
        
        if (done) {
          // If we reach the end without a [DONE] marker, finalize the response
          if (fullContent && !abortController?.signal.aborted) {
            const processingTime = Date.now() - startTime;
            const actions = this.generateActions(fullContent, context);
            const tokenUsage = actualTokenUsage || this.estimateTokenUsage(prompt || '', fullContent);
            
            // Record actual usage if userId is provided
            if (userId && actualTokenUsage) {
              await this.recordActualUsage(userId, actualTokenUsage, 'ai_chat');
            }
            
            yield {
              content: fullContent,
              isComplete: true,
              actions,
              metadata: {
                tokensUsed: tokenUsage.total_tokens,
                inputTokens: tokenUsage.input_tokens,
                outputTokens: tokenUsage.output_tokens,
                processingTime,
                confidence: 0.9,
                cost: tokenUsage.cost_usd
              }
            };
          }
          break;
        }

        try {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            // Check for cancellation before processing each line
            if (abortController?.signal.aborted) {
              return;
            }

            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                if (!abortController?.signal.aborted) {
                  const processingTime = Date.now() - startTime;
                  const actions = this.generateActions(fullContent, context);
                  const tokenUsage = actualTokenUsage || this.estimateTokenUsage(prompt || '', fullContent);
                  
                  // Record actual usage if userId is provided
                  if (userId && actualTokenUsage) {
                    await this.recordActualUsage(userId, actualTokenUsage, 'ai_chat');
                  }
                  
                  yield {
                    content: fullContent,
                    isComplete: true,
                    actions,
                    metadata: {
                      tokensUsed: tokenUsage.total_tokens,
                      inputTokens: tokenUsage.input_tokens,
                      outputTokens: tokenUsage.output_tokens,
                      processingTime,
                      confidence: 0.9,
                      cost: tokenUsage.cost_usd
                    }
                  };
                }
                return;
              }

              try {
                const parsed = JSON.parse(data);
                
                if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                  fullContent += parsed.delta.text;
                  
                  // Only yield if not cancelled
                  if (!abortController?.signal.aborted) {
                    yield {
                      content: fullContent,
                      isComplete: false
                    };
                  }
                } else if (parsed.type === 'message_delta' && parsed.usage) {
                  // Extract actual token usage from Claude API response
                  actualTokenUsage = this.parseTokenUsage(parsed.usage);
                } else if (parsed.type === 'error') {
                  // Handle streaming errors
                  const error = new Error(`Streaming error: ${parsed.error?.message || 'Unknown streaming error'}`) as any;
                  error.type = 'streaming';
                  error.errorData = parsed.error;
                  throw error;
                }
              } catch (parseError) {
                // Skip invalid JSON lines, but log for debugging
                if (parseError instanceof SyntaxError) {
                  console.debug('Skipping invalid JSON line:', data);
                  continue;
                } else {
                  throw parseError;
                }
              }
            }
          }
        } catch (decodeError) {
          // Handle text decoding errors
          console.warn('Text decoding error:', decodeError);
          
          // Try to recover by skipping the problematic chunk
          buffer = '';
          continue;
        }
      }
    } catch (streamError) {
      // Handle streaming errors
      console.error('Streaming error:', streamError);
      
      // Check if it's a cancellation
      if (abortController?.signal.aborted) {
        return;
      }
      
      // If we have partial content, yield it with error indication
      if (fullContent) {
        yield {
          content: fullContent + '\n\n⚠️ 스트리밍 중 오류가 발생했습니다. 응답이 불완전할 수 있습니다.',
          isComplete: true,
          actions: [{
            type: 'regenerate',
            label: '다시 시도',
            description: '스트리밍 오류로 인해 중단된 메시지를 다시 생성합니다',
            payload: { retry: true }
          }],
          metadata: {
            tokensUsed: this.estimateTokens(fullContent),
            inputTokens: this.estimateTokens(prompt || ''),
            outputTokens: this.estimateTokens(fullContent),
            processingTime: Date.now() - startTime,
            confidence: 0.6,
            cost: 0
          }
        };
        return;
      }
      
      // Re-throw if no partial content to preserve
      throw streamError;
    } finally {
      try {
        reader.releaseLock();
      } catch (releaseError) {
        console.warn('Failed to release reader lock:', releaseError);
      }
    }
  }

  /**
   * Processes streaming response from Claude API with enhanced error handling (legacy method)
   */
  private static async* processStreamingResponse(
    response: Response,
    startTime: number,
    context: ChatContext,
    userId?: string,
    prompt?: string
  ): AsyncGenerator<StreamingResponse> {
    return this.processStreamingResponseWithCancellation(response, startTime, context, userId, prompt);
  }
}