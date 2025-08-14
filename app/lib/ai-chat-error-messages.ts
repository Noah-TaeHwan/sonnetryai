/**
 * User-friendly error messages for AI Chat
 * Provides localized, contextual error messages with recovery guidance
 */

interface ErrorMessageConfig {
  title: string;
  message: string;
  actions: string[];
  severity: 'info' | 'warning' | 'error' | 'critical';
  icon: string;
  recoveryTime?: string;
}

interface ErrorMessages {
  [key: string]: {
    ko: ErrorMessageConfig;
    en: ErrorMessageConfig;
  };
}

export const AI_CHAT_ERROR_MESSAGES: ErrorMessages = {
  // Network errors
  network_offline: {
    ko: {
      title: '오프라인 상태',
      message: '현재 인터넷 연결이 끊어진 상태입니다. 연결이 복구되면 자동으로 메시지가 전송됩니다.',
      actions: [
        '인터넷 연결을 확인해주세요',
        'Wi-Fi 또는 모바일 데이터를 확인해주세요',
        '연결이 복구되면 자동으로 재시도됩니다'
      ],
      severity: 'warning',
      icon: '📡',
      recoveryTime: '연결 복구 시 자동'
    },
    en: {
      title: 'Offline',
      message: 'You are currently offline. Your message will be sent automatically when connection is restored.',
      actions: [
        'Check your internet connection',
        'Verify Wi-Fi or mobile data',
        'Message will retry automatically when online'
      ],
      severity: 'warning',
      icon: '📡',
      recoveryTime: 'Auto when online'
    }
  },

  network_slow: {
    ko: {
      title: '연결 속도 저하',
      message: '네트워크 연결이 느려서 응답이 지연되고 있습니다.',
      actions: [
        '잠시 기다려주세요',
        '네트워크 연결을 확인해주세요',
        '더 간단한 질문으로 시도해보세요'
      ],
      severity: 'info',
      icon: '🐌',
      recoveryTime: '1-2분'
    },
    en: {
      title: 'Slow Connection',
      message: 'Network connection is slow, causing delayed responses.',
      actions: [
        'Please wait a moment',
        'Check your network connection',
        'Try with a simpler question'
      ],
      severity: 'info',
      icon: '🐌',
      recoveryTime: '1-2 minutes'
    }
  },

  network_timeout: {
    ko: {
      title: '연결 시간 초과',
      message: '서버 응답 시간이 초과되었습니다. 네트워크 상태를 확인하고 다시 시도해주세요.',
      actions: [
        '다시 시도해주세요',
        '네트워크 연결을 확인해주세요',
        '더 짧은 메시지로 시도해보세요'
      ],
      severity: 'warning',
      icon: '⏱️',
      recoveryTime: '즉시 재시도 가능'
    },
    en: {
      title: 'Connection Timeout',
      message: 'Server response timed out. Please check your network and try again.',
      actions: [
        'Try again',
        'Check your network connection',
        'Try with a shorter message'
      ],
      severity: 'warning',
      icon: '⏱️',
      recoveryTime: 'Retry immediately'
    }
  },

  // API errors
  api_rate_limit: {
    ko: {
      title: '사용량 한도 초과',
      message: 'AI 서비스 사용량이 일시적으로 많습니다. 잠시 후 다시 시도해주세요.',
      actions: [
        '1-2분 후 다시 시도해주세요',
        'Pro 플랜으로 업그레이드하여 더 높은 한도를 이용하세요',
        '더 간단한 질문으로 시도해보세요'
      ],
      severity: 'warning',
      icon: '🚦',
      recoveryTime: '1-2분 후'
    },
    en: {
      title: 'Rate Limit Exceeded',
      message: 'AI service usage is temporarily high. Please try again in a moment.',
      actions: [
        'Try again in 1-2 minutes',
        'Upgrade to Pro for higher limits',
        'Try with a simpler question'
      ],
      severity: 'warning',
      icon: '🚦',
      recoveryTime: 'In 1-2 minutes'
    }
  },

  api_server_error: {
    ko: {
      title: 'AI 서비스 오류',
      message: 'AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.',
      actions: [
        '잠시 후 다시 시도해주세요',
        '문제가 지속되면 고객지원에 문의해주세요',
        '페이지를 새로고침해보세요'
      ],
      severity: 'error',
      icon: '🔧',
      recoveryTime: '5-10분 후'
    },
    en: {
      title: 'AI Service Error',
      message: 'There is a temporary issue with the AI service. Please try again later.',
      actions: [
        'Try again later',
        'Contact support if the issue persists',
        'Try refreshing the page'
      ],
      severity: 'error',
      icon: '🔧',
      recoveryTime: 'In 5-10 minutes'
    }
  },

  api_authentication: {
    ko: {
      title: '인증 오류',
      message: 'AI 서비스 인증에 문제가 있습니다. 페이지를 새로고침하거나 다시 로그인해주세요.',
      actions: [
        '페이지를 새로고침해주세요',
        '다시 로그인해주세요',
        '문제가 지속되면 고객지원에 문의해주세요'
      ],
      severity: 'critical',
      icon: '🔐',
      recoveryTime: '즉시'
    },
    en: {
      title: 'Authentication Error',
      message: 'There is an authentication issue with the AI service. Please refresh or log in again.',
      actions: [
        'Refresh the page',
        'Log in again',
        'Contact support if the issue persists'
      ],
      severity: 'critical',
      icon: '🔐',
      recoveryTime: 'Immediately'
    }
  },

  // Streaming errors
  streaming_interrupted: {
    ko: {
      title: '응답 중단',
      message: '응답 전송 중 연결이 중단되었습니다. 부분적인 응답을 받았을 수 있습니다.',
      actions: [
        '다시 시도해주세요',
        '네트워크 연결을 확인해주세요',
        '더 짧은 질문으로 나누어 시도해보세요'
      ],
      severity: 'warning',
      icon: '📡',
      recoveryTime: '즉시 재시도 가능'
    },
    en: {
      title: 'Response Interrupted',
      message: 'Connection was interrupted while receiving response. You may have received a partial response.',
      actions: [
        'Try again',
        'Check your network connection',
        'Try breaking into shorter questions'
      ],
      severity: 'warning',
      icon: '📡',
      recoveryTime: 'Retry immediately'
    }
  },

  streaming_timeout: {
    ko: {
      title: '응답 시간 초과',
      message: '응답 생성 시간이 너무 오래 걸리고 있습니다. 더 간단한 질문으로 시도해보세요.',
      actions: [
        '더 간단하고 구체적인 질문으로 시도해주세요',
        '질문을 여러 개로 나누어 시도해보세요',
        '다시 시도해주세요'
      ],
      severity: 'warning',
      icon: '⏰',
      recoveryTime: '즉시 재시도 가능'
    },
    en: {
      title: 'Response Timeout',
      message: 'Response generation is taking too long. Try with a simpler question.',
      actions: [
        'Try with a simpler, more specific question',
        'Break your question into multiple parts',
        'Try again'
      ],
      severity: 'warning',
      icon: '⏰',
      recoveryTime: 'Retry immediately'
    }
  },

  // Usage limit errors
  usage_daily_limit: {
    ko: {
      title: '일일 사용량 초과',
      message: '오늘의 AI 채팅 사용량을 모두 사용했습니다. Pro 플랜으로 업그레이드하거나 내일 다시 이용해주세요.',
      actions: [
        'Pro 플랜으로 업그레이드하여 무제한 이용하세요',
        '내일 다시 이용해주세요',
        '다른 기능들은 계속 사용하실 수 있습니다'
      ],
      severity: 'warning',
      icon: '📊',
      recoveryTime: '내일 자동 리셋'
    },
    en: {
      title: 'Daily Limit Reached',
      message: 'You have used all your daily AI chat quota. Upgrade to Pro or try again tomorrow.',
      actions: [
        'Upgrade to Pro for unlimited usage',
        'Try again tomorrow',
        'Other features remain available'
      ],
      severity: 'warning',
      icon: '📊',
      recoveryTime: 'Resets tomorrow'
    }
  },

  usage_monthly_limit: {
    ko: {
      title: '월간 사용량 초과',
      message: '이번 달 AI 채팅 사용량을 모두 사용했습니다. Pro 플랜으로 업그레이드해주세요.',
      actions: [
        'Pro 플랜으로 업그레이드하여 무제한 이용하세요',
        '다음 달에 사용량이 리셋됩니다',
        '다른 기능들은 계속 사용하실 수 있습니다'
      ],
      severity: 'warning',
      icon: '📈',
      recoveryTime: '다음 달 리셋'
    },
    en: {
      title: 'Monthly Limit Reached',
      message: 'You have used all your monthly AI chat quota. Please upgrade to Pro.',
      actions: [
        'Upgrade to Pro for unlimited usage',
        'Quota resets next month',
        'Other features remain available'
      ],
      severity: 'warning',
      icon: '📈',
      recoveryTime: 'Resets next month'
    }
  },

  // Unknown errors
  unknown_error: {
    ko: {
      title: '예상치 못한 오류',
      message: '예상치 못한 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      actions: [
        '다시 시도해주세요',
        '페이지를 새로고침해주세요',
        '문제가 지속되면 고객지원에 문의해주세요'
      ],
      severity: 'error',
      icon: '❓',
      recoveryTime: '즉시 재시도 가능'
    },
    en: {
      title: 'Unexpected Error',
      message: 'An unexpected error occurred. Please try again in a moment.',
      actions: [
        'Try again',
        'Refresh the page',
        'Contact support if the issue persists'
      ],
      severity: 'error',
      icon: '❓',
      recoveryTime: 'Retry immediately'
    }
  },

  // Recovery success messages
  recovery_success: {
    ko: {
      title: '연결 복구됨',
      message: '네트워크 연결이 복구되었습니다. 저장된 메시지를 전송하고 있습니다.',
      actions: [
        '메시지가 자동으로 전송됩니다',
        '정상적으로 AI 채팅을 이용하실 수 있습니다'
      ],
      severity: 'info',
      icon: '✅',
      recoveryTime: '즉시'
    },
    en: {
      title: 'Connection Restored',
      message: 'Network connection has been restored. Sending saved messages.',
      actions: [
        'Messages will be sent automatically',
        'You can now use AI chat normally'
      ],
      severity: 'info',
      icon: '✅',
      recoveryTime: 'Immediately'
    }
  },

  // Graceful degradation messages
  graceful_degradation: {
    ko: {
      title: 'AI 서비스 제한 모드',
      message: 'AI 서비스에 일시적인 문제가 있어 제한된 기능으로 동작합니다. 기본적인 도움말을 제공합니다.',
      actions: [
        '기본적인 글쓰기 조언을 받으실 수 있습니다',
        '잠시 후 다시 시도하면 전체 기능을 이용하실 수 있습니다',
        '다른 기능들은 정상적으로 작동합니다'
      ],
      severity: 'info',
      icon: '🔄',
      recoveryTime: '5-10분 후 정상화'
    },
    en: {
      title: 'AI Service Limited Mode',
      message: 'AI service is temporarily limited due to technical issues. Basic assistance is available.',
      actions: [
        'Basic writing advice is available',
        'Try again later for full functionality',
        'Other features work normally'
      ],
      severity: 'info',
      icon: '🔄',
      recoveryTime: 'Normal in 5-10 minutes'
    }
  }
};

