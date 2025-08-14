import { supabase } from './supabase';
import type { User, Session } from '@supabase/supabase-js';
import type { Profile } from './database.types';

export interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
}

export const authService = {
  // Sign up with email and password
  async signUp(email: string, password: string, metadata?: { full_name?: string }) {
    // Validate email format first
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      const error = new Error('Invalid email format');
      return { user: null, error };
    }

    // Validate password
    if (!password || password.length < 6) {
      const error = new Error('Password must be at least 6 characters');
      return { user: null, error };
    }
    
    try {
      // For development - try without email confirmation
      const { data, error } = await supabase.auth.signUp({
        email,
        password
      });

      if (error) {
        return { data, error };
      }

      // If user is created but profile doesn't exist (trigger failed), create it manually
      if (data.user && !error) {
        try {
          // Wait a moment for trigger to execute
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Check if profile exists
          const { data: existingProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', data.user.id)
            .single();
          
          // If profile doesn't exist, create it manually
          if (!existingProfile) {
            const { error: profileError } = await supabase
              .from('profiles')
              .insert({
                id: data.user.id,
                email: data.user.email!,
                full_name: metadata?.full_name || data.user.email!.split('@')[0],
                subscription_status: 'free',
                preferences: { language: 'ko', theme: 'dark', autoSave: true },
                writing_stats: { totalWords: 0, dailyWords: 0, streak: 0, lastWritingDate: null }
              });
            
            if (profileError) {
              console.error('Manual profile creation failed:', profileError);
            }
          }
        } catch (profileError) {
          console.error('Profile creation check failed:', profileError);
        }
      }

      return { user: data.user, error: null };
    } catch (networkError) {
      return { data: null, error: networkError };
    }
  },

  // Sign in with email and password
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      console.error('Sign in error:', error);
      return { user: null, session: null, error };
    }

    return { user: data.user, session: data.session, error: null };
  },

  // Sign in with Google OAuth
  async signInWithGoogle() {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`
      }
    });

    if (error) {
      console.error('Google sign in error:', error);
      return { error };
    }

    return { error: null };
  },

  // Sign out
  async signOut() {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      console.error('Sign out error:', error);
      return { error };
    }

    return { error: null };
  },

  // Get current session
  async getSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Get session error:', error);
      return { session: null, error };
    }

    return { session, error: null };
  },

  // Get current user
  async getUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Get user error:', error);
      return { user: null, error };
    }

    return { user, error: null };
  },

  // Reset password
  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password/confirm`
    });

    if (error) {
      console.error('Reset password error:', error);
      return { error };
    }

    return { error: null };
  },

  // Update password
  async updatePassword(password: string) {
    const { data, error } = await supabase.auth.updateUser({
      password
    });

    if (error) {
      console.error('Update password error:', error);
      return { user: null, error };
    }

    return { user: data.user, error: null };
  },

  // Get user profile
  async getUserProfile(userId: string): Promise<{ profile: Profile | null; error: any }> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Get profile error:', error);
      return { profile: null, error };
    }

    return { profile: data, error: null };
  },

  // Update user profile
  async updateUserProfile(userId: string, updates: Partial<Profile>) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      console.error('Update profile error:', error);
      return { profile: null, error };
    }

    return { profile: data, error: null };
  },

  // Listen to auth state changes
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },

  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    return !!user;
  },

  // Validate and refresh session if needed
  async validateSession(): Promise<{
    isValid: boolean;
    needsRefresh: boolean;
    user: User | null;
  }> {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (!session) {
      return { isValid: false, needsRefresh: false, user: null };
    }
    
    // Check token expiration (refresh 5 minutes before expiry)
    const expiresAt = session.expires_at ? session.expires_at * 1000 : 0;
    const fiveMinutesInMs = 5 * 60 * 1000;
    const needsRefresh = expiresAt > 0 && (expiresAt - Date.now() < fiveMinutesInMs);
    
    if (needsRefresh) {
      const { data: { session: newSession }, error: refreshError } = await supabase.auth.refreshSession();
      
      if (refreshError || !newSession) {
        console.error('Session refresh failed:', refreshError);
        return { isValid: false, needsRefresh: true, user: null };
      }
      
      return {
        isValid: true,
        needsRefresh: false,
        user: newSession.user
      };
    }
    
    return {
      isValid: true,
      needsRefresh: false,
      user: session.user
    };
  },

  // Get auth headers for API requests
  async getAuthHeaders() {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.access_token) {
      return {};
    }

    return {
      'Authorization': `Bearer ${session.access_token}`,
      'apikey': process.env.SUPABASE_ANON_KEY || ''
    };
  }
};

