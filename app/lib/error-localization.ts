/**
 * Error Message Localization
 * Provides localized error messages for all system errors
 */

import type { SupportedLocale } from './cultural-localization';

export interface LocalizedError {
  code: string;
  message: string;
  description?: string;
  action?: string;
}

export type ErrorCategory = 
  | 'network'
  | 'authentication'
  | 'authorization'
  | 'validation'
  | 'file'
  | 'ai'
  | 'subscription'
  | 'database'
  | 'system';

export const ERROR_MESSAGES: Record<SupportedLocale, Record<string, LocalizedError>> = {
  en: {
    // Network errors
    'NETWORK_ERROR': {
      code: 'NETWORK_ERROR',
      message: 'Network connection error',
      description: 'Unable to connect to the server. Please check your internet connection.',
      action: 'Try again'
    },
    'TIMEOUT_ERROR': {
      code: 'TIMEOUT_ERROR',
      message: 'Request timed out',
      description: 'The request took too long to complete.',
      action: 'Try again'
    },
    'SERVER_ERROR': {
      code: 'SERVER_ERROR',
      message: 'Server error',
      description: 'An unexpected error occurred on the server.',
      action: 'Try again later'
    },

    // Authentication errors
    'AUTH_INVALID_CREDENTIALS': {
      code: 'AUTH_INVALID_CREDENTIALS',
      message: 'Invalid email or password',
      description: 'The email or password you entered is incorrect.',
      action: 'Check your credentials'
    },
    'AUTH_USER_NOT_FOUND': {
      code: 'AUTH_USER_NOT_FOUND',
      message: 'User not found',
      description: 'No account found with this email address.',
      action: 'Sign up for a new account'
    },
    'AUTH_EMAIL_ALREADY_EXISTS': {
      code: 'AUTH_EMAIL_ALREADY_EXISTS',
      message: 'Email already registered',
      description: 'An account with this email already exists.',
      action: 'Try logging in instead'
    },
    'AUTH_WEAK_PASSWORD': {
      code: 'AUTH_WEAK_PASSWORD',
      message: 'Password too weak',
      description: 'Password must be at least 8 characters long.',
      action: 'Choose a stronger password'
    },
    'AUTH_SESSION_EXPIRED': {
      code: 'AUTH_SESSION_EXPIRED',
      message: 'Session expired',
      description: 'Your session has expired. Please log in again.',
      action: 'Log in again'
    },

    // Authorization errors
    'AUTH_INSUFFICIENT_PERMISSIONS': {
      code: 'AUTH_INSUFFICIENT_PERMISSIONS',
      message: 'Insufficient permissions',
      description: 'You do not have permission to perform this action.',
      action: 'Contact support'
    },
    'AUTH_SUBSCRIPTION_REQUIRED': {
      code: 'AUTH_SUBSCRIPTION_REQUIRED',
      message: 'Subscription required',
      description: 'This feature requires a Pro subscription.',
      action: 'Upgrade to Pro'
    },

    // Validation errors
    'VALIDATION_REQUIRED_FIELD': {
      code: 'VALIDATION_REQUIRED_FIELD',
      message: 'Required field missing',
      description: 'Please fill in all required fields.',
      action: 'Complete the form'
    },
    'VALIDATION_INVALID_EMAIL': {
      code: 'VALIDATION_INVALID_EMAIL',
      message: 'Invalid email format',
      description: 'Please enter a valid email address.',
      action: 'Check email format'
    },
    'VALIDATION_FILE_TOO_LARGE': {
      code: 'VALIDATION_FILE_TOO_LARGE',
      message: 'File too large',
      description: 'File size must be less than 50MB.',
      action: 'Choose a smaller file'
    },

    // File errors
    'FILE_UPLOAD_FAILED': {
      code: 'FILE_UPLOAD_FAILED',
      message: 'File upload failed',
      description: 'Unable to upload the file. Please try again.',
      action: 'Try uploading again'
    },
    'FILE_UNSUPPORTED_FORMAT': {
      code: 'FILE_UNSUPPORTED_FORMAT',
      message: 'Unsupported file format',
      description: 'Only .docx, .txt, and .md files are supported.',
      action: 'Convert to supported format'
    },
    'FILE_CORRUPTED': {
      code: 'FILE_CORRUPTED',
      message: 'File corrupted',
      description: 'The file appears to be corrupted or damaged.',
      action: 'Try a different file'
    },

    // AI errors
    'AI_SERVICE_UNAVAILABLE': {
      code: 'AI_SERVICE_UNAVAILABLE',
      message: 'AI service unavailable',
      description: 'The AI service is temporarily unavailable.',
      action: 'Try again later'
    },
    'AI_QUOTA_EXCEEDED': {
      code: 'AI_QUOTA_EXCEEDED',
      message: 'Daily AI usage limit reached',
      description: 'You have reached your daily AI usage limit.',
      action: 'Upgrade or wait until tomorrow'
    },
    'AI_ANALYSIS_FAILED': {
      code: 'AI_ANALYSIS_FAILED',
      message: 'AI analysis failed',
      description: 'Unable to analyze the document with AI.',
      action: 'Try again or contact support'
    },
    'AI_GENERATION_FAILED': {
      code: 'AI_GENERATION_FAILED',
      message: 'AI generation failed',
      description: 'Unable to generate AI content.',
      action: 'Try again with different input'
    },

    // Subscription errors
    'SUBSCRIPTION_PAYMENT_FAILED': {
      code: 'SUBSCRIPTION_PAYMENT_FAILED',
      message: 'Payment failed',
      description: 'Unable to process payment. Please check your payment method.',
      action: 'Update payment method'
    },
    'SUBSCRIPTION_CANCELLED': {
      code: 'SUBSCRIPTION_CANCELLED',
      message: 'Subscription cancelled',
      description: 'Your subscription has been cancelled.',
      action: 'Resubscribe to continue'
    },
    'SUBSCRIPTION_EXPIRED': {
      code: 'SUBSCRIPTION_EXPIRED',
      message: 'Subscription expired',
      description: 'Your subscription has expired.',
      action: 'Renew subscription'
    },

    // Database errors
    'DATABASE_CONNECTION_ERROR': {
      code: 'DATABASE_CONNECTION_ERROR',
      message: 'Database connection error',
      description: 'Unable to connect to the database.',
      action: 'Try again later'
    },
    'DATABASE_SAVE_FAILED': {
      code: 'DATABASE_SAVE_FAILED',
      message: 'Save failed',
      description: 'Unable to save your changes.',
      action: 'Try saving again'
    },

    // System errors
    'SYSTEM_MAINTENANCE': {
      code: 'SYSTEM_MAINTENANCE',
      message: 'System maintenance',
      description: 'The system is currently under maintenance.',
      action: 'Try again later'
    },
    'SYSTEM_OVERLOADED': {
      code: 'SYSTEM_OVERLOADED',
      message: 'System overloaded',
      description: 'The system is experiencing high traffic.',
      action: 'Try again in a few minutes'
    }
  },

  ko: {
    // Network errors
    'NETWORK_ERROR': {
      code: 'NETWORK_ERROR',
      message: '네트워크 연결 오류',
      description: '서버에 연결할 수 없습니다. 인터넷 연결을 확인해주세요.',
      action: '다시 시도'
    },
    'TIMEOUT_ERROR': {
      code: 'TIMEOUT_ERROR',
      message: '요청 시간 초과',
      description: '요청 처리 시간이 너무 오래 걸렸습니다.',
      action: '다시 시도'
    },
    'SERVER_ERROR': {
      code: 'SERVER_ERROR',
      message: '서버 오류',
      description: '서버에서 예상치 못한 오류가 발생했습니다.',
      action: '나중에 다시 시도'
    },

    // Authentication errors
    'AUTH_INVALID_CREDENTIALS': {
      code: 'AUTH_INVALID_CREDENTIALS',
      message: '이메일 또는 비밀번호가 잘못되었습니다',
      description: '입력하신 이메일 또는 비밀번호가 올바르지 않습니다.',
      action: '로그인 정보 확인'
    },
    'AUTH_USER_NOT_FOUND': {
      code: 'AUTH_USER_NOT_FOUND',
      message: '사용자를 찾을 수 없습니다',
      description: '이 이메일 주소로 등록된 계정이 없습니다.',
      action: '새 계정 만들기'
    },
    'AUTH_EMAIL_ALREADY_EXISTS': {
      code: 'AUTH_EMAIL_ALREADY_EXISTS',
      message: '이미 등록된 이메일입니다',
      description: '이 이메일로 이미 계정이 존재합니다.',
      action: '로그인 시도'
    },
    'AUTH_WEAK_PASSWORD': {
      code: 'AUTH_WEAK_PASSWORD',
      message: '비밀번호가 너무 약합니다',
      description: '비밀번호는 최소 8자 이상이어야 합니다.',
      action: '더 강한 비밀번호 선택'
    },
    'AUTH_SESSION_EXPIRED': {
      code: 'AUTH_SESSION_EXPIRED',
      message: '세션이 만료되었습니다',
      description: '세션이 만료되었습니다. 다시 로그인해주세요.',
      action: '다시 로그인'
    },

    // Authorization errors
    'AUTH_INSUFFICIENT_PERMISSIONS': {
      code: 'AUTH_INSUFFICIENT_PERMISSIONS',
      message: '권한이 부족합니다',
      description: '이 작업을 수행할 권한이 없습니다.',
      action: '지원팀 문의'
    },
    'AUTH_SUBSCRIPTION_REQUIRED': {
      code: 'AUTH_SUBSCRIPTION_REQUIRED',
      message: '구독이 필요합니다',
      description: '이 기능을 사용하려면 Pro 구독이 필요합니다.',
      action: 'Pro로 업그레이드'
    },

    // Validation errors
    'VALIDATION_REQUIRED_FIELD': {
      code: 'VALIDATION_REQUIRED_FIELD',
      message: '필수 항목이 누락되었습니다',
      description: '모든 필수 항목을 입력해주세요.',
      action: '양식 완성'
    },
    'VALIDATION_INVALID_EMAIL': {
      code: 'VALIDATION_INVALID_EMAIL',
      message: '이메일 형식이 올바르지 않습니다',
      description: '올바른 이메일 주소를 입력해주세요.',
      action: '이메일 형식 확인'
    },
    'VALIDATION_FILE_TOO_LARGE': {
      code: 'VALIDATION_FILE_TOO_LARGE',
      message: '파일이 너무 큽니다',
      description: '파일 크기는 50MB 미만이어야 합니다.',
      action: '더 작은 파일 선택'
    },

    // File errors
    'FILE_UPLOAD_FAILED': {
      code: 'FILE_UPLOAD_FAILED',
      message: '파일 업로드 실패',
      description: '파일을 업로드할 수 없습니다. 다시 시도해주세요.',
      action: '다시 업로드 시도'
    },
    'FILE_UNSUPPORTED_FORMAT': {
      code: 'FILE_UNSUPPORTED_FORMAT',
      message: '지원하지 않는 파일 형식',
      description: '.docx, .txt, .md 파일만 지원됩니다.',
      action: '지원되는 형식으로 변환'
    },
    'FILE_CORRUPTED': {
      code: 'FILE_CORRUPTED',
      message: '파일이 손상되었습니다',
      description: '파일이 손상되었거나 깨진 것 같습니다.',
      action: '다른 파일 시도'
    },

    // AI errors
    'AI_SERVICE_UNAVAILABLE': {
      code: 'AI_SERVICE_UNAVAILABLE',
      message: 'AI 서비스를 사용할 수 없습니다',
      description: 'AI 서비스가 일시적으로 사용할 수 없습니다.',
      action: '나중에 다시 시도'
    },
    'AI_QUOTA_EXCEEDED': {
      code: 'AI_QUOTA_EXCEEDED',
      message: '일일 AI 사용량 한도 초과',
      description: '오늘의 AI 사용량 한도에 도달했습니다.',
      action: '업그레이드 또는 내일 다시 시도'
    },
    'AI_ANALYSIS_FAILED': {
      code: 'AI_ANALYSIS_FAILED',
      message: 'AI 분석 실패',
      description: 'AI로 문서를 분석할 수 없습니다.',
      action: '다시 시도 또는 지원팀 문의'
    },
    'AI_GENERATION_FAILED': {
      code: 'AI_GENERATION_FAILED',
      message: 'AI 생성 실패',
      description: 'AI 콘텐츠를 생성할 수 없습니다.',
      action: '다른 입력으로 다시 시도'
    },

    // Subscription errors
    'SUBSCRIPTION_PAYMENT_FAILED': {
      code: 'SUBSCRIPTION_PAYMENT_FAILED',
      message: '결제 실패',
      description: '결제를 처리할 수 없습니다. 결제 방법을 확인해주세요.',
      action: '결제 방법 업데이트'
    },
    'SUBSCRIPTION_CANCELLED': {
      code: 'SUBSCRIPTION_CANCELLED',
      message: '구독이 취소되었습니다',
      description: '구독이 취소되었습니다.',
      action: '다시 구독하여 계속 사용'
    },
    'SUBSCRIPTION_EXPIRED': {
      code: 'SUBSCRIPTION_EXPIRED',
      message: '구독이 만료되었습니다',
      description: '구독이 만료되었습니다.',
      action: '구독 갱신'
    },

    // Database errors
    'DATABASE_CONNECTION_ERROR': {
      code: 'DATABASE_CONNECTION_ERROR',
      message: '데이터베이스 연결 오류',
      description: '데이터베이스에 연결할 수 없습니다.',
      action: '나중에 다시 시도'
    },
    'DATABASE_SAVE_FAILED': {
      code: 'DATABASE_SAVE_FAILED',
      message: '저장 실패',
      description: '변경사항을 저장할 수 없습니다.',
      action: '다시 저장 시도'
    },

    // System errors
    'SYSTEM_MAINTENANCE': {
      code: 'SYSTEM_MAINTENANCE',
      message: '시스템 점검 중',
      description: '현재 시스템 점검 중입니다.',
      action: '나중에 다시 시도'
    },
    'SYSTEM_OVERLOADED': {
      code: 'SYSTEM_OVERLOADED',
      message: '시스템 과부하',
      description: '시스템에 높은 트래픽이 발생하고 있습니다.',
      action: '몇 분 후 다시 시도'
    }
  }
};