/**
 * Get localized error message
 */
export function getErrorMessage(
  errorType: string,
  language: 'ko' | 'en' = 'ko',
  customContext?: Partial<ErrorMessageConfig>
): ErrorMessageConfig {
  const errorConfig = AI_CHAT_ERROR_MESSAGES[errorType];
  
  if (!errorConfig) {
    // Fallback to unknown error
    return AI_CHAT_ERROR_MESSAGES.unknown_error[language];
  }
  
  const baseMessage = errorConfig[language];
  
  // Apply custom context if provided
  if (customContext) {
    return {
      ...baseMessage,
      ...customContext
    };
  }
  
  return baseMessage;
}

/**
 * Format error message for display
 */
export function formatErrorMessage(
  errorType: string,
  language: 'ko' | 'en' = 'ko',
  includeActions: boolean = true,
  includeRecoveryTime: boolean = true
): string {
  const config = getErrorMessage(errorType, language);
  
  let message = `${config.icon} **${config.title}**\n\n${config.message}`;
  
  if (includeActions && config.actions.length > 0) {
    message += '\n\n**해결 방법:**\n';
    config.actions.forEach((action, index) => {
      message += `${index + 1}. ${action}\n`;
    });
  }
  
  if (includeRecoveryTime && config.recoveryTime) {
    message += `\n⏱️ **예상 복구 시간:** ${config.recoveryTime}`;
  }
  
  return message;
}

