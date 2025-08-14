/**
 * Enhanced error handling and recovery system for AI Chat
 * Provides automatic retry, graceful degradation, and user-friendly error messages
 */

import { getNetworkErrorHandler, type RetryOptions } from './network-error-handler';
import { getOfflineRecoveryManager } from './offline-recovery';
import type { ChatContext, StreamingResponse } from './ai-chat-service';

interface ChatErrorContext {
  sessionId: string;
  message: string;
  context: ChatContext;
  mode: 'general' | 'writing_help' | 'brainstorming' | 'research';
  userId?: string;
  attemptNumber: number;
  originalError: Error;
}

interface ErrorRecoveryOptions {
  enableRetry?: boolean;
  enableOfflineStorage?: boolean;
  enableGracefulDegradation?: boolean;
  maxRetries?: number;
  userFriendlyMessages?: boolean;
}

interface ChatErrorInfo {
  type: 'network' | 'api' | 'rate_limit' | 'timeout' | 'streaming' | 'unknown';
  severity: 'low' | 'medium' | 'high' | 'critical';
  recoverable: boolean;
  userMessage: string;
  technicalMessage: string;
  suggestedActions: string[];
  retryable: boolean;
}

class AIChatErrorHandler {
  private networkHandler = getNetworkErrorHandler();
  private offlineManager = getOfflineRecoveryManager();
  private activeStreams = new Map<string, AbortController>();
  private errorHistory = new Map<string, ChatErrorInfo[]>();
  private connectionMonitors = new Map<string, () => void>();
  private maxErrorHistory = 10;