export class ErrorLocalizer {
  private locale: SupportedLocale;

  constructor(locale: SupportedLocale) {
    this.locale = locale;
  }

  getLocalizedError(errorCode: string, fallbackMessage?: string): LocalizedError {
    const localizedErrors = ERROR_MESSAGES[this.locale];
    
    if (localizedErrors[errorCode]) {
      return localizedErrors[errorCode];
    }

    // Fallback to generic error
    const genericError: LocalizedError = {
      code: 'UNKNOWN_ERROR',
      message: fallbackMessage || (this.locale === 'ko' ? '알 수 없는 오류' : 'Unknown error'),
      description: this.locale === 'ko' 
        ? '예상치 못한 오류가 발생했습니다.' 
        : 'An unexpected error occurred.',
      action: this.locale === 'ko' ? '다시 시도' : 'Try again'
    };

    return genericError;
  }

  formatError(error: Error | string, context?: string): LocalizedError {
    let errorCode = 'UNKNOWN_ERROR';
    let message = typeof error === 'string' ? error : error.message;

    // Try to extract error code from message
    if (message.includes('NETWORK_ERROR') || message.includes('fetch')) {
      errorCode = 'NETWORK_ERROR';
    } else if (message.includes('timeout')) {
      errorCode = 'TIMEOUT_ERROR';
    } else if (message.includes('unauthorized') || message.includes('401')) {
      errorCode = 'AUTH_SESSION_EXPIRED';
    } else if (message.includes('forbidden') || message.includes('403')) {
      errorCode = 'AUTH_INSUFFICIENT_PERMISSIONS';
    } else if (message.includes('not found') || message.includes('404')) {
      errorCode = 'AUTH_USER_NOT_FOUND';
    } else if (message.includes('file too large')) {
      errorCode = 'VALIDATION_FILE_TOO_LARGE';
    } else if (message.includes('unsupported format')) {
      errorCode = 'FILE_UNSUPPORTED_FORMAT';
    }

    const localizedError = this.getLocalizedError(errorCode, message);

    // Add context if provided
    if (context) {
      const contextPrefix = this.locale === 'ko' 
        ? `${context}에서 ` 
        : `${context}: `;
      localizedError.message = contextPrefix + localizedError.message;
    }

    return localizedError;
  }

