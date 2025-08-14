/**
 * Lazy loading utilities for optimal performance
 * Implements code splitting and dynamic imports
 */

import pkg from 'react';
const { lazy, ComponentType, LazyExoticComponent } = pkg;
import { getPerformanceMonitor } from './performance-monitor';

interface LazyLoadOptions {
  fallback?: ComponentType;
  retryCount?: number;
  retryDelay?: number;
  preload?: boolean;
}

/**
 * Enhanced lazy loading with retry logic and performance tracking
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  options: LazyLoadOptions = {}
): LazyExoticComponent<T> {
  const { retryCount = 3, retryDelay = 1000 } = options;
  const monitor = getPerformanceMonitor();

  const retryImport = async (attempt = 1): Promise<{ default: T }> => {
    const startTime = performance.now();
    
    try {
      const result = await importFn();
      
      // Track successful load time
      const loadTime = performance.now() - startTime;
      monitor.recordCustomMetric('Component Lazy Load Success', loadTime);
      
      return result;
    } catch (error) {
      const loadTime = performance.now() - startTime;
      monitor.recordCustomMetric('Component Lazy Load Attempt', loadTime);
      
      // Check if it's a chunk load error
      const isChunkError = error instanceof Error && 
        (error.name === 'ChunkLoadError' || 
         error.message.includes('Loading chunk') ||
         error.message.includes('Loading CSS chunk'));

      if (isChunkError && attempt < retryCount) {
        console.warn(`Chunk load failed (attempt ${attempt}/${retryCount}), retrying...`, error);
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
        
        return retryImport(attempt + 1);
      }
      
      // Track final failure
      monitor.recordCustomMetric('Component Lazy Load Failure', loadTime);
      console.error('Failed to load component after retries:', error);
      throw error;
    }
  };

  return lazy(retryImport);
}

/**
 * Preload a lazy component
 */
export function preloadComponent<T extends ComponentType<any>>(
  lazyComponent: LazyExoticComponent<T>
): Promise<void> {
  const monitor = getPerformanceMonitor();
  
  return monitor.measureAsyncOperation('Component Preload', async () => {
    // Access the internal _payload to trigger loading
    const componentImporter = (lazyComponent as any)._payload;
    if (componentImporter && typeof componentImporter._result === 'undefined') {
      try {
        await componentImporter._result;
      } catch (error) {
        // Component will handle the error when actually rendered
        console.debug('Preload failed, component will retry when rendered:', error);
      }
    }
  });
}

/**
 * Create a lazy component with intersection observer for viewport-based loading
 */
export function lazyWithIntersection<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  options: LazyLoadOptions & { rootMargin?: string; threshold?: number } = {}
): LazyExoticComponent<T> {
  const { rootMargin = '50px', threshold = 0.1 } = options;
  let hasStartedLoading = false;
  let componentPromise: Promise<{ default: T }> | null = null;

  const conditionalImport = (): Promise<{ default: T }> => {
    if (!componentPromise) {
      componentPromise = importFn();
    }
    return componentPromise;
  };

  // Create intersection observer to preload when near viewport
  if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasStartedLoading) {
            hasStartedLoading = true;
            conditionalImport().catch(console.error);
            observer.disconnect();
          }
        });
      },
      { rootMargin, threshold }
    );

    // This would need to be called from the component that uses this lazy component
    // For now, we'll just use the regular lazy loading
  }

  return lazyWithRetry(conditionalImport, options);
}

/**
 * Bundle splitting utilities
 */
