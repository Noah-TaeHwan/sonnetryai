/**
 * Cultural Localization Configuration
 * Handles culture-specific formatting and conventions
 */

export type SupportedLocale = 'en' | 'ko';

export interface CulturalConfig {
  locale: SupportedLocale;
  dateFormat: string;
  timeFormat: string;
  numberFormat: Intl.NumberFormatOptions;
  currencyFormat: Intl.NumberFormatOptions;
  relativeTimeFormat: Intl.RelativeTimeFormatOptions;
  pluralRules: Intl.PluralRulesOptions;
  collation: Intl.CollatorOptions;
}

export const CULTURAL_CONFIGS: Record<SupportedLocale, CulturalConfig> = {
  en: {
    locale: 'en',
    dateFormat: 'MM/dd/yyyy',
    timeFormat: 'h:mm a',
    numberFormat: {
      notation: 'standard',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    },
    currencyFormat: {
      style: 'currency',
      currency: 'USD',
      notation: 'standard'
    },
    relativeTimeFormat: {
      numeric: 'auto',
      style: 'long'
    },
    pluralRules: {
      type: 'cardinal'
    },
    collation: {
      sensitivity: 'base',
      numeric: true
    }
  },
  ko: {
    locale: 'ko',
    dateFormat: 'yyyy년 MM월 dd일',
    timeFormat: 'HH:mm',
    numberFormat: {
      notation: 'standard',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    },
    currencyFormat: {
      style: 'currency',
      currency: 'KRW',
      notation: 'standard'
    },
    relativeTimeFormat: {
      numeric: 'auto',
      style: 'long'
    },
    pluralRules: {
      type: 'cardinal'
    },
    collation: {
      sensitivity: 'base',
      numeric: true
    }
  }
};

export class CulturalFormatter {
  private config: CulturalConfig;
  private dateFormatter: Intl.DateTimeFormat;
  private timeFormatter: Intl.DateTimeFormat;
  private numberFormatter: Intl.NumberFormat;
  private currencyFormatter: Intl.NumberFormat;
  private relativeTimeFormatter: Intl.RelativeTimeFormat;
  private collator: Intl.Collator;

