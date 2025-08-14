/**
 * Graceful Degradation System
 * Handles external API failures by providing fallback functionality
 */

export interface ServiceError {
  type: 'API_ERROR' | 'NETWORK_ERROR' | 'AUTH_ERROR' | 'RATE_LIMIT_ERROR' | 'CONFIG_ERROR';
  service: 'supabase' | 'anthropic' | 'google_oauth' | 'lemon_squeezy' | 'sentry' | 'vercel';
  message: string;
  originalError?: Error;
  retryable: boolean;
}

export interface FallbackStrategy {
  detect: (error: Error) => boolean;
  fallback: () => Promise<any>;
  recovery?: () => Promise<void>;
  userMessage: string;
}

export interface GracefulDegradationOptions {
  enableOfflineMode: boolean;
  enableMockServices: boolean;
  enableLocalStorage: boolean;
  showUserNotifications: boolean;
  retryAttempts: number;
  retryDelay: number;
}

export class GracefulDegradationService {
  private static fallbackStrategies: Map<string, FallbackStrategy> = new Map();
  private static options: GracefulDegradationOptions = {
    enableOfflineMode: true,
    enableMockServices: true,
    enableLocalStorage: true,
    showUserNotifications: true,
    retryAttempts: 3,
    retryDelay: 1000
  };

  static initialize(options?: Partial<GracefulDegradationOptions>) {
    if (options) {
      this.options = { ...this.options, ...options };
    }
    this.setupFallbackStrategies();
  }

  private static setupFallbackStrategies() {
    // Supabase connection failure
    this.fallbackStrategies.set('supabase_failure', {
      detect: (error) => 
        error.message.includes('supabase') || 
        error.message.includes('Failed to fetch') ||
        error.message.includes('NetworkError'),
      fallback: async () => {
        console.warn('Supabase connection failed, switching to local storage');
        const { LocalStorageManager } = await import('./local-storage-manager');
        return new LocalStorageManager();
      },
      recovery: async () => {
        // Attempt to reconnect every 30 seconds
        setInterval(this.attemptSupabaseRecovery, 30000);
      },
      userMessage: '데이터베이스 연결에 문제가 있어 로컬 저장소를 사용합니다. 작업 내용은 안전하게 보관됩니다.'
    });

    // Anthropic API failure
    this.fallbackStrategies.set('anthropic_failure', {
      detect: (error) => 
        error.message.includes('anthropic') ||
        error.message.includes('Claude API') ||
        error.message.includes('API key not configured'),
      fallback: async () => {
        console.warn('Anthropic API failed, switching to mock AI service');
        const { MockAIService } = await import('./mock-ai-service');
        return new MockAIService();
      },
      recovery: async () => {
        // Check API status every 60 seconds
        setInterval(this.attemptAnthropicRecovery, 60000);
      },
      userMessage: 'AI 서비스에 일시적인 문제가 있어 목업 모드로 전환합니다. 기본 기능은 계속 사용할 수 있습니다.'
    });

    // Google OAuth failure
    this.fallbackStrategies.set('google_oauth_failure', {
      detect: (error) => 
        error.message.includes('google') ||
        error.message.includes('oauth') ||
        error.message.includes('authentication'),
      fallback: async () => {
        console.warn('Google OAuth failed, using email/password authentication only');
        return { authMethod: 'email_only' };
      },
      userMessage: '소셜 로그인에 문제가 있어 이메일 로그인만 사용 가능합니다.'
    });

    // Network connectivity failure
    this.fallbackStrategies.set('network_failure', {
      detect: (error) => 
        error.message.includes('NetworkError') ||
        error.message.includes('Failed to fetch') ||
        !navigator.onLine,
      fallback: async () => {
        console.warn('Network connection lost, enabling offline mode');
        const { OfflineStorageManager } = await import('./offline-storage');
        return new OfflineStorageManager();
      },
      recovery: async () => {
        // Listen for network recovery
        window.addEventListener('online', this.handleNetworkRecovery);
      },
      userMessage: '인터넷 연결이 끊어져 오프라인 모드로 전환합니다. 연결이 복구되면 자동으로 동기화됩니다.'
    });
  }