export const LazyComponents = {
  // Editor components (heavy)
  TextEditor: lazyWithRetry(() => import('../components/editor/TextEditor').then(m => ({ default: m.default || m.TextEditor }))),
  DocumentEditor: lazyWithRetry(() => import('../components/editor/DocumentEditor').then(m => ({ default: m.default || m.DocumentEditor }))),
  AIChat: lazyWithRetry(() => import('../components/editor/AIChat').then(m => ({ default: m.default || m.AIChat }))),
  
  // Import components (used less frequently)
  FileUpload: lazyWithRetry(() => import('../components/import/FileUpload').then(m => ({ default: m.default || m.FileUpload }))),
  AnalysisProgress: lazyWithRetry(() => import('../components/import/AnalysisProgress').then(m => ({ default: m.default || m.AnalysisProgress }))),
  ImportSuccess: lazyWithRetry(() => import('../components/import/ImportSuccess').then(m => ({ default: m.default || m.ImportSuccess }))),
  
  // Settings and configuration (rarely used)
  KeyboardShortcutsHelp: lazyWithRetry(() => import('../components/editor/KeyboardShortcutsHelp').then(m => ({ default: m.default || m.KeyboardShortcutsHelp }))),
  ExportDialog: lazyWithRetry(() => import('../components/editor/ExportDialog').then(m => ({ default: m.default || m.ExportDialog }))),
  AuthorshipReport: lazyWithRetry(() => import('../components/editor/AuthorshipReport').then(m => ({ default: m.default || m.AuthorshipReport }))),
  
  // Analytics and insights (optional features)
  WritingInsights: lazyWithRetry(() => import('../components/editor/WritingInsights').then(m => ({ default: m.default || m.WritingInsights }))),
  FocusStats: lazyWithRetry(() => import('../components/editor/FocusStats').then(m => ({ default: m.default || m.FocusStats }))),
  FocusModeSummary: lazyWithRetry(() => import('../components/editor/FocusModeSummary').then(m => ({ default: m.default || m.FocusModeSummary })))
};

/**
 * Preload critical components based on route
 */
export function preloadCriticalComponents(route: string) {
  const monitor = getPerformanceMonitor();
  
  monitor.measureAsyncOperation('Critical Components Preload', async () => {
    switch (route) {
      case '/editor':
      case '/project':
        // Preload editor components
        await Promise.all([
          preloadComponent(LazyComponents.TextEditor),
          preloadComponent(LazyComponents.DocumentEditor)
        ]);
        break;
        
      case '/import':
        // Preload import components
        await Promise.all([
          preloadComponent(LazyComponents.FileUpload),
          preloadComponent(LazyComponents.AnalysisProgress)
        ]);
        break;
        
      default:
        // Preload commonly used components
        await preloadComponent(LazyComponents.TextEditor);
    }
  });
}

/**
 * Dynamic import with caching
 */
const importCache = new Map<string, Promise<any>>();

export function cachedDynamicImport<T = any>(importPath: string, importFn: () => Promise<T>): Promise<T> {
  if (importCache.has(importPath)) {
    return importCache.get(importPath) as Promise<T>;
  }
  
  const promise = importFn();
  importCache.set(importPath, promise);
  
  return promise;
}

/**
 * Resource hints for better loading performance
 */
export function addResourceHints() {
  if (typeof document === 'undefined') return;

  // Preconnect to external services
  const preconnectUrls = [
    'https://api.anthropic.com',
    'https://supabase.co',
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com'
  ];

  preconnectUrls.forEach(url => {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = url;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });

  // DNS prefetch for other domains
  const dnsPrefetchUrls = [
    'https://cdn.jsdelivr.net',
    'https://unpkg.com'
  ];

  dnsPrefetchUrls.forEach(url => {
    const link = document.createElement('link');
    link.rel = 'dns-prefetch';
    link.href = url;
    document.head.appendChild(link);
  });
}

/**
 * Image optimization utilities
 */
export function optimizeImage(src: string, options: {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'avif' | 'auto';
} = {}): string {
  const { width, height, quality = 80, format = 'auto' } = options;
  
  // In a real implementation, this would integrate with an image optimization service
  // For now, we'll just return the original src with some basic optimizations
  
  if (src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }
  
  // Add query parameters for optimization (if using a service like Cloudinary, ImageKit, etc.)
  const url = new URL(src, window.location.origin);
  
  if (width) url.searchParams.set('w', width.toString());
  if (height) url.searchParams.set('h', height.toString());
  if (quality !== 80) url.searchParams.set('q', quality.toString());
  if (format !== 'auto') url.searchParams.set('f', format);
  
  return url.toString();
}

/**
 * Font loading optimization
 */
export function optimizeFontLoading() {
  if (typeof document === 'undefined') return;

  // Fonts are now loaded via Google Fonts in root.tsx
  // No need to preload local font files
  console.debug('Font loading handled by Google Fonts');
}