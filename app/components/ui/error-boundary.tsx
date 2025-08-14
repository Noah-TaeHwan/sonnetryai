import { Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw, Bug, Download } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
  allowRetry?: boolean;
  level?: 'page' | 'component' | 'feature';
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
  retryCount: number;
  isRetrying: boolean;
}

interface ErrorReport {
  error: Error;
  errorInfo: ErrorInfo;
  timestamp: number;
  url: string;
  userAgent: string;
  retryCount: number;
  level: string;
}

export class ErrorBoundary extends Component<Props, State> {
  private retryTimeoutId: NodeJS.Timeout | null = null;
  private maxRetries = 3;

  constructor(props: Props) {
    super(props);
    this.state = { 
      hasError: false, 
      retryCount: 0,
      isRetrying: false
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    
    // Log error details
    console.error('Error caught by boundary:', error, errorInfo);
    
    // Create error report
    const errorReport: ErrorReport = {
      error,
      errorInfo,
      timestamp: Date.now(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      retryCount: this.state.retryCount,
      level: this.props.level || 'component'
    };

    // Store error report locally
    this.storeErrorReport(errorReport);
    
    // Call custom error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Auto-retry for certain types of errors
    if (this.shouldAutoRetry(error) && this.state.retryCount < this.maxRetries) {
      this.scheduleRetry();
    }
  }

  private shouldAutoRetry(error: Error): boolean {
    // Auto-retry for network errors, chunk loading errors, etc.
    const retryableErrors = [
      'ChunkLoadError',
      'Loading chunk',
      'Loading CSS chunk',
      'NetworkError',
      'Failed to fetch'
    ];

    return retryableErrors.some(pattern => 
      error.name.includes(pattern) || error.message.includes(pattern)
    );
  }

  private scheduleRetry() {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
    }

    this.setState({ isRetrying: true });

    // Exponential backoff: 1s, 2s, 4s
    const delay = Math.pow(2, this.state.retryCount) * 1000;

    this.retryTimeoutId = setTimeout(() => {
      this.handleRetry();
    }, delay);
  }

  private handleRetry = () => {
    this.setState(prevState => ({
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      retryCount: prevState.retryCount + 1,
      isRetrying: false
    }));
  };

  private storeErrorReport(report: ErrorReport) {
    try {
      const existingReports = JSON.parse(localStorage.getItem('error-reports') || '[]');
      existingReports.push({
        ...report,
        error: {
          name: report.error.name,
          message: report.error.message,
          stack: report.error.stack
        }
      });
      
      // Keep only last 50 reports
      const recentReports = existingReports.slice(-50);
      localStorage.setItem('error-reports', JSON.stringify(recentReports));
    } catch (e) {
      console.warn('Failed to store error report:', e);
    }
  }

  private downloadErrorReport = () => {
    if (!this.state.error || !this.state.errorInfo) return;

    const report = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      error: {
        name: this.state.error.name,
        message: this.state.error.message,
        stack: this.state.error.stack
      },
      errorInfo: this.state.errorInfo,
      retryCount: this.state.retryCount
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `error-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  componentWillUnmount() {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error, errorInfo, retryCount, isRetrying } = this.state;
      const { allowRetry = true, showDetails = true, level = 'component' } = this.props;
      const canRetry = allowRetry && retryCount < this.maxRetries;

      return (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-6 max-w-2xl w-full">
            <div className="flex items-start gap-4">
              <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
              <div className="flex-1 space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-red-300">
                    {level === 'page' ? '페이지 오류' : '구성 요소 오류'}
                  </h3>
                  <p className="text-gray-300 text-sm mt-1">
                    {this.getErrorMessage(error)}
                  </p>
                </div>

                {retryCount > 0 && (
                  <div className="text-sm text-yellow-400">
                    자동 재시도 {retryCount}회 실행됨
                  </div>
                )}

                {isRetrying && (
                  <div className="flex items-center gap-2 text-sm text-blue-400">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    재시도 중...
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {canRetry && !isRetrying && (
                    <button
                      onClick={this.handleRetry}
                      className="px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-md text-sm transition-colors flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      다시 시도
                    </button>
                  )}
                  
                  <button
                    onClick={() => window.location.reload()}
                    className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-md text-sm transition-colors"
                  >
                    페이지 새로고침
                  </button>

                  {showDetails && error && (
                    <button
                      onClick={this.downloadErrorReport}
                      className="px-3 py-2 bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded-md text-sm transition-colors flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      오류 보고서 다운로드
                    </button>
                  )}
                </div>

                {showDetails && error && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm text-gray-400 hover:text-gray-300 flex items-center gap-2">
                      <Bug className="w-4 h-4" />
                      기술적 세부사항
                    </summary>
                    <div className="mt-3 space-y-2">
                      <div className="text-xs text-gray-500 bg-gray-900/50 p-3 rounded">
                        <div className="font-semibold text-red-400">오류:</div>
                        <div>{error.name}: {error.message}</div>
                      </div>
                      
                      {error.stack && (
                        <div className="text-xs text-gray-500 bg-gray-900/50 p-3 rounded overflow-auto max-h-40">
                          <div className="font-semibold text-red-400">스택 트레이스:</div>
                          <pre className="whitespace-pre-wrap">{error.stack}</pre>
                        </div>
                      )}
                      
                      {errorInfo && errorInfo.componentStack && (
                        <div className="text-xs text-gray-500 bg-gray-900/50 p-3 rounded overflow-auto max-h-40">
                          <div className="font-semibold text-red-400">컴포넌트 스택:</div>
                          <pre className="whitespace-pre-wrap">{errorInfo.componentStack}</pre>
                        </div>
                      )}
                    </div>
                  </details>
                )}

                <div className="text-xs text-gray-500 pt-2 border-t border-gray-700">
                  문제가 지속되면 페이지를 새로고침하거나 브라우저를 다시 시작해보세요.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }

  private getErrorMessage(error?: Error): string {
    if (!error) return '알 수 없는 오류가 발생했습니다.';

    // Provide user-friendly messages for common errors
    if (error.name === 'ChunkLoadError' || error.message.includes('Loading chunk')) {
      return '코드 로딩 중 오류가 발생했습니다. 네트워크 연결을 확인하고 페이지를 새로고침해주세요.';
    }

    if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
      return '네트워크 연결 오류가 발생했습니다. 인터넷 연결을 확인해주세요.';
    }

    if (error.message.includes('Permission denied')) {
      return '권한이 없습니다. 로그인 상태를 확인해주세요.';
    }

    if (error.message.includes('Quota exceeded')) {
      return '저장 공간이 부족합니다. 브라우저 데이터를 정리해주세요.';
    }

    return '예상치 못한 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
  }
}