  /**
   * Handle service errors with graceful degradation
   */
  static async handleServiceError(error: Error, serviceName: string): Promise<{
    fallbackService?: any;
    userMessage: string;
    shouldRetry: boolean;
  }> {
    console.error(`Service error in ${serviceName}:`, error);

    // Try to find appropriate fallback strategy
    for (const [strategyName, strategy] of this.fallbackStrategies) {
      if (strategy.detect(error)) {
        try {
          const fallbackService = await strategy.fallback();
          
          // Start recovery process if available
          if (strategy.recovery) {
            strategy.recovery();
          }

          // Show user notification if enabled
          if (this.options.showUserNotifications) {
            this.showUserNotification(strategy.userMessage, 'warning');
          }

          return {
            fallbackService,
            userMessage: strategy.userMessage,
            shouldRetry: false
          };
        } catch (fallbackError) {
          console.error(`Fallback strategy ${strategyName} failed:`, fallbackError);
        }
      }
    }

    // No specific strategy found, use generic fallback
    return this.handleGenericError(error, serviceName);
  }

  /**
   * Handle generic errors when no specific strategy is found
   */
  private static handleGenericError(error: Error, serviceName: string): {
    fallbackService?: any;
    userMessage: string;
    shouldRetry: boolean;
  } {
    const isRetryable = this.isRetryableError(error);
    
    return {
      userMessage: `${serviceName} 서비스에 일시적인 문제가 발생했습니다. ${isRetryable ? '잠시 후 다시 시도해주세요.' : '기본 기능은 계속 사용할 수 있습니다.'}`,
      shouldRetry: isRetryable
    };
  }

  /**
   * Check if an error is retryable
   */
  private static isRetryableError(error: Error): boolean {
    const retryablePatterns = [
      'timeout',
      'network',
      'connection',
      'rate limit',
      '429',
      '500',
      '502',
      '503',
      '504'
    ];

    return retryablePatterns.some(pattern => 
      error.message.toLowerCase().includes(pattern)
    );
  }

  /**
   * Retry operation with exponential backoff
   */
  static async retryOperation<T>(
    operation: () => Promise<T>,
    maxAttempts: number = this.options.retryAttempts,
    baseDelay: number = this.options.retryDelay
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === maxAttempts || !this.isRetryableError(lastError)) {
          throw lastError;
        }

        // Exponential backoff with jitter
        const delay = baseDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  /**
   * Check service health and switch to fallback if needed
   */
  static async checkServiceHealth(serviceName: string): Promise<{
    isHealthy: boolean;
    fallbackService?: any;
    message: string;
  }> {
    try {
      switch (serviceName) {
        case 'supabase':
          return await this.checkSupabaseHealth();
        case 'anthropic':
          return await this.checkAnthropicHealth();
        case 'google_oauth':
          return await this.checkGoogleOAuthHealth();
        default:
          return {
            isHealthy: true,
            message: 'Service health check not implemented'
          };
      }
    } catch (error) {
      return await this.handleServiceError(error as Error, serviceName);
    }
  }

  /**
   * Check Supabase connection health
   */
  private static async checkSupabaseHealth(): Promise<{
    isHealthy: boolean;
    fallbackService?: any;
    message: string;
  }> {
    try {
      const { supabase } = await import('./supabase');
      const { data, error } = await supabase.from('profiles').select('id').limit(1);
      
      if (error) throw error;
      
      return {
        isHealthy: true,
        message: 'Supabase connection healthy'
      };
    } catch (error) {
      const fallbackResult = await this.handleServiceError(error as Error, 'supabase');
      return {
        isHealthy: false,
        fallbackService: fallbackResult.fallbackService,
        message: fallbackResult.userMessage
      };
    }
  }

  /**
   * Check Anthropic API health
   */
  private static async checkAnthropicHealth(): Promise<{
    isHealthy: boolean;
    fallbackService?: any;
    message: string;
  }> {
    try {
      const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
      
      if (!apiKey || apiKey === 'your_anthropic_api_key') {
        throw new Error('API key not configured');
      }

      // Simple health check - just verify the key format
      if (!apiKey.startsWith('sk-ant-')) {
        throw new Error('Invalid API key format');
      }

      return {
        isHealthy: true,
        message: 'Anthropic API key configured'
      };
    } catch (error) {
      const fallbackResult = await this.handleServiceError(error as Error, 'anthropic');
      return {
        isHealthy: false,
        fallbackService: fallbackResult.fallbackService,
        message: fallbackResult.userMessage
      };
    }
  }

