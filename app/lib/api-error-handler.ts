/**
 * API Error Handler
 * Wraps external API calls with graceful error handling and fallbacks
 */

import { GracefulDegradationService } from './graceful-degradation';

export interface APICallOptions {
  retryAttempts?: number;
  retryDelay?: number;
  enableFallback?: boolean;
  fallbackService?: string;
  timeout?: number;
  showUserNotification?: boolean;
  disableCache?: boolean;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: Error;
  fallbackUsed?: boolean;
  source: 'api' | 'fallback' | 'cache';
  metadata?: {
    responseTime: number;
    retryCount: number;
    fromCache: boolean;
  };
}

export class APIErrorHandler {
  private static cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();
  private static readonly DEFAULT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Wrap an API call with error handling and fallbacks
   */
  static async handleAPICall<T>(
    apiCall: () => Promise<T>,
    serviceName: string,
    options: APICallOptions = {}
  ): Promise<APIResponse<T>> {
    const {
      retryAttempts = 3,
      retryDelay = 1000,
      enableFallback = true,
      timeout = 10000,
      showUserNotification = true,
      disableCache = false
    } = options;

    const startTime = Date.now();
    let lastError: Error;
    let retryCount = 0;

    // Check cache first (skip if disabled)
    const cacheKey = this.generateCacheKey(serviceName, apiCall.toString());
    if (!disableCache) {
      const cachedResult = this.getFromCache<T>(cacheKey);
      if (cachedResult) {
        return {
          success: true,
          data: cachedResult,
          source: 'cache',
          metadata: {
            responseTime: Date.now() - startTime,
            retryCount: 0,
            fromCache: true
          }
        };
      }
    }

    // Try API call with retries
    for (let attempt = 1; attempt <= retryAttempts; attempt++) {
      try {
        // Add timeout wrapper
        const result = await Promise.race([
          apiCall(),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Request timeout')), timeout)
          )
        ]);

        // Cache successful result (skip if disabled)
        if (!disableCache) {
          this.setCache(cacheKey, result, this.DEFAULT_CACHE_TTL);
        }

        return {
          success: true,
          data: result,
          source: 'api',
          metadata: {
            responseTime: Date.now() - startTime,
            retryCount: attempt - 1,
            fromCache: false
          }
        };

      } catch (error) {
        lastError = error as Error;
        retryCount = attempt - 1;

        console.error(`API call failed (attempt ${attempt}/${retryAttempts}):`, error);

        // Don't retry on certain errors
        if (this.isNonRetryableError(error as Error)) {
          break;
        }

        // Wait before retry (except on last attempt)
        if (attempt < retryAttempts) {
          await new Promise(resolve => 
            setTimeout(resolve, retryDelay * Math.pow(2, attempt - 1))
          );
        }
      }
    }

    // API call failed, try fallback
    if (enableFallback) {
      try {
        const fallbackResult = await GracefulDegradationService.handleServiceError(
          lastError,
          serviceName
        );

        if (fallbackResult.fallbackService) {
          if (showUserNotification) {
            this.showErrorNotification(
              fallbackResult.userMessage,
              'warning'
            );
          }

          return {
            success: true,
            data: fallbackResult.fallbackService,
            fallbackUsed: true,
            source: 'fallback',
            metadata: {
              responseTime: Date.now() - startTime,
              retryCount,
              fromCache: false
            }
          };
        }
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
      }
    }

    // Everything failed
    if (showUserNotification) {
      this.showErrorNotification(
        `${serviceName} 서비스에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.`,
        'error'
      );
    }

