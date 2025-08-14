import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
} from "react-router";
import { useEffect } from "react";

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
    <html lang="en" className="dark">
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
  
  // Language synchronization with module cache handling
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Force re-initialization to handle module caching
      reinitializeI18n().then(() => {
        // Double-check and sync with server language if needed
        if (language && i18n.language !== language) {
          return i18n.changeLanguage(language);
        }
      }).catch(error => {
        console.error('Language re-initialization failed:', error);
      });
    }
  }, [language]);
  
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
        <Outlet />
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
