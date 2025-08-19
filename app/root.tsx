import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
} from "react-router";
import { useEffect, useState } from "react";

import type { Route } from "./+types/root";
import "./app.css";
import i18n, { reinitializeI18n } from "./lib/i18n";
import { AuthProvider } from "./lib/auth-context";
import { NotificationProvider } from "./lib/notification-context";
import { getPerformanceMonitor } from "./lib/performance-monitor";
import { addResourceHints, optimizeFontLoading } from "./lib/lazy-loading";
import { MonitoringDashboard } from "./components/ui/monitoring-dashboard";
import { getLanguageFromCookies } from "./lib/cookie-utils";

// Server-side language detection from cookies
export async function loader({ request }: Route.LoaderArgs) {
  const cookieHeader = request.headers.get("Cookie");
  const language = getLanguageFromCookies(cookieHeader || '') || 'ko';
  
  return {
    language,
    ENV: {
      NODE_ENV: process.env.NODE_ENV,
    }
  };
}

export const links: Route.LinksFunction = () => [
  // Critical resource hints
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "preconnect", href: "https://api.anthropic.com" },
  { rel: "dns-prefetch", href: "https://supabase.co" },
  
  // Optimized font loading with font-display: swap
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
  
  // Google Fonts
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  return (
    <html lang="ko" className="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {!isDevelopment && (
          <meta httpEquiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' 'unsafe-eval' https: data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: https:; font-src 'self' https:; connect-src 'self' https: wss: wss://lmbdrpoqjrpgfomwxred.supabase.co https://lmbdrpoqjrpgfomwxred.supabase.co https://api.anthropic.com; frame-src 'none';" />
        )}
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { language } = useLoaderData<typeof loader>();
  const [renderKey, setRenderKey] = useState(0);
  
  // Simple language synchronization
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('🔄 [HYDRATION] Syncing language - Server:', language, 'Client:', i18n.language);
      
      // 🔧 클라이언트 localStorage 우선순위 로직
      const clientLanguage = localStorage.getItem('i18nextLng');
      const targetLanguage = clientLanguage || language || 'en';
      
      console.log('🔍 [HYDRATION] Language priority check:', {
        clientLanguage,
        serverLanguage: language,
        currentI18nLanguage: i18n.language,
        targetLanguage
      });
      
      // 클라이언트 언어가 있으면 우선시, 없으면 서버 언어 사용
      if (targetLanguage && i18n.language !== targetLanguage) {
        console.log('🔄 [HYDRATION] Language mismatch detected, syncing to target language:', targetLanguage);
        
        i18n.changeLanguage(targetLanguage);
        
        console.log('✅ [HYDRATION] Language synchronized successfully to:', targetLanguage);
        
        // Force re-render to ensure all components get the new language
        setRenderKey(prev => prev + 1);
        
        // localStorage와 서버가 다른 경우 localStorage 업데이트
        if (clientLanguage !== targetLanguage) {
          try {
            localStorage.setItem('i18nextLng', targetLanguage);
            console.log('💾 [HYDRATION] localStorage updated to:', targetLanguage);
          } catch (error) {
            console.warn('⚠️ [HYDRATION] Failed to update localStorage:', error);
          }
        }
      } else {
        console.log('✅ [HYDRATION] Languages already synchronized to:', targetLanguage);
        
        // Even if languages match, force re-render to ensure resources are loaded
        setTimeout(() => {
          setRenderKey(prev => prev + 1);
        }, 100);
      }
    }
  }, [language]);
  
  // Listen to i18n language changes and force re-render
  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      console.log('🔄 [I18N] Language changed event:', lng);
      setRenderKey(prev => prev + 1);
    };

    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);
  
  // Additional effect to handle dynamic language changes from client-side
  useEffect(() => {
    const handleLanguageChanged = (lng: string) => {
      console.log('Language changed:', lng);
    };
    
    i18n.on('languageChanged', handleLanguageChanged);
    
    return () => {
      i18n.off('languageChanged', handleLanguageChanged);
    };
  }, []);
  
  useEffect(() => {
    // Initialize development error suppression
    if (process.env.NODE_ENV === 'development') {
      import('./lib/dev-error-suppressor').then(({ DevErrorSuppressor }) => {
        DevErrorSuppressor.init();
      });
    }

    // Initialize performance monitoring
    const monitor = getPerformanceMonitor();
    
    // Add resource hints for better loading performance
    addResourceHints();
    
    // Optimize font loading
    optimizeFontLoading();
    
    // Track app initialization time
    monitor.recordCustomMetric('App Initialization', performance.now());
    
    // Initialize monitoring system
    import('./lib/monitoring-system').then(({ getMonitoringSystem }) => {
      const monitoring = getMonitoringSystem({
        environment: process.env.NODE_ENV as 'development' | 'production',
        enableUserTracking: true,
        enablePerformanceTracking: true,
        enableErrorTracking: true,
        enableAIUsageTracking: true
      });
      
      // Track app start
      monitoring.trackEvent('app_start', {
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        viewport: `${window.innerWidth}x${window.innerHeight}`
      });
    });
    
    // Cleanup on unmount
    return () => {
      monitor.disconnect();
    };
  }, []);

  return (
    <AuthProvider>
      <NotificationProvider>
        <div key={renderKey}>
          <Outlet />
        </div>
        {/* Monitoring Dashboard (development only by default) */}
        {process.env.NODE_ENV === 'development' && (
          <MonitoringDashboard />
        )}
      </NotificationProvider>
    </AuthProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
