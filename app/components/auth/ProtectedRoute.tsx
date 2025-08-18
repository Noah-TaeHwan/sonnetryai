import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '~/lib/auth-context';
import { motion } from 'framer-motion';
import { PenTool } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export function ProtectedRoute({ children, redirectTo = '/login' }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  
  // 개발 환경에서 인증 우회 (테스트용)
  const bypassAuth = import.meta.env.VITE_BYPASS_AUTH_FOR_TESTING === 'true';

  useEffect(() => {
    if (bypassAuth) {
      // 테스트 모드에서는 인증 체크 우회
      return;
    }
    
    if (!loading && !user) {
      navigate(redirectTo);
    }
  }, [user, loading, navigate, redirectTo, bypassAuth]);

  // 테스트 모드에서는 즉시 children 렌더링
  if (bypassAuth) {
    return <>{children}</>;
  }

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="inline-block mb-4"
          >
            <PenTool className="h-12 w-12 text-purple-400" />
          </motion.div>
          <p className="text-gray-400">로딩 중...</p>
        </motion.div>
      </div>
    );
  }

  // Don't render children if not authenticated
  if (!user) {
    return null;
  }

  return <>{children}</>;
}

// Hook for components that need auth but don't want to redirect
export function useAuthGuard() {
  const { user, loading } = useAuth();
  
  return {
    isAuthenticated: !!user,
    isLoading: loading,
    user
  };
}