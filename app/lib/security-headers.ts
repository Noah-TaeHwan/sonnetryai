/**
 * Security headers middleware
 * Implements security best practices including CSP, HSTS, and other security headers
 */

import { getEnvironmentConfig } from '../../config/environments';

export interface SecurityHeaders {
  'Content-Security-Policy'?: string;
  'Strict-Transport-Security'?: string;
  'X-Content-Type-Options': string;
  'X-Frame-Options': string;
  'X-XSS-Protection': string;
  'Referrer-Policy': string;
  'Permissions-Policy': string;
  'Cross-Origin-Embedder-Policy'?: string;
  'Cross-Origin-Opener-Policy'?: string;
  'Cross-Origin-Resource-Policy'?: string;
}

/**
 * Generate security headers based on environment configuration
 */
export function getSecurityHeaders(): SecurityHeaders {
  const config = getEnvironmentConfig();
  const headers: SecurityHeaders = {
    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',
    
    // Prevent clickjacking
    'X-Frame-Options': 'DENY',
    
    // Enable XSS protection (legacy, but still useful)
    'X-XSS-Protection': '1; mode=block',
    
    // Control referrer information
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    
    // Control browser features
    'Permissions-Policy': [
      'camera=()',
      'microphone=()',
      'geolocation=()',
      'payment=()',
      'usb=()',
      'magnetometer=()',
      'gyroscope=()',
      'accelerometer=()',
      'ambient-light-sensor=()',
    ].join(', '),
  };

  // Add HSTS for HTTPS environments
  if (config.security.enableHsts && config.name !== 'development') {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload';
  }

  // Add CSP if enabled
  if (config.security.enableCsp) {
    headers['Content-Security-Policy'] = generateCSP();
  }

  // Add COOP/COEP for enhanced security (production only)
  if (config.name === 'production') {
    headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
    headers['Cross-Origin-Opener-Policy'] = 'same-origin';
    headers['Cross-Origin-Resource-Policy'] = 'same-origin';
  }

  return headers;
}

/**
 * Generate Content Security Policy
 */
function generateCSP(): string {
  const config = getEnvironmentConfig();
  
  // Base CSP directives
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      "'unsafe-inline'", // Required for React hydration
      "'unsafe-eval'", // Required for development
      'https://vercel.live', // Vercel analytics
    ],
    'style-src': [
      "'self'",
      "'unsafe-inline'", // Required for CSS-in-JS and Tailwind
      'https://fonts.googleapis.com',
    ],
    'font-src': [
      "'self'",
      'https://fonts.gstatic.com',
      'data:', // For base64 encoded fonts
    ],
    'img-src': [
      "'self'",
      'data:', // For base64 images
      'blob:', // For generated images
      'https:', // Allow HTTPS images
    ],
    'media-src': [
      "'self'",
      'blob:',
    ],
    'connect-src': [
      "'self'",
      config.supabase.url,
      'https://api.anthropic.com', // Claude API
      'wss:', // WebSocket connections
    ],
    'worker-src': [
      "'self'",
      'blob:',
    ],
    'child-src': [
      "'self'",
      'blob:',
    ],
    'frame-src': [
      "'none'", // Prevent framing
    ],
    'object-src': [
      "'none'", // Prevent object/embed
    ],
    'base-uri': [
      "'self'",
    ],
    'form-action': [
      "'self'",
      'https://api.lemonsqueezy.com', // Payment forms
    ],
  };

  // Add environment-specific sources
  if (config.name === 'development') {
    directives['connect-src'].push(
      'http://localhost:*',
      'ws://localhost:*',
      'wss://localhost:*'
    );
    directives['script-src'].push('http://localhost:*');
  }

  // Add Redis URL for cache connections (if configured)
  if (config.cache.redisUrl) {
    const redisUrl = new URL(config.cache.redisUrl);
    directives['connect-src'].push(`${redisUrl.protocol}//${redisUrl.host}`);
  }

  // Add monitoring services
  if (config.monitoring.sentryDsn) {
    const sentryUrl = new URL(config.monitoring.sentryDsn);
    directives['connect-src'].push(`${sentryUrl.protocol}//${sentryUrl.host}`);
  }

  // Convert directives to CSP string
  return Object.entries(directives)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');
}

/**
 * Apply security headers to a Response
 */
export function applySecurityHeaders(response: Response): Response {
  const headers = getSecurityHeaders();
  
  Object.entries(headers).forEach(([name, value]) => {
    if (value) {
      response.headers.set(name, value);
    }
  });
  
  return response;
}

/**
 * Create a new Response with security headers
 */
export function createSecureResponse(
  body?: BodyInit | null,
  init?: ResponseInit
): Response {
  const response = new Response(body, init);
  return applySecurityHeaders(response);
}

/**
 * Middleware function for applying security headers
 */
export function securityHeadersMiddleware() {
  return (request: Request, response: Response) => {
    return applySecurityHeaders(response);
  };
}

/**
 * Validate security configuration
 */
export function validateSecurityConfig(): { isValid: boolean; errors: string[] } {
  const config = getEnvironmentConfig();
  const errors: string[] = [];

  // Check CORS configuration
  if (config.name === 'production' && config.security.corsOrigins.length === 0) {
    errors.push('CORS origins must be configured for production');
  }

  // Check HTTPS enforcement
  if (config.name === 'production' && !config.security.enableHsts) {
    errors.push('HSTS should be enabled for production');
  }

  // Check CSP configuration
  if (config.name === 'production' && !config.security.enableCsp) {
    errors.push('CSP should be enabled for production');
  }

  // Validate Supabase URL is HTTPS in production
  if (config.name === 'production' && !config.supabase.url.startsWith('https://')) {
    errors.push('Supabase URL must use HTTPS in production');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}