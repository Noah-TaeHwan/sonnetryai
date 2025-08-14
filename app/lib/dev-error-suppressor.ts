/**
 * Development error suppressor
 * Suppresses known database errors in development environment
 */

export class DevErrorSuppressor {
  private static suppressedErrors = new Set<string>();
  private static originalConsoleError = console.error;

  static init() {
    if (process.env.NODE_ENV !== 'development') {
      return;
    }

    // Override console.error to suppress known development errors
    console.error = (...args: any[]) => {
      const errorMessage = args.join(' ');
      
      // Check if this is a known database error we want to suppress
      if (this.shouldSuppressError(errorMessage)) {
        // Only log once per error type
        const errorKey = this.getErrorKey(errorMessage);
        if (!this.suppressedErrors.has(errorKey)) {
          this.suppressedErrors.add(errorKey);
          this.originalConsoleError(
            `[DEV] Suppressing database error (table/column doesn't exist):`,
            errorKey
          );
        }
        return;
      }

      // Log other errors normally
      this.originalConsoleError(...args);
    };
  }

  private static shouldSuppressError(message: string): boolean {
    const suppressPatterns = [
      'Could not find the table',
      'typing_sessions',
      'user_ai_preferences', 
      'column chat_sessions.category does not exist',
      'column chat_sessions.tags does not exist',
      'id=eq.undefined',
      'Error saving typing session',
      'Error fetching typing sessions',
      'Error fetching daily stats',
      'PGRST205', // Table not found error code
      'Failed to subscribe to user projects', // Supabase realtime errors
      'Failed to subscribe to project changes',
      'Failed to subscribe to document changes',
      'Supabase client not available for realtime',
      'Realtime subscriptions not supported',
      'Get profile error', // Profile loading errors
      'TypeError: Failed to fetch',
      'ERR_INSUFFICIENT_RESOURCES'
    ];

    return suppressPatterns.some(pattern => 
      message.toLowerCase().includes(pattern.toLowerCase())
    );
  }

  private static getErrorKey(message: string): string {
    if (message.includes('typing_sessions')) return 'typing_sessions_table_missing';
    if (message.includes('user_ai_preferences')) return 'user_ai_preferences_table_missing';
    if (message.includes('category does not exist')) return 'chat_sessions_category_column_missing';
    if (message.includes('tags does not exist')) return 'chat_sessions_tags_column_missing';
    if (message.includes('id=eq.undefined')) return 'undefined_user_id';
    if (message.includes('Failed to subscribe to user projects')) return 'realtime_user_projects_error';
    if (message.includes('Failed to subscribe to project')) return 'realtime_project_error';
    if (message.includes('Failed to subscribe to document')) return 'realtime_document_error';
    if (message.includes('Supabase client not available')) return 'supabase_client_unavailable';
    if (message.includes('Realtime subscriptions not supported')) return 'realtime_not_supported';
    if (message.includes('Get profile error')) return 'profile_loading_error';
    if (message.includes('TypeError: Failed to fetch')) return 'network_fetch_error';
    if (message.includes('ERR_INSUFFICIENT_RESOURCES')) return 'network_resource_error';
    return 'unknown_database_error';
  }

  static restore() {
    console.error = this.originalConsoleError;
    this.suppressedErrors.clear();
  }
}