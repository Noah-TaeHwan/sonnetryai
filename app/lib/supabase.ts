import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { GracefulDegradationService } from './graceful-degradation';

// Use import.meta.env for client-side environment variables in Vite
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://lmbdrpoqjrpgfomwxred.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'REDACTED-JWT';

// Initialize graceful degradation
GracefulDegradationService.initialize();

// Check if Supabase is properly configured
let supabaseClient: any = null;
let isSupabaseAvailable = false;

try {
  if (!supabaseUrl || !supabaseAnonKey || 
      supabaseUrl === 'your_supabase_project_url' || 
      supabaseAnonKey === 'your_supabase_anon_key') {
    throw new Error('Supabase not configured - using fallback storage');
  }
  
  supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'pkce'
    }
  });
  
  isSupabaseAvailable = true;
} catch (error) {
  console.warn('Supabase initialization failed, using local storage fallback:', error);
  isSupabaseAvailable = false;
}

// Client for browser/client-side operations with fallback
export const supabase = supabaseClient || createMockSupabaseClient();

// Admin client for server-side operations (requires service role key)
export const createAdminClient = () => {
  if (!isSupabaseAvailable) {
    return createMockSupabaseClient();
  }
  
  try {
    // For server-side, try both process.env and import.meta.env
    const serviceRoleKey = typeof process !== 'undefined' 
      ? process.env.SUPABASE_SERVICE_ROLE_KEY 
      : import.meta.env.SUPABASE_SERVICE_ROLE_KEY;
      
    if (!serviceRoleKey || serviceRoleKey === 'your_supabase_service_role_key') {
      throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable');
    }
    
    return createClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  } catch (error) {
    console.warn('Admin client creation failed, using mock client:', error);
    return createMockSupabaseClient();
  }
};

// Mock Supabase client for fallback
function createMockSupabaseClient() {
  return {
    from: (_table: string) => ({
      select: (_columns?: string) => ({
        eq: (_column: string, _value: any) => ({
          single: () => Promise.resolve({ data: null, error: { message: 'Supabase not available - using local storage' } }),
          limit: (_count: number) => Promise.resolve({ data: [], error: { message: 'Supabase not available - using local storage' } })
        }),
        order: (_column: string, _options?: any) => Promise.resolve({ data: [], error: { message: 'Supabase not available - using local storage' } }),
        limit: (_count: number) => Promise.resolve({ data: [], error: { message: 'Supabase not available - using local storage' } })
      }),
      insert: (_data: any) => ({
        select: () => ({
          single: () => Promise.resolve({ data: null, error: { message: 'Supabase not available - using local storage' } })
        })
      }),
      update: (_data: any) => ({
        eq: (_column: string, _value: any) => ({
          select: () => ({
            single: () => Promise.resolve({ data: null, error: { message: 'Supabase not available - using local storage' } })
          })
        })
      }),
      delete: () => ({
        eq: (_column: string, _value: any) => Promise.resolve({ data: null, error: { message: 'Supabase not available - using local storage' } })
      })
    }),
    auth: {
      signUp: (_credentials: any) => Promise.resolve({ data: { user: null }, error: { message: 'Supabase not available - using local auth' } }),
      signInWithPassword: (_credentials: any) => Promise.resolve({ data: { user: null, session: null }, error: { message: 'Supabase not available - using local auth' } }),
      signInWithOAuth: (_options: any) => Promise.resolve({ data: null, error: { message: 'Supabase not available - OAuth disabled' } }),
      signOut: () => Promise.resolve({ error: null }),
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      resetPasswordForEmail: (_email: string, _options?: any) => Promise.resolve({ error: { message: 'Supabase not available - password reset disabled' } }),
      updateUser: (_attributes: any) => Promise.resolve({ data: { user: null }, error: { message: 'Supabase not available - user update disabled' } }),
      onAuthStateChange: (_callback: any) => ({
        data: { subscription: { unsubscribe: () => {} } }
      }),
      setSession: (_session: any) => Promise.resolve({ data: { session: null }, error: null })
    }
  };
}

// Helper function to create client with session
export const createClientWithSession = (accessToken?: string) => {
  const client = createClient<Database>(supabaseUrl, supabaseAnonKey);
  
  if (accessToken) {
    client.auth.setSession({
      access_token: accessToken,
      refresh_token: '', // Will be handled by Supabase
    } as any);
  }
  
  return client;
};