  constructor(locale: SupportedLocale) {
    this.config = CULTURAL_CONFIGS[locale];
    
    this.dateFormatter = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });

    this.timeFormatter = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: locale === 'en'
    });

    this.numberFormatter = new Intl.NumberFormat(locale, this.config.numberFormat);
    this.currencyFormatter = new Intl.NumberFormat(locale, this.config.currencyFormat);
    this.relativeTimeFormatter = new Intl.RelativeTimeFormat(locale, this.config.relativeTimeFormat);
    this.collator = new Intl.Collator(locale, this.config.collation);
  }

  formatDate(date: Date): string {
    if (this.config.locale === 'ko') {
      return this.dateFormatter.format(date);
    } else {
      return this.dateFormatter.format(date);
    }
  }

  formatTime(date: Date): string {
    return this.timeFormatter.format(date);
  }

  formatDateTime(date: Date): string {
    if (this.config.locale === 'ko') {
      return `${this.formatDate(date)} ${this.formatTime(date)}`;
    } else {
      return `${this.formatDate(date)} ${this.formatTime(date)}`;
    }
  }

  formatNumber(num: number): string {
    return this.numberFormatter.format(num);
  }

  formatCurrency(amount: number): string {
    return this.currencyFormatter.format(amount);
  }

  formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit): string {
    return this.relativeTimeFormatter.format(value, unit);
  }

  formatWordCount(count: number): string {
    if (this.config.locale === 'ko') {
      return `${this.formatNumber(count)}단어`;
    } else {
      return `${this.formatNumber(count)} word${count !== 1 ? 's' : ''}`;
    }
  }

  formatPageCount(count: number): string {
    if (this.config.locale === 'ko') {
      return `${this.formatNumber(count)}페이지`;
    } else {
      return `${this.formatNumber(count)} page${count !== 1 ? 's' : ''}`;
    }
  }

  formatFileSize(bytes: number): string {
    const units = this.config.locale === 'ko' 
      ? ['바이트', 'KB', 'MB', 'GB'] 
      : ['bytes', 'KB', 'MB', 'GB'];
    
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    const formattedSize = unitIndex === 0 
      ? size.toString() 
      : size.toFixed(1);
    
    return `${formattedSize}${units[unitIndex]}`;
  }

  formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (this.config.locale === 'ko') {
      if (hours > 0) {
        return `${hours}시간 ${mins}분`;
      } else {
        return `${mins}분`;
      }
    } else {
      if (hours > 0) {
        return `${hours}h ${mins}m`;
      } else {
        return `${mins}m`;
      }
    }
  }

  formatPercentage(value: number, decimals = 1): string {
    const formatted = (value * 100).toFixed(decimals);
    return `${formatted}%`;
  }

  compareStrings(a: string, b: string): number {
    return this.collator.compare(a, b);
  }

  sortStrings(strings: string[]): string[] {
    return strings.sort(this.collator.compare);
  }

  formatRelativeDate(date: Date): string {
    const now = new Date();
    const diffInMs = date.getTime() - now.getTime();
    const diffInMinutes = Math.round(diffInMs / (1000 * 60));
    const diffInHours = Math.round(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.round(diffInMs / (1000 * 60 * 60 * 24));

    if (Math.abs(diffInMinutes) < 1) {
      return this.config.locale === 'ko' ? '방금 전' : 'just now';
    } else if (Math.abs(diffInMinutes) < 60) {
      return this.formatRelativeTime(diffInMinutes, 'minute');
    } else if (Math.abs(diffInHours) < 24) {
      return this.formatRelativeTime(diffInHours, 'hour');
    } else if (Math.abs(diffInDays) < 7) {
      return this.formatRelativeTime(diffInDays, 'day');
    } else {
      return this.formatDate(date);
    }
  }

  formatWritingSpeed(wpm: number): string {
    if (this.config.locale === 'ko') {
      return `분당 ${this.formatNumber(wpm)}단어`;
    } else {
      return `${this.formatNumber(wpm)} WPM`;
    }
  }

  formatProgress(current: number, total: number): string {
    const percentage = (current / total) * 100;
    
    if (this.config.locale === 'ko') {
      return `${this.formatNumber(current)}/${this.formatNumber(total)} (${percentage.toFixed(1)}%)`;
    } else {
      return `${this.formatNumber(current)} of ${this.formatNumber(total)} (${percentage.toFixed(1)}%)`;
    }
  }

  getOrdinalNumber(num: number): string {
    if (this.config.locale === 'ko') {
      return `제${num}`;
    } else {
      const suffix = ['th', 'st', 'nd', 'rd'][num % 10] || 'th';
      if (num % 100 >= 11 && num % 100 <= 13) {
        return `${num}th`;
      }
      return `${num}${suffix}`;
    }
  }

  formatChapterTitle(chapterNumber: number, title?: string): string {
    if (this.config.locale === 'ko') {
      const chapterText = `제${chapterNumber}장`;
      return title ? `${chapterText} - ${title}` : chapterText;
    } else {
      const chapterText = `Chapter ${chapterNumber}`;
      return title ? `${chapterText} - ${title}` : chapterText;
    }
  }

  formatErrorMessage(error: string, context?: string): string {
    if (this.config.locale === 'ko') {
      return context ? `${context}에서 오류가 발생했습니다: ${error}` : `오류: ${error}`;
    } else {
      return context ? `Error in ${context}: ${error}` : `Error: ${error}`;
    }
  }

  formatSuccessMessage(action: string): string {
    if (this.config.locale === 'ko') {
      return `${action}이(가) 성공적으로 완료되었습니다.`;
    } else {
      return `${action} completed successfully.`;
    }
  }

  formatLoadingMessage(action: string): string {
    if (this.config.locale === 'ko') {
      return `${action} 중...`;
    } else {
      return `${action}...`;
    }
  }
}

// Utility functions for common formatting needs
export function createFormatter(locale: SupportedLocale): CulturalFormatter {
  return new CulturalFormatter(locale);
}

export function formatDateForLocale(date: Date, locale: SupportedLocale): string {
  return createFormatter(locale).formatDate(date);
}

export function formatNumberForLocale(num: number, locale: SupportedLocale): string {
  return createFormatter(locale).formatNumber(num);
}

export function formatCurrencyForLocale(amount: number, locale: SupportedLocale): string {
  return createFormatter(locale).formatCurrency(amount);
}

export function formatWordCountForLocale(count: number, locale: SupportedLocale): string {
  return createFormatter(locale).formatWordCount(count);
}

// AI Response Language Configuration
export interface AILanguageConfig {
  locale: SupportedLocale;
  systemPromptSuffix: string;
  responseStyle: string;
  culturalContext: string;
}

export const AI_LANGUAGE_CONFIGS: Record<SupportedLocale, AILanguageConfig> = {
  en: {
    locale: 'en',
    systemPromptSuffix: 'Please respond in English with a professional and helpful tone.',
    responseStyle: 'professional, clear, and concise',
    culturalContext: 'Western writing conventions and storytelling traditions'
  },
  ko: {
    locale: 'ko',
    systemPromptSuffix: '한국어로 정중하고 도움이 되는 톤으로 응답해주세요.',
    responseStyle: '정중하고 명확하며 간결한 한국어',
    culturalContext: '한국의 글쓰기 관습과 웹소설 전통을 고려한 응답'
  }
};

export function getAILanguageConfig(locale: SupportedLocale): AILanguageConfig {
  return AI_LANGUAGE_CONFIGS[locale];
}