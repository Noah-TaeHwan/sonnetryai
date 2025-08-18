/**
 * Persistent Logger - 페이지 새로고침에도 살아남는 로그 시스템
 */

interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  category: string;
  message: string;
  data?: any;
}

class PersistentLogger {
  private static instance: PersistentLogger;
  private readonly storageKey = 'sonnetry_debug_logs';
  private readonly maxLogs = 1000;

  static getInstance(): PersistentLogger {
    if (!PersistentLogger.instance) {
      PersistentLogger.instance = new PersistentLogger();
    }
    return PersistentLogger.instance;
  }

  private log(level: LogEntry['level'], category: string, message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      data
    };

    // Console 출력 (터미널에서 grep 가능하도록 특별한 prefix 추가)
    const consoleMessage = `${this.getEmoji(level)} [${new Date().toLocaleTimeString()}] [${category.toUpperCase()}] ${message}`;
    const terminalMessage = `🔍 SONNETRY_DEBUG: ${consoleMessage}`;
    
    if (data) {
      console[level](terminalMessage, data);
    } else {
      console[level](terminalMessage);
    }

    // localStorage 저장 (새로고침 후에도 유지)
    try {
      const existing = this.getLogs();
      existing.push(entry);
      
      // 최대 로그 수 제한
      if (existing.length > this.maxLogs) {
        existing.splice(0, existing.length - this.maxLogs);
      }
      
      localStorage.setItem(this.storageKey, JSON.stringify(existing));
      
      // Debug UI 패널에 실시간으로 로그 표시
      this.updateDebugUI(entry);
    } catch (error) {
      console.error('로그 저장 실패:', error);
    }

    // 서버 사이드 로깅 (터미널 출력) - 활성화됨
    this.sendToServer(entry);
  }

  private getEmoji(level: string): string {
    const emojis = {
      info: '📝',
      warn: '⚠️',
      error: '❌',
      debug: '🔍'
    };
    return emojis[level] || '📄';
  }

  private async sendToServer(entry: LogEntry) {
    try {
      // 개발 환경에서만 서버로 전송 (location.hostname으로 판단)
      const isDevelopment = typeof window !== 'undefined' && 
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        
      if (isDevelopment) {
        // 타임아웃 설정으로 무한 대기 방지
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1000); // 1초 타임아웃
        
        await fetch('/api/debuglog', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(entry),
          signal: controller.signal
        }).catch((error) => {
          // 서버 로그 실패는 조용히 무시 (클라이언트 동작에 영향 없음)
          // 단, 콘솔에는 디버깅용으로 한 번만 출력
          if (!this.hasLoggedServerError) {
            console.warn('🔇 터미널 로깅 비활성화됨 (서버 연결 실패)');
            this.hasLoggedServerError = true;
          }
        }).finally(() => {
          clearTimeout(timeoutId);
        });
      }
    } catch (error) {
      // 모든 서버 로깅 실패는 조용히 무시
    }
  }

  private hasLoggedServerError = false;

  // Public API
  info(category: string, message: string, data?: any) {
    this.log('info', category, message, data);
  }

  warn(category: string, message: string, data?: any) {
    this.log('warn', category, message, data);
  }

  error(category: string, message: string, data?: any) {
    this.log('error', category, message, data);
  }

  debug(category: string, message: string, data?: any) {
    this.log('debug', category, message, data);
  }

  // 저장된 로그 조회
  getLogs(): LogEntry[] {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('로그 조회 실패:', error);
      return [];
    }
  }

  // 로그 내보내기 (사용자가 복사할 수 있도록)
  exportLogs(): string {
    const logs = this.getLogs();
    return logs
      .map(log => `[${log.timestamp}] [${log.level.toUpperCase()}] [${log.category}] ${log.message}${log.data ? ' ' + JSON.stringify(log.data) : ''}`)
      .join('\n');
  }

  // 로그 초기화
  clearLogs() {
    try {
      localStorage.removeItem(this.storageKey);
      console.log('🗑️ 디버그 로그가 초기화되었습니다.');
    } catch (error) {
      console.error('로그 초기화 실패:', error);
    }
  }

  // 콘솔에 저장된 로그 출력
  showStoredLogs() {
    const logs = this.getLogs();
    console.log('📋 저장된 로그 (' + logs.length + '개):');
    console.log(this.exportLogs());
  }

  // Debug UI 패널에 로그 표시
  private updateDebugUI(entry: LogEntry) {
    try {
      const debugDisplay = document.getElementById('debug-log-display');
      if (debugDisplay) {
        const logElement = document.createElement('div');
        logElement.className = 'text-xs text-gray-300 border-b border-gray-700 pb-1';
        logElement.innerHTML = `
          <span class="text-gray-400">[${new Date(entry.timestamp).toLocaleTimeString()}]</span>
          <span class="text-purple-400">[${entry.category}]</span>
          <span class="text-white">${entry.message}</span>
        `;
        
        debugDisplay.appendChild(logElement);
        
        // 최대 10개 로그만 표시
        while (debugDisplay.children.length > 10) {
          debugDisplay.removeChild(debugDisplay.firstChild!);
        }
        
        // 자동 스크롤
        debugDisplay.scrollTop = debugDisplay.scrollHeight;
      }
    } catch (error) {
      // UI 업데이트 실패는 무시
    }
  }
}

// 전역 인스턴스
export const persistentLogger = PersistentLogger.getInstance();

// 전역 window 객체에 추가 (콘솔에서 직접 사용 가능)
if (typeof window !== 'undefined') {
  (window as any).debugLogs = {
    show: () => persistentLogger.showStoredLogs(),
    export: () => persistentLogger.exportLogs(),
    clear: () => persistentLogger.clearLogs(),
    count: () => persistentLogger.getLogs().length
  };
}