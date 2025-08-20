import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { authService, type AuthState } from './auth';
import type { Profile } from './database.types';
import { logger } from './logger';

interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, metadata?: { full_name?: string }) => Promise<{ error: any }>;
  signInWithGoogle: () => Promise<{ error: any }>;
  signOut: () => Promise<{ error: any }>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  updatePassword: (password: string) => Promise<{ error: any }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // 개발 환경에서 인증 우회 (테스트용)
  const bypassAuth = import.meta.env.VITE_BYPASS_AUTH_FOR_TESTING === 'true';
  
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastProfileUserId, setLastProfileUserId] = useState<string | null>(null);
  
  // Debouncing for profile loading
  const [profileLoadTimeout, setProfileLoadTimeout] = useState<NodeJS.Timeout | null>(null);

  // Load user profile with duplicate prevention and debouncing
  const loadUserProfile = async (userId: string) => {
    // Prevent duplicate API calls for the same user
    if (lastProfileUserId === userId) {
      return;
    }

    // Clear existing timeout
    if (profileLoadTimeout) {
      clearTimeout(profileLoadTimeout);
    }

    // Debounce API calls to prevent rapid-fire requests
    const timeoutId = setTimeout(async () => {
      try {
        setLastProfileUserId(userId);
        logger.debug(`Loading profile for user: ${userId}`);
        
        const { profile, error } = await authService.getUserProfile(userId);
        if (!error && profile) {
          setProfile(profile);
          logger.debug('Profile loaded successfully');
        } else if (error) {
          logger.warn('Profile loading failed:', error.message);
        }
      } catch (error) {
        // Reset to allow retry on next auth change if needed
        setLastProfileUserId(null);
        logger.error('Profile loading error:', error);
      }
    }, 300); // 300ms debounce delay

    setProfileLoadTimeout(timeoutId);
  };

  // Simplified auth management - no excessive validation

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    let sessionCheckInterval: NodeJS.Timeout;

    const initializeAuth = async () => {
      try {
        // 테스트 모드에서는 가상 사용자 생성
        if (bypassAuth) {
          if (mounted) {
            const mockUser = {
              id: 'c77c4391-960f-4db8-a06c-cd5d26d6254a',
              email: 'test@example.com',
              aud: 'authenticated',
              role: 'authenticated',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              user_metadata: {},
              app_metadata: {}
            } as User;
            
            const mockSession = {
              access_token: 'mock-token',
              refresh_token: 'mock-refresh',
              user: mockUser,
              expires_at: Date.now() + 3600000,
              expires_in: 3600,
              token_type: 'bearer'
            } as Session;
            
            setUser(mockUser);
            setSession(mockSession);
            setProfile({
              id: 'c77c4391-960f-4db8-a06c-cd5d26d6254a',
              email: 'test@example.com',
              full_name: 'Test User',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            } as Profile);
            setLoading(false);
          }
          return;
        }

        const { session } = await authService.getSession();
        
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
          
          if (session?.user) {
            await loadUserProfile(session.user.id);
          }
          
          setLoading(false);
        }
      } catch (error) {
        logger.error('Auth initialization error:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        logger.debug(`Auth state changed: ${event}`);
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await loadUserProfile(session.user.id);
        } else {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    // Simplified session validation (only when really needed)
    // Remove excessive validation to prevent network overload

    return () => {
      mounted = false;
      subscription.unsubscribe();
      
      // Clear any pending profile loading timeout
      if (profileLoadTimeout) {
        clearTimeout(profileLoadTimeout);
      }
    };
  }, []); // 🚨 CRITICAL FIX: Remove [user] dependency to prevent infinite loop

  // Auth methods
  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);
    const result = await authService.signIn(email, password);
    setLoading(false);
    return { error: result.error };
  }, []);

  const signUp = useCallback(async (email: string, password: string, metadata?: { full_name?: string }) => {
    setLoading(true);
    const result = await authService.signUp(email, password, metadata);
    setLoading(false);
    return { error: result.error };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setLoading(true);
    const result = await authService.signInWithGoogle();
    setLoading(false);
    return { error: result.error };
  }, []);

  const signOut = useCallback(async () => {
    setLoading(true);
    const result = await authService.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setLoading(false);
    return { error: result.error };
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    return await authService.resetPassword(email);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    return await authService.updatePassword(password);
  }, []);

  const updateProfile = useCallback(async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error('User not authenticated') };
    
    const result = await authService.updateUserProfile(user.id, updates);
    if (!result.error && result.profile) {
      setProfile(result.profile);
    }
    return { error: result.error };
  }, [user]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    // Reset cache to force refresh
    setLastProfileUserId(null);
    await loadUserProfile(user.id);
  }, [user, loadUserProfile]);

  const value = useMemo(() => ({
    user,
    session,
    profile,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    refreshProfile
  }), [user, session, profile, loading, signIn, signUp, signInWithGoogle, signOut, resetPassword, updatePassword, updateProfile, refreshProfile]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Hook for protected routes
export function useRequireAuth(redirectTo: string = '/login') {
  const auth = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);
  
  useEffect(() => {
    if (!auth.loading && !auth.user && !isRedirecting) {
      // Use React Router navigation instead of window.location
      // This will be handled by the route loader/action
      setIsRedirecting(true);
      
      // For React Router v7, we'll use programmatic navigation
      // Import navigation from the route component that uses this hook
      logger.info('User not authenticated, redirecting to login');
      
      // Store the intended destination for redirect after login
      const currentPath = window.location.pathname;
      if (currentPath !== '/' && currentPath !== '/login') {
        sessionStorage.setItem('redirectAfterLogin', currentPath);
      }
      
      // Use window.location as a fallback for now
      // The route component should handle this with React Router's navigate
      window.location.href = redirectTo;
    }
  }, [auth.loading, auth.user, redirectTo, isRedirecting]);

  return auth;
}