  getErrorsByCategory(category: ErrorCategory): LocalizedError[] {
    const localizedErrors = ERROR_MESSAGES[this.locale];
    const categoryPrefixes: Record<ErrorCategory, string[]> = {
      network: ['NETWORK_', 'TIMEOUT_', 'SERVER_'],
      authentication: ['AUTH_INVALID_', 'AUTH_USER_', 'AUTH_EMAIL_', 'AUTH_WEAK_', 'AUTH_SESSION_'],
      authorization: ['AUTH_INSUFFICIENT_', 'AUTH_SUBSCRIPTION_'],
      validation: ['VALIDATION_'],
      file: ['FILE_'],
      ai: ['AI_'],
      subscription: ['SUBSCRIPTION_'],
      database: ['DATABASE_'],
      system: ['SYSTEM_']
    };

    const prefixes = categoryPrefixes[category] || [];
    const errors: LocalizedError[] = [];

    for (const [code, error] of Object.entries(localizedErrors)) {
      if (prefixes.some(prefix => code.startsWith(prefix))) {
        errors.push(error);
      }
    }

    return errors;
  }
}

// Utility functions
export function createErrorLocalizer(locale: SupportedLocale): ErrorLocalizer {
  return new ErrorLocalizer(locale);
}

export function getLocalizedError(errorCode: string, locale: SupportedLocale, fallbackMessage?: string): LocalizedError {
  return createErrorLocalizer(locale).getLocalizedError(errorCode, fallbackMessage);
}

export function formatErrorForLocale(error: Error | string, locale: SupportedLocale, context?: string): LocalizedError {
  return createErrorLocalizer(locale).formatError(error, context);
}