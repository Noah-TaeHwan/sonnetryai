/**
 * Centralized logging utility for production-ready logging
 * Provides environment-aware logging with different log levels
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LoggerConfig {
  isDevelopment: boolean;
  enabledInProduction: LogLevel[];
}

class Logger {
  private config: LoggerConfig;

  constructor() {
    this.config = {
      isDevelopment: process.env.NODE_ENV === 'development',
      // In production, only log warnings and errors
      // In development, also disable debug logs to keep console clean
      enabledInProduction: ['warn', 'error']
    };
  }

  private shouldLog(level: LogLevel): boolean {
    // Never log debug messages to keep console clean
    if (level === 'debug') {
      return false;
    }
    
    if (this.config.isDevelopment) {
      return true;
    }
    return this.config.enabledInProduction.includes(level);
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    
    if (data) {
      return `${prefix} ${message}`;
    }
    return `${prefix} ${message}`;
  }

  debug(message: string, data?: any): void {
    if (this.shouldLog('debug')) {
      const formattedMessage = this.formatMessage('debug', message, data);
      if (data) {
        console.log(formattedMessage, data);
      } else {
        console.log(formattedMessage);
      }
    }
  }

  info(message: string, data?: any): void {
    if (this.shouldLog('info')) {
      const formattedMessage = this.formatMessage('info', message, data);
      if (data) {
        console.info(formattedMessage, data);
      } else {
        console.info(formattedMessage);
      }
    }
  }

  warn(message: string, data?: any): void {
    if (this.shouldLog('warn')) {
      const formattedMessage = this.formatMessage('warn', message, data);
      if (data) {
        console.warn(formattedMessage, data);
      } else {
        console.warn(formattedMessage);
      }
    }
  }

  error(message: string, error?: Error | any): void {
    if (this.shouldLog('error')) {
      const formattedMessage = this.formatMessage('error', message, error);
      
      // In production, you might want to send this to an error tracking service
      // like Sentry, LogRocket, etc.
      if (error instanceof Error) {
        console.error(formattedMessage, {
          message: error.message,
          stack: error.stack,
          name: error.name
        });
      } else if (error) {
        console.error(formattedMessage, error);
      } else {
        console.error(formattedMessage);
      }
      
      // TODO: Add error reporting service integration here
      // if (!this.config.isDevelopment) {
      //   Sentry.captureException(error);
      // }
    }
  }

  // Group related logs together
  group(label: string): void {
    if (this.config.isDevelopment && console.group) {
      console.group(label);
    }
  }

  groupEnd(): void {
    if (this.config.isDevelopment && console.groupEnd) {
      console.groupEnd();
    }
  }

  // Performance timing
  time(label: string): void {
    if (this.config.isDevelopment && console.time) {
      console.time(label);
    }
  }

  timeEnd(label: string): void {
    if (this.config.isDevelopment && console.timeEnd) {
      console.timeEnd(label);
    }
  }

  // Table display for development
  table(data: any): void {
    if (this.config.isDevelopment && console.table) {
      console.table(data);
    }
  }
}

// Export singleton instance
export const logger = new Logger();

// Export for testing or custom instances
export default Logger;

/**
 * Usage Examples:
 * 
 * import { logger } from '~/lib/logger';
 * 
 * // Debug logging (only in development)
 * logger.debug('Component rendered', { props });
 * 
 * // Info logging (only in development)
 * logger.info('User logged in', { userId });
 * 
 * // Warning logging (in both development and production)
 * logger.warn('API rate limit approaching', { remaining: 10 });
 * 
 * // Error logging (in both development and production)
 * logger.error('Failed to fetch data', error);
 * 
 * // Performance tracking (only in development)
 * logger.time('API Call');
 * await apiCall();
 * logger.timeEnd('API Call');
 * 
 * // Grouped logs (only in development)
 * logger.group('User Actions');
 * logger.debug('Action 1');
 * logger.debug('Action 2');
 * logger.groupEnd();
 */