  /**
   * Check Google OAuth health
   */
  private static async checkGoogleOAuthHealth(): Promise<{
    isHealthy: boolean;
    fallbackService?: any;
    message: string;
  }> {
    try {
      const clientId = import.meta.env.GOOGLE_CLIENT_ID;
      
      if (!clientId || clientId === 'your_google_client_id') {
        throw new Error('Google OAuth not configured');
      }

      return {
        isHealthy: true,
        message: 'Google OAuth configured'
      };
    } catch (error) {
      const fallbackResult = await this.handleServiceError(error as Error, 'google_oauth');
      return {
        isHealthy: false,
        fallbackService: fallbackResult.fallbackService,
        message: fallbackResult.userMessage
      };
    }
  }

  /**
   * Show user notification
   */
  private static showUserNotification(message: string, type: 'info' | 'warning' | 'error' = 'info') {
    // Only show notifications in browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      console.log(`[${type.toUpperCase()}] ${message}`);
      return;
    }

    // Create a simple toast notification
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 max-w-sm ${
      type === 'error' ? 'bg-red-500 text-white' :
      type === 'warning' ? 'bg-yellow-500 text-black' :
      'bg-blue-500 text-white'
    }`;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  /**
   * Recovery attempt methods
   */
  private static async attemptSupabaseRecovery() {
    try {
      const healthCheck = await this.checkSupabaseHealth();
      if (healthCheck.isHealthy) {
        console.log('Supabase connection recovered');
        this.showUserNotification('데이터베이스 연결이 복구되었습니다.', 'info');
        // Trigger data sync if needed
        window.dispatchEvent(new CustomEvent('supabase-recovered'));
      }
    } catch (error) {
      console.log('Supabase recovery attempt failed:', error);
    }
  }

  private static async attemptAnthropicRecovery() {
    try {
      const healthCheck = await this.checkAnthropicHealth();
      if (healthCheck.isHealthy) {
        console.log('Anthropic API connection recovered');
        this.showUserNotification('AI 서비스가 복구되었습니다.', 'info');
        window.dispatchEvent(new CustomEvent('anthropic-recovered'));
      }
    } catch (error) {
      console.log('Anthropic recovery attempt failed:', error);
    }
  }

  private static handleNetworkRecovery() {
    console.log('Network connection recovered');
    this.showUserNotification('인터넷 연결이 복구되었습니다. 데이터를 동기화합니다.', 'info');
    window.dispatchEvent(new CustomEvent('network-recovered'));
  }

  /**
   * Generate mock AI response for fallback
   */
  static async* generateMockResponse(
    message: string,
    context: any,
    mode: string,
    options: {
      responseTime?: number;
      confidence?: number;
      includeActions?: boolean;
      personalizeToContext?: boolean;
    } = {}
  ): AsyncGenerator<any> {
    const {
      responseTime = 1000,
      confidence = 0.8,
      includeActions = true,
      personalizeToContext = true
    } = options;

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, responseTime));

    let mockResponse = '';

    // Generate contextual response based on mode
    switch (mode) {
      case 'writing_help':
        mockResponse = this.generateWritingHelpResponse(message, context, personalizeToContext);
        break;
      case 'brainstorming':
        mockResponse = this.generateBrainstormingResponse(message, context, personalizeToContext);
        break;
      case 'research':
        mockResponse = this.generateResearchResponse(message, context, personalizeToContext);
        break;
      default:
        mockResponse = this.generateGeneralResponse(message, context, personalizeToContext);
    }

    // Add fallback notice
    mockResponse += '\n\n💡 현재 목업 모드로 실행 중입니다. 실제 AI 서비스 연결 시 더 정확한 응답을 받을 수 있습니다.';

    // Simulate streaming
    const words = mockResponse.split(' ');
    let currentContent = '';

    for (let i = 0; i < words.length; i++) {
      currentContent += (i > 0 ? ' ' : '') + words[i];
      
      yield {
        content: currentContent,
        isComplete: false
      };

      await new Promise(resolve => setTimeout(resolve, 30));
    }

    // Final response with metadata
    yield {
      content: mockResponse,
      isComplete: true,
      actions: includeActions ? this.generateMockActions(context) : [],
      metadata: {
        tokensUsed: Math.floor(mockResponse.length / 4),
        processingTime: responseTime,
        confidence,
        source: 'mock',
        cost: 0
      }
    };
  }

  private static generateWritingHelpResponse(message: string, context: any, personalize: boolean): string {
    const responses = [
      '선택하신 텍스트를 더 생동감 있게 만들어보겠습니다.',
      '이 부분의 문체를 개선해보는 것은 어떨까요?',
      '캐릭터의 감정을 더 구체적으로 표현해보시면 좋겠습니다.',
      '대화 부분을 더 자연스럽게 다듬어보겠습니다.'
    ];

    let response = responses[Math.floor(Math.random() * responses.length)];

    if (personalize && context?.selectedText) {
      response += `\n\n선택하신 텍스트: "${context.selectedText.slice(0, 100)}..."\n\n`;
      response += '이 부분을 다음과 같이 개선해보는 것은 어떨까요?\n\n';
      response += '• 더 구체적인 감각적 묘사 추가\n';
      response += '• 캐릭터의 내적 갈등 강화\n';
      response += '• 리듬감 있는 문장 구성';
    }

    return response;
  }

  private static generateBrainstormingResponse(message: string, context: any, personalize: boolean): string {
    const ideas = [
      '예상치 못한 반전을 추가해보는 것은 어떨까요?',
      '새로운 캐릭터를 도입하여 갈등을 심화시켜보세요.',
      '배경 설정을 활용한 독특한 상황을 만들어보겠습니다.',
      '시간대를 바꿔서 새로운 관점을 제시해보세요.'
    ];

    let response = '창의적인 아이디어를 제안해드리겠습니다!\n\n';
    
    // Add 3 random ideas
    const selectedIdeas = ideas.sort(() => 0.5 - Math.random()).slice(0, 3);
    selectedIdeas.forEach((idea, index) => {
      response += `${index + 1}. ${idea}\n`;
    });

    if (personalize && context?.activeCharacters?.length > 0) {
      response += `\n현재 활성 캐릭터들(${context.activeCharacters.map((c: any) => c.name).join(', ')})을 활용한 추가 아이디어도 고려해보세요.`;
    }

    return response;
  }

  private static generateResearchResponse(message: string, context: any, personalize: boolean): string {
    const responses = [
      '설정의 일관성을 확인해보겠습니다.',
      '캐릭터들의 행동 패턴을 분석해보겠습니다.',
      '시간대와 장소 설정을 검토해보겠습니다.',
      '세계관의 규칙을 점검해보겠습니다.'
    ];

    let response = responses[Math.floor(Math.random() * responses.length)];

    if (personalize && context?.activeCharacters?.length > 0) {
      response += '\n\n현재 캐릭터 일관성 분석:\n';
      context.activeCharacters.forEach((char: any) => {
        response += `• ${char.name}: ${char.role} 역할이 일관되게 유지되고 있습니다.\n`;
      });
    }

    return response;
  }

  private static generateGeneralResponse(message: string, context: any, personalize: boolean): string {
    const responses = [
      '안녕하세요! 어떤 도움이 필요하신가요?',
      '프로젝트 작업에 도움을 드리겠습니다.',
      '구체적인 질문을 해주시면 더 정확한 답변을 드릴 수 있습니다.',
      '창작 과정에서 궁금한 점이 있으시면 언제든 물어보세요.'
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  }

  private static generateMockActions(context: any): any[] {
    const actions = [];

    if (context?.selectedText) {
      actions.push({
        type: 'replace_selection',
        label: '텍스트 개선',
        description: '선택된 텍스트를 개선된 버전으로 교체',
        payload: { improvedText: '개선된 텍스트 예시...' }
      });
    }

    actions.push({
      type: 'insert_text',
      label: '제안 삽입',
      description: '커서 위치에 제안 텍스트 삽입',
      payload: { text: '제안 텍스트...' }
    });

    return actions;
  }
}

// Initialize the service
GracefulDegradationService.initialize();