  /**
   * Enhanced error handling for AI chat operations
   */
  handleChatError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions = {}
  ): AsyncGenerator<StreamingResponse> {
    const {
      enableRetry = true,
      enableOfflineStorage = true,
      enableGracefulDegradation = true,
      maxRetries = 3,
      userFriendlyMessages = true
    } = options;

    // Analyze the error
    const errorInfo = this.analyzeError(error, context);
    
    // Record error in history
    this.recordError(context.sessionId, errorInfo);

    // Log error for monitoring
    this.logError(error, context, errorInfo);

    // Handle different error types
    switch (errorInfo.type) {
      case 'network':
        return this.handleNetworkError(error, context, options, errorInfo);
      
      case 'api':
        return this.handleAPIError(error, context, options, errorInfo);
      
      case 'rate_limit':
        return this.handleRateLimitError(error, context, options, errorInfo);
      
      case 'timeout':
        return this.handleTimeoutError(error, context, options, errorInfo);
      
      case 'streaming':
        return this.handleStreamingError(error, context, options, errorInfo);
      
      default:
        return this.handleUnknownError(error, context, options, errorInfo);
    }
  }

  /**
   * Analyze error to determine type and recovery strategy
   */
  private analyzeError(error: Error, context: ChatErrorContext): ChatErrorInfo {
    // Import error messages dynamically to avoid circular dependencies
    let getErrorMessage: any, isRetryableError: any;
    try {
      const errorMessages = require('./ai-chat-error-messages');
      getErrorMessage = errorMessages.getErrorMessage;
      isRetryableError = errorMessages.isRetryableError;
    } catch (importError) {
      // Fallback to basic error handling if import fails
      getErrorMessage = () => ({
        message: '예상치 못한 오류가 발생했습니다.',
        actions: ['다시 시도해주세요'],
        severity: 'error'
      });
      isRetryableError = () => true;
    }
    
    // Check if we're offline
    const networkStatus = this.networkHandler.getNetworkStatus();
    if (!networkStatus.isOnline) {
      const config = getErrorMessage('network_offline', 'ko');
      return {
        type: 'network',
        severity: config.severity as any,
        recoverable: true,
        userMessage: config.message,
        technicalMessage: `Network offline: ${error.message}`,
        suggestedActions: config.actions,
        retryable: false // Don't retry offline, queue instead
      };
    }

    // Network errors
    if (error.message.includes('Failed to fetch') || 
        error.message.includes('NetworkError') ||
        error.name === 'NetworkError') {
      
      // Check if it's a timeout
      if (error.message.includes('timeout')) {
        const config = getErrorMessage('network_timeout', 'ko');
        return {
          type: 'timeout',
          severity: config.severity as any,
          recoverable: true,
          userMessage: config.message,
          technicalMessage: `Network timeout: ${error.message}`,
          suggestedActions: config.actions,
          retryable: isRetryableError('network_timeout')
        };
      }
      
      // Check network quality
      const isSlowConnection = networkStatus.effectiveType === 'slow-2g' || 
                              networkStatus.effectiveType === '2g' ||
                              (networkStatus.downlink && networkStatus.downlink < 1);
      
      const errorType = isSlowConnection ? 'network_slow' : 'network_timeout';
      const config = getErrorMessage(errorType, 'ko');
      
      return {
        type: 'network',
        severity: config.severity as any,
        recoverable: true,
        userMessage: config.message,
        technicalMessage: `Network error: ${error.message}`,
        suggestedActions: config.actions,
        retryable: isRetryableError(errorType)
      };
    }

    // API errors (HTTP status codes)
    if ('status' in error) {
      const status = (error as any).status;
      
      if (status === 429) {
        const config = getErrorMessage('api_rate_limit', 'ko');
        return {
          type: 'rate_limit',
          severity: config.severity as any,
          recoverable: true,
          userMessage: config.message,
          technicalMessage: `Rate limit exceeded: ${error.message}`,
          suggestedActions: config.actions,
          retryable: isRetryableError('api_rate_limit')
        };
      }

      if (status >= 500) {
        const config = getErrorMessage('api_server_error', 'ko');
        return {
          type: 'api',
          severity: config.severity as any,
          recoverable: true,
          userMessage: config.message,
          technicalMessage: `Server error ${status}: ${error.message}`,
          suggestedActions: config.actions,
          retryable: isRetryableError('api_server_error')
        };
      }

      if (status === 401 || status === 403) {
        const config = getErrorMessage('api_authentication', 'ko');
        return {
          type: 'api',
          severity: config.severity as any,
          recoverable: false,
          userMessage: config.message,
          technicalMessage: `Authentication error ${status}: ${error.message}`,
          suggestedActions: config.actions,
          retryable: isRetryableError('api_authentication')
        };
      }
    }

    // Timeout errors
    if (error.message.includes('timeout') || 
        error.message.includes('Request timeout') ||
        error.message.includes('Streaming timeout') ||
        error.name === 'TimeoutError') {
      
      const errorType = error.message.includes('Streaming') ? 'streaming_timeout' : 'network_timeout';
      const config = getErrorMessage(errorType, 'ko');
      
      return {
        type: 'timeout',
        severity: config.severity as any,
        recoverable: true,
        userMessage: config.message,
        technicalMessage: `Timeout error: ${error.message}`,
        suggestedActions: config.actions,
        retryable: isRetryableError(errorType)
      };
    }

    // Streaming errors
    if (error.message.includes('stream') || 
        error.message.includes('chunk') ||
        error.message.includes('Streaming') ||
        error.name === 'AbortError') {
      
      const errorType = error.message.includes('timeout') ? 'streaming_timeout' : 'streaming_interrupted';
      const config = getErrorMessage(errorType, 'ko');
      
      return {
        type: 'streaming',
        severity: config.severity as any,
        recoverable: true,
        userMessage: config.message,
        technicalMessage: `Streaming error: ${error.message}`,
        suggestedActions: config.actions,
        retryable: isRetryableError(errorType)
      };
    }

    // Usage limit errors (from usage limiter)
    if (error.message.includes('daily limit') || error.message.includes('일일 한도')) {
      const config = getErrorMessage('usage_daily_limit', 'ko');
      return {
        type: 'rate_limit',
        severity: config.severity as any,
        recoverable: false,
        userMessage: config.message,
        technicalMessage: `Daily usage limit: ${error.message}`,
        suggestedActions: config.actions,
        retryable: isRetryableError('usage_daily_limit')
      };
    }

    if (error.message.includes('monthly limit') || error.message.includes('월간 한도')) {
      const config = getErrorMessage('usage_monthly_limit', 'ko');
      return {
        type: 'rate_limit',
        severity: config.severity as any,
        recoverable: false,
        userMessage: config.message,
        technicalMessage: `Monthly usage limit: ${error.message}`,
        suggestedActions: config.actions,
        retryable: isRetryableError('usage_monthly_limit')
      };
    }

    // Unknown errors
    const config = getErrorMessage('unknown_error', 'ko');
    return {
      type: 'unknown',
      severity: config.severity as any,
      recoverable: true,
      userMessage: config.message,
      technicalMessage: `Unknown error: ${error.message}`,
      suggestedActions: config.actions,
      retryable: isRetryableError('unknown_error')
    };
  }

  /**
   * Handle network errors with automatic retry and offline storage
   */
  private async* handleNetworkError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { enableRetry, enableOfflineStorage, enableGracefulDegradation } = options;

    // Check if we're offline
    const networkStatus = this.networkHandler.getNetworkStatus();
    
    if (!networkStatus.isOnline) {
      // Store message for later sync if enabled
      if (enableOfflineStorage) {
        this.storeOfflineMessage(context);
      }

      // Provide offline message
      yield* this.generateOfflineResponse(context, errorInfo);
      return;
    }

    // Try automatic retry if enabled
    if (enableRetry && errorInfo.retryable && context.attemptNumber < (options.maxRetries || 3)) {
      try {
        // Wait with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, context.attemptNumber), 10000);
        await this.delay(delay);

        // Retry the operation
        const { AIChatService } = await import('./ai-chat-service');
        const retryContext = { ...context, attemptNumber: context.attemptNumber + 1 };
        
        yield* AIChatService.generateResponse(
          context.message,
          context.context,
          context.sessionId,
          context.mode,
          context.userId
        );
        return;
      } catch (retryError) {
        // If retry fails, continue to graceful degradation
        console.warn(`Retry attempt ${context.attemptNumber} failed:`, retryError);
      }
    }

    // Graceful degradation if enabled
    if (enableGracefulDegradation) {
      yield* this.generateGracefulDegradationResponse(context, errorInfo);
    } else {
      yield* this.generateErrorResponse(context, errorInfo);
    }
  }

  /**
   * Handle API errors with specific retry logic
   */
  private async* handleAPIError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { enableRetry, enableGracefulDegradation } = options;

    // Don't retry authentication errors
    if ('status' in error && ((error as any).status === 401 || (error as any).status === 403)) {
      yield* this.generateErrorResponse(context, errorInfo);
      return;
    }

    // Try retry for server errors
    if (enableRetry && errorInfo.retryable && context.attemptNumber < (options.maxRetries || 3)) {
      try {
        // Longer delay for API errors
        const delay = Math.min(2000 * Math.pow(2, context.attemptNumber), 30000);
        await this.delay(delay);

        const { AIChatService } = await import('./ai-chat-service');
        const retryContext = { ...context, attemptNumber: context.attemptNumber + 1 };
        
        yield* AIChatService.generateResponse(
          context.message,
          context.context,
          context.sessionId,
          context.mode,
          context.userId
        );
        return;
      } catch (retryError) {
        console.warn(`API retry attempt ${context.attemptNumber} failed:`, retryError);
      }
    }

    // Graceful degradation
    if (enableGracefulDegradation) {
      yield* this.generateGracefulDegradationResponse(context, errorInfo);
    } else {
      yield* this.generateErrorResponse(context, errorInfo);
    }
  }

  /**
   * Handle rate limit errors with enhanced exponential backoff and user feedback
   */
  private async* handleRateLimitError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { enableRetry, enableGracefulDegradation } = options;

    // Extract retry-after header if available
    let retryAfter = 60; // Default 60 seconds
    if ('headers' in error && (error as any).headers) {
      const retryAfterHeader = (error as any).headers.get('retry-after');
      if (retryAfterHeader) {
        retryAfter = parseInt(retryAfterHeader, 10) || 60;
      }
    }

    // Apply exponential backoff for multiple rate limit attempts
    const backoffMultiplier = Math.pow(2, context.attemptNumber);
    const actualWaitTime = Math.min(retryAfter * backoffMultiplier, 300); // Max 5 minutes

    // Show rate limit message with countdown
    const initialMessage = `${errorInfo.userMessage}\n\n⏳ ${actualWaitTime}초 후 자동으로 재시도합니다...`;
    
    yield {
      content: initialMessage,
      isComplete: false,
      metadata: {
        tokensUsed: 0,
        inputTokens: 0,
        outputTokens: 0,
        processingTime: 0,
        confidence: 1.0,
        cost: 0
      }
    };

    // Try retry after waiting with countdown updates
    if (enableRetry && context.attemptNumber < 2) { // Limit rate limit retries
      try {
        // Show countdown updates every 10 seconds for waits longer than 30 seconds
        if (actualWaitTime > 30) {
          const updateInterval = Math.min(10, actualWaitTime / 4);
          let remainingTime = actualWaitTime;
          
          while (remainingTime > 0) {
            const waitTime = Math.min(updateInterval * 1000, remainingTime * 1000);
            await this.delay(waitTime);
            remainingTime -= waitTime / 1000;
            
            if (remainingTime > 0) {
              const countdownMessage = `${errorInfo.userMessage}\n\n⏳ ${Math.ceil(remainingTime)}초 후 자동으로 재시도합니다...`;
              yield {
                content: countdownMessage,
                isComplete: false,
                metadata: {
                  tokensUsed: 0,
                  inputTokens: 0,
                  outputTokens: 0,
                  processingTime: 0,
                  confidence: 1.0,
                  cost: 0
                }
              };
            }
          }
        } else {
          // For shorter waits, just wait without updates
          await this.delay(actualWaitTime * 1000);
        }

        // Show retry attempt message
        yield {
          content: `${errorInfo.userMessage}\n\n🔄 다시 시도하고 있습니다...`,
          isComplete: false,
          metadata: {
            tokensUsed: 0,
            inputTokens: 0,
            outputTokens: 0,
            processingTime: 0,
            confidence: 1.0,
            cost: 0
          }
        };

        const { AIChatService } = await import('./ai-chat-service');
        const retryContext = { ...context, attemptNumber: context.attemptNumber + 1 };
        
        yield* AIChatService.generateResponse(
          context.message,
          context.context,
          context.sessionId,
          context.mode,
          context.userId
        );
        return;
      } catch (retryError) {
        console.warn(`Rate limit retry attempt ${context.attemptNumber} failed:`, retryError);
        
        // If retry fails with another rate limit, show escalated message
        if (this.isRateLimitError(retryError)) {
          yield* this.generateEscalatedRateLimitResponse(context, errorInfo, actualWaitTime);
          return;
        }
      }
    }

    // Graceful degradation with rate limit context
    if (enableGracefulDegradation) {
      yield* this.generateGracefulDegradationResponse(context, {
        ...errorInfo,
        userMessage: errorInfo.userMessage + '\n\n간소화된 응답을 제공합니다.',
        suggestedActions: [
          ...errorInfo.suggestedActions,
          '잠시 후 다시 시도하시면 전체 기능을 이용하실 수 있습니다'
        ]
      });
    } else {
      yield* this.generateErrorResponse(context, errorInfo);
    }
  }

  /**
   * Check if error is a rate limit error
   */
  private isRateLimitError(error: Error): boolean {
    if ('status' in error && (error as any).status === 429) {
      return true;
    }
    
    return error.message.includes('rate limit') || 
           error.message.includes('too many requests') ||
           error.message.includes('quota exceeded');
  }

  /**
   * Generate escalated rate limit response when multiple retries fail
   */
  private async* generateEscalatedRateLimitResponse(
    context: ChatErrorContext,
    errorInfo: ChatErrorInfo,
    lastWaitTime: number
  ): AsyncGenerator<StreamingResponse> {
    const escalatedMessage = `🚦 **서비스 사용량이 매우 높습니다**

현재 AI 서비스에 대한 요청이 매우 많아 일시적으로 제한되고 있습니다.

**권장 사항:**
1. **Pro 플랜 업그레이드**: 우선순위 처리 및 높은 사용량 한도
2. **${Math.ceil(lastWaitTime * 2)}분 후 재시도**: 사용량이 줄어들 때까지 대기
3. **더 간단한 질문**: 짧고 구체적인 질문으로 시도
4. **다른 기능 이용**: Ghost Text, 프로젝트 관리 등은 정상 작동

이 상황은 일시적이며, 보통 몇 분 내에 해결됩니다.`;

    // Simulate streaming
    const words = escalatedMessage.split(' ');
    let currentContent = '';
    
    for (let i = 0; i < words.length; i++) {
      currentContent += (i > 0 ? ' ' : '') + words[i];
      
      yield {
        content: currentContent,
        isComplete: false
      };
      
      await this.delay(50);
    }

    yield {
      content: escalatedMessage,
      isComplete: true,
      actions: [
        {
          type: 'upgrade_subscription',
          label: 'Pro 플랜 업그레이드',
          description: 'Pro 플랜으로 업그레이드하여 우선순위 처리를 받으세요',
          payload: { feature: 'ai_chat', reason: 'rate_limit' }
        },
        {
          type: 'retry_later',
          label: `${Math.ceil(lastWaitTime * 2)}분 후 재시도`,
          description: '사용량이 줄어들 때까지 기다린 후 자동으로 재시도합니다',
          payload: { delay: lastWaitTime * 2 * 60 * 1000 }
        },
        {
          type: 'use_other_features',
          label: '다른 기능 사용',
          description: 'Ghost Text, 프로젝트 관리 등 다른 기능들을 이용해보세요',
          payload: {}
        }
      ],
      metadata: {
        tokensUsed: 0,
        inputTokens: 0,
        outputTokens: 0,
        processingTime: 0,
        confidence: 1.0,
        cost: 0,
        errorType: 'escalated_rate_limit',
        severity: 'warning'
      }
    };
  }

  /**
   * Handle timeout errors
   */
  private async* handleTimeoutError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { enableRetry, enableGracefulDegradation } = options;

    // Try retry with shorter timeout
    if (enableRetry && context.attemptNumber < (options.maxRetries || 2)) {
      try {
        const delay = 1000 * (context.attemptNumber + 1);
        await this.delay(delay);

        const { AIChatService } = await import('./ai-chat-service');
        const retryContext = { ...context, attemptNumber: context.attemptNumber + 1 };
        
        yield* AIChatService.generateResponse(
          context.message,
          context.context,
          context.sessionId,
          context.mode,
          context.userId
        );
        return;
      } catch (retryError) {
        console.warn(`Timeout retry failed:`, retryError);
      }
    }

    // Graceful degradation
    if (enableGracefulDegradation) {
      yield* this.generateGracefulDegradationResponse(context, errorInfo);
    } else {
      yield* this.generateErrorResponse(context, errorInfo);
    }
  }

  /**
   * Handle streaming errors with enhanced connection recovery
   */
  private async* handleStreamingError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { enableRetry, enableGracefulDegradation } = options;

    // Clean up any existing stream
    this.cancelStream(context.sessionId);

    // Check if this is a recoverable streaming error
    const isRecoverable = this.isRecoverableStreamingError(error);
    
    if (!isRecoverable) {
      // Non-recoverable streaming error, go straight to graceful degradation
      if (enableGracefulDegradation) {
        yield* this.generateGracefulDegradationResponse(context, errorInfo);
      } else {
        yield* this.generateErrorResponse(context, errorInfo);
      }
      return;
    }

    // Show immediate feedback for streaming interruption
    yield {
      content: '⚠️ 연결이 중단되었습니다. 다시 연결을 시도하고 있습니다...',
      isComplete: false,
      metadata: {
        tokensUsed: 0,
        inputTokens: 0,
        outputTokens: 0,
        processingTime: 0,
        confidence: 1.0,
        cost: 0
      }
    };

    // Try retry with enhanced connection recovery
    if (enableRetry && context.attemptNumber < (options.maxRetries || 2)) {
      try {
        // Progressive delay with connection health check
        const baseDelay = 500 * (context.attemptNumber + 1);
        const healthCheckDelay = await this.performConnectionHealthCheck();
        const totalDelay = Math.max(baseDelay, healthCheckDelay);
        
        await this.delay(totalDelay);

        // Verify network is stable before retry
        const networkStatus = this.networkHandler.getNetworkStatus();
        if (!networkStatus.isOnline) {
          throw new Error('Network is offline');
        }

        // Check connection quality
        if (networkStatus.effectiveType === 'slow-2g' || 
            (networkStatus.downlink && networkStatus.downlink < 0.5)) {
          // Use graceful degradation for very slow connections
          yield* this.generateGracefulDegradationResponse(context, {
            ...errorInfo,
            userMessage: '네트워크 연결이 불안정하여 간소화된 응답을 제공합니다.',
            suggestedActions: [
              '네트워크 연결을 확인해주세요',
              '더 안정적인 연결에서 다시 시도해주세요',
              'Wi-Fi 연결을 사용해보세요'
            ]
          });
          return;
        }

        // Update status message
        yield {
          content: '🔄 연결을 복구했습니다. 응답을 다시 생성하고 있습니다...',
          isComplete: false,
          metadata: {
            tokensUsed: 0,
            inputTokens: 0,
            outputTokens: 0,
            processingTime: 0,
            confidence: 1.0,
            cost: 0
          }
        };

        const { AIChatService } = await import('./ai-chat-service');
        const retryContext = { ...context, attemptNumber: context.attemptNumber + 1 };
        
        // Create new abort controller for retry
        const retryController = new AbortController();
        this.registerStream(context.sessionId, retryController);
        
        yield* AIChatService.generateResponse(
          context.message,
          context.context,
          context.sessionId,
          context.mode,
          context.userId
        );
        return;
      } catch (retryError) {
        console.warn(`Streaming retry attempt ${context.attemptNumber} failed:`, retryError);
        
        // If retry fails due to network issues, store for offline sync
        if (this.isNetworkError(retryError)) {
          this.storeOfflineMessage(context);
          yield* this.generateOfflineResponse(context, errorInfo);
          return;
        }
      }
    }

    // Graceful degradation with streaming context
    if (enableGracefulDegradation) {
      yield* this.generateGracefulDegradationResponse(context, {
        ...errorInfo,
        userMessage: errorInfo.userMessage + ' 간소화된 응답을 제공합니다.',
        suggestedActions: [
          ...errorInfo.suggestedActions,
          '더 안정적인 연결에서 다시 시도해주세요'
        ]
      });
    } else {
      yield* this.generateErrorResponse(context, errorInfo);
    }
  }

  /**
   * Check if streaming error is recoverable
   */
  private isRecoverableStreamingError(error: Error): boolean {
    // Network-related streaming errors are recoverable
    if (error.message.includes('Failed to fetch') || 
        error.message.includes('NetworkError') ||
        error.name === 'NetworkError') {
      return true;
    }

    // Timeout errors are recoverable
    if (error.message.includes('timeout') || error.name === 'TimeoutError') {
      return true;
    }

    // Abort errors (unless user-initiated) are recoverable
    if (error.name === 'AbortError') {
      // Check if this was a user-initiated abort or system timeout
      return !error.message.includes('user-initiated');
    }

    // Connection reset errors are recoverable
    if (error.message.includes('connection reset') || 
        error.message.includes('ECONNRESET')) {
      return true;
    }

    // Chunk loading errors are recoverable
    if (error.message.includes('chunk') || error.message.includes('stream')) {
      return true;
    }

    return false;
  }

  /**
   * Perform connection health check and return recommended delay
   */
  private async performConnectionHealthCheck(): Promise<number> {
    try {
      const startTime = Date.now();
      
      // Simple ping to check connection latency
      const response = await fetch('/api/health', {
        method: 'HEAD',
        cache: 'no-cache'
      });
      
      const latency = Date.now() - startTime;
      
      if (!response.ok) {
        return 5000; // 5 second delay for server issues
      }
      
      // Adjust delay based on latency
      if (latency > 2000) {
        return 3000; // 3 second delay for high latency
      } else if (latency > 1000) {
        return 1500; // 1.5 second delay for moderate latency
      } else {
        return 500;  // 0.5 second delay for good latency
      }
    } catch (error) {
      // If health check fails, use longer delay
      return 5000;
    }
  }

  /**
   * Check if error is network-related
   */
  private isNetworkError(error: Error): boolean {
    return error.message.includes('Failed to fetch') || 
           error.message.includes('NetworkError') ||
           error.name === 'NetworkError' ||
           error.message.includes('timeout') ||
           error.name === 'TimeoutError';
  }

  /**
   * Handle unknown errors
   */
  private async* handleUnknownError(
    error: Error,
    context: ChatErrorContext,
    options: ErrorRecoveryOptions,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { enableRetry, enableGracefulDegradation } = options;

    // Try one retry for unknown errors
    if (enableRetry && context.attemptNumber < 1) {
      try {
        await this.delay(2000);

        const { AIChatService } = await import('./ai-chat-service');
        const retryContext = { ...context, attemptNumber: context.attemptNumber + 1 };
        
        yield* AIChatService.generateResponse(
          context.message,
          context.context,
          context.sessionId,
          context.mode,
          context.userId
        );
        return;
      } catch (retryError) {
        console.warn(`Unknown error retry failed:`, retryError);
      }
    }

    // Graceful degradation
    if (enableGracefulDegradation) {
      yield* this.generateGracefulDegradationResponse(context, errorInfo);
    } else {
      yield* this.generateErrorResponse(context, errorInfo);
    }
  }

  /**
   * Generate enhanced offline response with connection monitoring
   */
  private async* generateOfflineResponse(
    context: ChatErrorContext,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { formatErrorMessage } = await import('./ai-chat-error-messages');
    
    // Get offline recovery manager for sync status
    const offlineManager = this.offlineManager;
    const syncStatus = offlineManager.getSyncStatus();
    
    let message = formatErrorMessage('network_offline', 'ko', true, true);
    
    // Add sync status information
    if (syncStatus.hasUnsyncedData) {
      message += `\n\n📝 **저장된 데이터**: ${syncStatus.unsyncedCount}개의 메시지가 연결 복구 시 자동으로 동기화됩니다.`;
    }
    
    // Add connection monitoring
    message += '\n\n🔍 **연결 상태 모니터링**: 연결이 복구되는 즉시 자동으로 알려드립니다.';

    // Simulate streaming
    const words = message.split(' ');
    let currentContent = '';
    
    for (let i = 0; i < words.length; i++) {
      currentContent += (i > 0 ? ' ' : '') + words[i];
      
      yield {
        content: currentContent,
        isComplete: false
      };
      
      await this.delay(50);
    }

    // Start connection monitoring
    this.startConnectionMonitoring(context);

    yield {
      content: message,
      isComplete: true,
      actions: [
        {
          type: 'retry_when_online',
          label: '온라인 시 자동 재시도',
          description: '인터넷 연결이 복구되면 자동으로 메시지를 전송합니다',
          payload: { context, autoRetry: true }
        },
        {
          type: 'check_connection',
          label: '연결 상태 확인',
          description: '현재 네트워크 연결 상태를 확인합니다',
          payload: {}
        },
        {
          type: 'work_offline',
          label: '오프라인 작업 계속',
          description: '오프라인 상태에서도 문서 편집 등 다른 기능들을 계속 사용할 수 있습니다',
          payload: {}
        },
        {
          type: 'view_offline_data',
          label: `저장된 데이터 보기 (${syncStatus.unsyncedCount}개)`,
          description: '연결 복구 시 동기화될 데이터를 확인합니다',
          payload: { unsyncedCount: syncStatus.unsyncedCount }
        }
      ],
      metadata: {
        tokensUsed: 0,
        inputTokens: 0,
        outputTokens: 0,
        processingTime: 0,
        confidence: 1.0,
        cost: 0,
        errorType: 'network_offline',
        severity: 'warning',
        offlineData: {
          hasUnsyncedData: syncStatus.hasUnsyncedData,
          unsyncedCount: syncStatus.unsyncedCount
        }
      }
    };
  }

  /**
   * Start monitoring connection for automatic recovery
   */
  private startConnectionMonitoring(context: ChatErrorContext) {
    // Avoid multiple monitors for the same session
    if (this.connectionMonitors.has(context.sessionId)) {
      return;
    }

    const monitor = this.networkHandler.onNetworkStatusChange(async (status) => {
      if (status.isOnline) {
        // Connection restored
        console.log('Connection restored, attempting to retry offline message');
        
        try {
          // Show recovery message
          const recoveryMessage = '✅ **연결이 복구되었습니다!**\n\n저장된 메시지를 전송하고 있습니다...';
          
          // Note: In a real implementation, you would need to emit this through the appropriate channel
          // This is a simplified version showing the concept
          
          // Attempt to retry the original message
          const { AIChatService } = await import('./ai-chat-service');
          
          // Create new context with retry flag
          const retryContext = { 
            ...context, 
            attemptNumber: context.attemptNumber + 1 
          };
          
          // This would need to be handled by the calling component
          // to properly stream the recovery response
          
        } catch (error) {
          console.error('Failed to retry after connection recovery:', error);
        } finally {
          // Clean up monitor
          monitor();
          this.connectionMonitors.delete(context.sessionId);
        }
      }
    });

    this.connectionMonitors.set(context.sessionId, monitor);

    // Auto-cleanup after 10 minutes
    setTimeout(() => {
      if (this.connectionMonitors.has(context.sessionId)) {
        monitor();
        this.connectionMonitors.delete(context.sessionId);
      }
    }, 10 * 60 * 1000);
  }

  /**
   * Generate graceful degradation response
   */
  private async* generateGracefulDegradationResponse(
    context: ChatErrorContext,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    // Use graceful degradation service
    const { GracefulDegradationService } = await import('./graceful-degradation');
    
    yield* GracefulDegradationService.generateMockResponse(
      context.message,
      context.context,
      context.mode,
      {
        responseTime: 800,
        confidence: 0.7,
        includeActions: true,
        personalizeToContext: true,
        errorContext: errorInfo
      }
    );
  }

  /**
   * Generate error response with formatted messages
   */
  private async* generateErrorResponse(
    context: ChatErrorContext,
    errorInfo: ChatErrorInfo
  ): AsyncGenerator<StreamingResponse> {
    const { formatErrorMessage, getErrorSeverityColor } = await import('./ai-chat-error-messages');
    
    // Determine error type for formatting
    let errorType = 'unknown_error';
    if (errorInfo.type === 'network' && !this.networkHandler.getNetworkStatus().isOnline) {
      errorType = 'network_offline';
    } else if (errorInfo.type === 'network') {
      errorType = errorInfo.technicalMessage.includes('timeout') ? 'network_timeout' : 'network_slow';
    } else if (errorInfo.type === 'rate_limit') {
      if (errorInfo.technicalMessage.includes('daily')) {
        errorType = 'usage_daily_limit';
      } else if (errorInfo.technicalMessage.includes('monthly')) {
        errorType = 'usage_monthly_limit';
      } else {
        errorType = 'api_rate_limit';
      }
    } else if (errorInfo.type === 'api') {
      if (errorInfo.technicalMessage.includes('Authentication')) {
        errorType = 'api_authentication';
      } else {
        errorType = 'api_server_error';
      }
    } else if (errorInfo.type === 'streaming') {
      errorType = errorInfo.technicalMessage.includes('timeout') ? 'streaming_timeout' : 'streaming_interrupted';
    } else if (errorInfo.type === 'timeout') {
      errorType = 'network_timeout';
    }

    const message = formatErrorMessage(errorType, 'ko', true, true);

    // Simulate streaming
    const words = message.split(' ');
    let currentContent = '';
    
    for (let i = 0; i < words.length; i++) {
      currentContent += (i > 0 ? ' ' : '') + words[i];
      
      yield {
        content: currentContent,
        isComplete: false
      };
      
      await this.delay(50);
    }

    const actions = [];
    
    if (errorInfo.retryable) {
      actions.push({
        type: 'retry',
        label: '다시 시도',
        description: '같은 메시지로 다시 시도합니다',
        payload: { context, errorType }
      });
    }

    // Add specific actions based on error type
    if (errorType === 'usage_daily_limit' || errorType === 'usage_monthly_limit') {
      actions.push({
        type: 'upgrade_subscription',
        label: 'Pro 플랜 업그레이드',
        description: 'Pro 플랜으로 업그레이드하여 무제한 AI 기능을 이용하세요',
        payload: { feature: 'ai_chat' }
      });
    }

    if (errorType === 'api_authentication') {
      actions.push({
        type: 'refresh_page',
        label: '페이지 새로고침',
        description: '페이지를 새로고침하여 인증 문제를 해결합니다',
        payload: {}
      });
    }

    if (errorType === 'network_offline') {
      actions.push({
        type: 'check_connection',
        label: '연결 상태 확인',
        description: '네트워크 연결 상태를 확인합니다',
        payload: {}
      });
    }

    actions.push({
      type: 'report_error',
      label: '오류 신고',
      description: '이 오류를 개발팀에 신고합니다',
      payload: { errorInfo, context, errorType }
    });

    yield {
      content: message,
      isComplete: true,
      actions,
      metadata: {
        tokensUsed: 0,
        inputTokens: 0,
        outputTokens: 0,
        processingTime: 0,
        confidence: 1.0,
        cost: 0,
        errorType,
        severity: errorInfo.severity
      }
    };
  }

  /**
   * Store message for offline sync
   */
  private storeOfflineMessage(context: ChatErrorContext) {
    this.offlineManager.storeOfflineData({
      id: `chat-${context.sessionId}-${Date.now()}`,
      type: 'chat',
      data: {
        sessionId: context.sessionId,
        message: context.message,
        context: context.context,
        mode: context.mode,
        userId: context.userId,
        timestamp: Date.now()
      },
      action: 'create'
    });
  }

  /**
   * Register stream for cancellation
   */
  registerStream(sessionId: string, controller: AbortController) {
    this.activeStreams.set(sessionId, controller);
  }

  /**
   * Cancel active stream
   */
  cancelStream(sessionId: string) {
    const controller = this.activeStreams.get(sessionId);
    if (controller) {
      controller.abort();
      this.activeStreams.delete(sessionId);
    }
  }

  /**
   * Record error in history
   */
  private recordError(sessionId: string, errorInfo: ChatErrorInfo) {
    const history = this.errorHistory.get(sessionId) || [];
    history.push(errorInfo);
    
    // Keep only recent errors
    if (history.length > this.maxErrorHistory) {
      history.splice(0, history.length - this.maxErrorHistory);
    }
    
    this.errorHistory.set(sessionId, history);
  }

  /**
   * Get error history for session
   */
  getErrorHistory(sessionId: string): ChatErrorInfo[] {
    return this.errorHistory.get(sessionId) || [];
  }

  /**
   * Log error for monitoring
   */
  private logError(error: Error, context: ChatErrorContext, errorInfo: ChatErrorInfo) {
    // Log to console for development
    console.error('AI Chat Error:', {
      type: errorInfo.type,
      severity: errorInfo.severity,
      sessionId: context.sessionId,
      attemptNumber: context.attemptNumber,
      error: error.message,
      stack: error.stack
    });

    // Send to monitoring service in production
    if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
      try {
        // Send to Sentry or other monitoring service
        if ('Sentry' in window) {
          (window as any).Sentry.captureException(error, {
            tags: {
              component: 'ai-chat',
              errorType: errorInfo.type,
              severity: errorInfo.severity
            },
            extra: {
              sessionId: context.sessionId,
              attemptNumber: context.attemptNumber,
              mode: context.mode,
              errorInfo
            }
          });
        }
      } catch (monitoringError) {
        console.warn('Failed to send error to monitoring service:', monitoringError);
      }
    }
  }

  /**
   * Utility delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Clean up resources
   */
  cleanup() {
    // Cancel all active streams
    for (const controller of this.activeStreams.values()) {
      controller.abort();
    }
    this.activeStreams.clear();
    
    // Clean up connection monitors
    for (const cleanup of this.connectionMonitors.values()) {
      cleanup();
    }
    this.connectionMonitors.clear();
    
    // Clear error history
    this.errorHistory.clear();
  }
}