/**
 * Get error severity color
 */
export function getErrorSeverityColor(severity: string): string {
  switch (severity) {
    case 'info':
      return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'warning':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'error':
      return 'text-red-600 bg-red-50 border-red-200';
    case 'critical':
      return 'text-red-800 bg-red-100 border-red-300';
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

/**
 * Get suggested retry delay based on error type
 */
export function getRetryDelay(errorType: string): number {
  switch (errorType) {
    case 'network_timeout':
    case 'streaming_interrupted':
      return 1000; // 1 second
    case 'network_slow':
      return 3000; // 3 seconds
    case 'api_rate_limit':
      return 60000; // 1 minute
    case 'api_server_error':
      return 10000; // 10 seconds
    case 'streaming_timeout':
      return 2000; // 2 seconds
    default:
      return 5000; // 5 seconds
  }
}

/**
 * Check if error type is retryable
 */
export function isRetryableError(errorType: string): boolean {
  const nonRetryableErrors = [
    'api_authentication',
    'usage_daily_limit',
    'usage_monthly_limit'
  ];
  
  return !nonRetryableErrors.includes(errorType);
}

/**
 * Get maximum retry attempts for error type
 */
export function getMaxRetries(errorType: string): number {
  switch (errorType) {
    case 'network_offline':
      return 0; // Don't retry offline, queue instead
    case 'api_rate_limit':
      return 2; // Limited retries for rate limits
    case 'streaming_interrupted':
    case 'streaming_timeout':
      return 2; // Limited retries for streaming issues
    case 'network_timeout':
    case 'api_server_error':
      return 3; // Standard retries
    default:
      return 1; // Conservative default
  }
}