    return {
      success: false,
      error: lastError,
      source: 'api',
      metadata: {
        responseTime: Date.now() - startTime,
        retryCount,
        fromCache: false
      }
    };
  }

  /**
   * Wrap Supabase calls with improved data normalization
   */
  static async handleSupabaseCall<T>(
    supabaseCall: () => Promise<{ data: T; error: any }>,
    options: APICallOptions = {}
  ): Promise<APIResponse<T>> {
    return this.handleAPICall(
      async () => {
        const result = await supabaseCall();
        
        // Enhanced logging for debugging (only in debug mode)
        if (import.meta.env.VITE_DEBUG_API === 'true') {
          console.log('🔍 [SUPABASE_RAW_RESULT]', {
            hasData: !!result.data,
            hasError: !!result.error,
            dataType: typeof result.data,
            dataLength: Array.isArray(result.data) ? result.data.length : 'not array',
            dataConstructor: result.data?.constructor?.name,
            dataKeys: result.data && typeof result.data === 'object' ? Object.keys(result.data) : 'n/a',
            errorMessage: result.error?.message
          });
        }
        
        if (result.error) {
          const errorMessage = result.error.message || 'Supabase error';
          
          // RLS 특화된 에러 처리
          if (this.isRLSError(errorMessage)) {
            console.warn('🔒 [RLS_ERROR] Row-level security policy violation:', {
              errorMessage,
              hint: 'Check user authentication and RLS policies',
              timestamp: new Date().toISOString()
            });
            
            throw new Error(this.formatRLSErrorMessage(errorMessage));
          }
          
          throw new Error(errorMessage);
        }
        
        // Return data as-is - Supabase returns correct structure
        let normalizedData = result.data;
        
        // Only handle wrapper objects with data property (edge case)
        if (normalizedData && typeof normalizedData === 'object' && !Array.isArray(normalizedData)) {
          // Check if it's a wrapped object with data property
          if (normalizedData.hasOwnProperty('data') && Array.isArray((normalizedData as any).data)) {
            if (import.meta.env.VITE_DEBUG_API === 'true') {
              console.log('🔧 [DATA_NORMALIZATION] Extracting data from wrapper object');
            }
            normalizedData = (normalizedData as any).data as T;
          }
        }
        
        if (import.meta.env.VITE_DEBUG_API === 'true') {
          console.log('✅ [SUPABASE_NORMALIZED]', {
            originalType: typeof result.data,
            normalizedType: typeof normalizedData,
            isArray: Array.isArray(normalizedData),
            length: Array.isArray(normalizedData) ? normalizedData.length : 'not array'
          });
        }
        
        return normalizedData;
      },
      'supabase',
      options
    );
  }

  /**
   * Wrap Anthropic API calls
   */
  static async handleAnthropicCall<T>(
    anthropicCall: () => Promise<T>,
    options: APICallOptions = {}
  ): Promise<APIResponse<T>> {
    return this.handleAPICall(
      anthropicCall,
      'anthropic',
      {
        retryAttempts: 2, // Fewer retries for AI calls due to cost
        timeout: 30000, // Longer timeout for AI processing
        ...options
      }
    );
  }

  /**
   * Wrap Google OAuth calls
   */
  static async handleGoogleOAuthCall<T>(
    oauthCall: () => Promise<T>,
    options: APICallOptions = {}
  ): Promise<APIResponse<T>> {
    return this.handleAPICall(
      oauthCall,
      'google_oauth',
      {
        retryAttempts: 1, // Don't retry OAuth calls
        ...options
      }
    );
  }

  /**
   * Check if error is related to Row-Level Security
   */
  private static isRLSError(errorMessage: string): boolean {
    const rlsPatterns = [
      'row-level security',
      'rls policy',
      'policy violation',
      'new row violates row-level security',
      'permission denied for table',
      'insufficient privileges',
      '42501' // PostgreSQL insufficient privileges code
    ];

    const message = errorMessage.toLowerCase();
    return rlsPatterns.some(pattern => message.includes(pattern));
  }

  /**
   * Format RLS error message for user-friendly display
   */
  private static formatRLSErrorMessage(errorMessage: string): string {
    const message = errorMessage.toLowerCase();
    
    if (message.includes('permission denied') || message.includes('insufficient privileges')) {
      return '데이터 접근 권한이 없습니다. 로그인 상태를 확인해주세요.';
    }
    
    if (message.includes('row-level security') || message.includes('rls policy')) {
      return '데이터 보안 정책으로 인해 접근이 제한되었습니다. 로그인을 다시 시도해주세요.';
    }
    
    if (message.includes('policy violation')) {
      return '데이터 정책 위반으로 작업이 거부되었습니다. 권한을 확인해주세요.';
    }
    
    // 기본 메시지
    return '데이터 접근 중 보안 정책 오류가 발생했습니다. 로그인을 확인해주세요.';
  }

  /**
   * Check if error should not be retried
   */
  private static isNonRetryableError(error: Error): boolean {
    const nonRetryablePatterns = [
      'unauthorized',
      'forbidden',
      'not found',
      'bad request',
      'invalid',
      'authentication',
      'permission',
      'row-level security', // RLS 관련 에러
      'rls policy', // RLS 정책 에러
      'policy violation', // 정책 위반
      'access denied', // 접근 거부
      'insufficient privileges', // 권한 부족
      '401',
      '403',
      '404',
      '400',
      '42501' // PostgreSQL 권한 부족 코드
    ];

    const errorMessage = error.message.toLowerCase();
    return nonRetryablePatterns.some(pattern => errorMessage.includes(pattern));
  }

  /**
   * Generate cache key for API call with enhanced collision prevention
   */
  private static generateCacheKey(serviceName: string, callSignature: string): string {
    // Create more specific cache key to prevent collisions
    const str = `${serviceName}_${callSignature}`;
    
    // Use the full string as key with service prefix to prevent health check collision
    const cleanSignature = str
      .replace(/\s+/g, '_')  // Replace spaces with underscores
      .replace(/[^a-zA-Z0-9_.-]/g, '')  // Remove special characters
      .substring(0, 200);  // Limit length
    
    // Extract table name and operation type for more specific caching
    let tableIdentifier = '';
    let operationType = '';
    
    // Detect table name from Supabase query
    if (callSignature.includes('.from(')) {
      const tableMatch = callSignature.match(/\.from\(['"`]([^'"`]+)['"`]\)/);
      if (tableMatch) {
        tableIdentifier = `_table_${tableMatch[1]}`;
      }
    }
    
    // Detect operation type to prevent cross-operation caching issues
    if (callSignature.includes('.select(')) {
      operationType = '_SELECT';
    } else if (callSignature.includes('.insert(')) {
      operationType = '_INSERT';
    } else if (callSignature.includes('.update(')) {
      operationType = '_UPDATE';
    } else if (callSignature.includes('.delete(')) {
      operationType = '_DELETE';
    }
    
    // Extract filter conditions to make cache keys more specific
    let filterIdentifier = '';
    if (callSignature.includes('.eq(')) {
      const eqMatches = callSignature.match(/\.eq\(['"`]([^'"`]+)['"`],\s*['"`]?([^'"`\)]+)['"`]?\)/g);
      if (eqMatches) {
        const filters = eqMatches.map(match => {
          const filterMatch = match.match(/\.eq\(['"`]([^'"`]+)['"`],\s*['"`]?([^'"`\)]+)['"`]?\)/);
          return filterMatch ? `${filterMatch[1]}=${filterMatch[2]}` : '';
        }).filter(Boolean).join('&');
        filterIdentifier = `_filter_${filters}`;
      }
    }
    
    return `api_cache_${serviceName}${tableIdentifier}${operationType}${filterIdentifier}_${cleanSignature}`;
  }

  /**
   * Get data from cache
   */
  private static getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    // Check if expired
    if (Date.now() > cached.timestamp + cached.ttl) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Set data in cache
   */
  private static setCache(key: string, data: any, ttl: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });

    // Cleanup old cache entries periodically
    if (this.cache.size > 100) {
      this.cleanupCache();
    }
  }

  /**
   * Cleanup expired cache entries
   */
  private static cleanupCache(): void {
    const now = Date.now();
    for (const [key, cached] of this.cache.entries()) {
      if (now > cached.timestamp + cached.ttl) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  static clearCache(): void {
    this.cache.clear();
  }

  /**
   * Show error notification to user
   */
  private static showErrorNotification(message: string, type: 'warning' | 'error'): void {
    // Only show notifications in browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      console.log(`[${type.toUpperCase()}] ${message}`);
      return;
    }

    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 max-w-sm ${
      type === 'error' ? 'bg-red-500 text-white' : 'bg-yellow-500 text-black'
    }`;

    const icon = type === 'error' ? '❌' : '⚠️';
    notification.innerHTML = `
      <div class="flex items-center space-x-2">
        <span class="text-lg">${icon}</span>
        <span class="text-sm">${message}</span>
      </div>
    `;

    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
          notification.parentNode?.removeChild(notification);
        }, 300);
      }
    }, 5000);
  }

  /**
   * Check service health with error handling
   */
  static async checkServiceHealth(serviceName: string): Promise<{
    isHealthy: boolean;
    responseTime: number;
    error?: string;
    fallbackAvailable: boolean;
  }> {
    const startTime = Date.now();

    try {
      const healthCheck = await GracefulDegradationService.checkServiceHealth(serviceName);
      
      return {
        isHealthy: healthCheck.isHealthy,
        responseTime: Date.now() - startTime,
        fallbackAvailable: !!healthCheck.fallbackService
      };
    } catch (error) {
      return {
        isHealthy: false,
        responseTime: Date.now() - startTime,
        error: (error as Error).message,
        fallbackAvailable: true // Assume fallback is available
      };
    }
  }

  /**
   * Batch API calls with error handling
   */
  static async handleBatchAPICalls<T>(
    apiCalls: Array<() => Promise<T>>,
    serviceName: string,
    options: APICallOptions & { 
      failFast?: boolean;
      maxConcurrent?: number;
    } = {}
  ): Promise<APIResponse<T>[]> {
    const {
      failFast = false,
      maxConcurrent = 5,
      ...callOptions
    } = options;

    const results: APIResponse<T>[] = [];
    const batches = [];

    // Split into batches
    for (let i = 0; i < apiCalls.length; i += maxConcurrent) {
      batches.push(apiCalls.slice(i, i + maxConcurrent));
    }

    for (const batch of batches) {
      const batchPromises = batch.map(apiCall => 
        this.handleAPICall(apiCall, serviceName, callOptions)
      );

      if (failFast) {
        // Fail fast - stop on first error
        try {
          const batchResults = await Promise.all(batchPromises);
          results.push(...batchResults);
          
          // Check if any failed
          if (batchResults.some(result => !result.success)) {
            break;
          }
        } catch (error) {
          // Add error result and stop
          results.push({
            success: false,
            error: error as Error,
            source: 'api',
            metadata: {
              responseTime: 0,
              retryCount: 0,
              fromCache: false
            }
          });
          break;
        }
      } else {
        // Continue on errors
        const batchResults = await Promise.allSettled(batchPromises);
        
        for (const result of batchResults) {
          if (result.status === 'fulfilled') {
            results.push(result.value);
          } else {
            results.push({
              success: false,
              error: result.reason,
              source: 'api',
              metadata: {
                responseTime: 0,
                retryCount: 0,
                fromCache: false
              }
            });
          }
        }
      }
    }

    return results;
  }

  /**
   * Get cache statistics
   */
  static getCacheStats(): {
    size: number;
    hitRate: number;
    memoryUsage: number;
  } {
    const size = this.cache.size;
    
    // Calculate approximate memory usage
    let memoryUsage = 0;
    for (const [key, cached] of this.cache.entries()) {
      memoryUsage += key.length * 2; // Approximate string size
      memoryUsage += JSON.stringify(cached.data).length * 2;
      memoryUsage += 24; // Approximate object overhead
    }

    return {
      size,
      hitRate: 0, // Would need to track hits/misses to calculate
      memoryUsage
    };
  }
}

// Export convenience functions
export const handleSupabaseCall = APIErrorHandler.handleSupabaseCall.bind(APIErrorHandler);
export const handleAnthropicCall = APIErrorHandler.handleAnthropicCall.bind(APIErrorHandler);
export const handleGoogleOAuthCall = APIErrorHandler.handleGoogleOAuthCall.bind(APIErrorHandler);