// Singleton instance
let aiChatErrorHandler: AIChatErrorHandler | null = null;

export function getAIChatErrorHandler(): AIChatErrorHandler {
  if (!aiChatErrorHandler) {
    aiChatErrorHandler = new AIChatErrorHandler();
  }
  return aiChatErrorHandler;
}

// React hook for error handling
import { useState, useEffect } from 'react';

export function useAIChatErrorHandler(sessionId: string) {
  const handler = getAIChatErrorHandler();
  const [errorHistory, setErrorHistory] = useState<ChatErrorInfo[]>([]);

  useEffect(() => {
    const updateHistory = () => {
      setErrorHistory(handler.getErrorHistory(sessionId));
    };

    // Update history periodically
    const interval = setInterval(updateHistory, 5000);
    updateHistory();

    return () => {
      clearInterval(interval);
    };
  }, [handler, sessionId]);

  return {
    errorHistory,
    handleError: (error: Error, context: ChatErrorContext, options?: ErrorRecoveryOptions) =>
      handler.handleChatError(error, context, options),
    registerStream: (controller: AbortController) =>
      handler.registerStream(sessionId, controller),
    cancelStream: () => handler.cancelStream(sessionId)
  };
}

export {
  AIChatErrorHandler,
  type ChatErrorContext,
  type ErrorRecoveryOptions,
  type ChatErrorInfo
};