// Auth error messages
export const getAuthErrorMessage = (error: any): string => {
  if (!error) return '';

  switch (error.message) {
    case 'Invalid login credentials':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'Email not confirmed':
      return '이메일 인증이 필요합니다. 이메일을 확인해주세요.';
    case 'User already registered':
      return '이미 가입된 이메일입니다.';
    case 'Password should be at least 6 characters':
      return '비밀번호는 최소 6자 이상이어야 합니다.';
    case 'Unable to validate email address: invalid format':
      return '올바른 이메일 형식이 아닙니다.';
    case 'Email rate limit exceeded':
      return '이메일 전송 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
    case 'Signup is disabled':
      return '현재 회원가입이 비활성화되어 있습니다.';
    default:
      return error.message || '알 수 없는 오류가 발생했습니다.';
  }
};

// Auth validation helpers
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('비밀번호는 최소 8자 이상이어야 합니다.');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('소문자를 포함해야 합니다.');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('대문자를 포함해야 합니다.');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('숫자를 포함해야 합니다.');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Development tools for debugging authentication
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Add auth debugging tools to window object
  (window as any).__authDebug = {
    // Check current authentication status
    async checkStatus() {
      const { data: { session } } = await supabase.auth.getSession();
      const { data: { user } } = await supabase.auth.getUser();
      const validationResult = await authService.validateSession();
      
      const status = {
        'Logged In': !!user,
        'Session Valid': !!session,
        'Session Needs Refresh': validationResult.needsRefresh,
        'User ID': user?.id || 'Not logged in',
        'Email': user?.email || 'Not logged in',
        'Session Expires': session?.expires_at 
          ? new Date(session.expires_at * 1000).toLocaleString()
          : 'No session',
        'Time Until Expiry': session?.expires_at 
          ? `${Math.round((session.expires_at * 1000 - Date.now()) / 1000 / 60)} minutes`
          : 'N/A'
      };
      
      console.table(status);
      return status;
    },
    
    // Force refresh session
    async refreshSession() {
      console.log('Forcing session refresh...');
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        console.error('Refresh failed:', error);
        return false;
      }
      console.log('Session refreshed successfully');
      console.table({
        'New Expiry': new Date(data.session!.expires_at! * 1000).toLocaleString(),
        'Access Token': data.session!.access_token.substring(0, 20) + '...'
      });
      return true;
    },
    
    // Get detailed session info
    async getSessionDetails() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.log('No active session');
        return null;
      }
      
      const details = {
        'Access Token': session.access_token.substring(0, 30) + '...',
        'Refresh Token': session.refresh_token?.substring(0, 30) + '...' || 'N/A',
        'Token Type': session.token_type,
        'Expires At': new Date(session.expires_at! * 1000).toLocaleString(),
        'Expires In': `${Math.round((session.expires_at! * 1000 - Date.now()) / 1000)} seconds`,
        'Provider': session.user.app_metadata.provider || 'email',
        'Providers': session.user.app_metadata.providers || [],
        'Created At': new Date(session.user.created_at).toLocaleString()
      };
      
      console.table(details);
      return details;
    },
    
    // Test authentication flow
    async testAuth(email: string = 'test@example.com', password: string = 'password123') {
      console.log('Testing authentication flow...');
      
      // Test sign up
      console.log('1. Testing sign up...');
      const signUpResult = await authService.signUp(email, password);
      console.log('Sign up result:', signUpResult.error ? 'Failed' : 'Success', signUpResult.error?.message);
      
      // Test sign in
      console.log('2. Testing sign in...');
      const signInResult = await authService.signIn(email, password);
      console.log('Sign in result:', signInResult.error ? 'Failed' : 'Success', signInResult.error?.message);
      
      // Test session validation
      console.log('3. Testing session validation...');
      const validationResult = await authService.validateSession();
      console.log('Validation result:', validationResult);
      
      // Test sign out
      console.log('4. Testing sign out...');
      const signOutResult = await authService.signOut();
      console.log('Sign out result:', signOutResult.error ? 'Failed' : 'Success');
      
      return {
        signUp: !signUpResult.error,
        signIn: !signInResult.error,
        validation: validationResult.isValid,
        signOut: !signOutResult.error
      };
    }
  };
  
  // Debug tools available via window.__authDebug
}