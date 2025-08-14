/**
 * Environment Configuration Manager
 * Centralized configuration management with validation and type safety
 */

export type Environment = 'development' | 'staging' | 'production';

export interface EnvironmentConfig {
  // Environment
  NODE_ENV: string;
  ENVIRONMENT: Environment;

  // Supabase
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey?: string;
  };

  // AI Services
  ai: {
    anthropicApiKey: string;
  };

  // Authentication
  auth: {
    googleClientId: string;
    googleClientSecret: string;
    sessionSecret: string;
  };

  // Payment
  payment: {
    lemonSqueezy: {
      apiKey: string;
      storeId: string;
      productId: string;
      variantId: string;
      webhookSecret: string;
    };
  };

  // Cache
  cache: {
    redisUrl: string;
  };

  // Monitoring
  monitoring: {
    sentryDsn?: string;
    vercelAnalyticsId?: string;
  };

  // Security
  security: {
    corsOrigins: string[];
    enableCSP: boolean;
    enableHSTS: boolean;
    enableSecurityHeaders: boolean;
  };

  // Features
  features: {
    ghostText: boolean;
    smartImport: boolean;
    authorshipTracking: boolean;
    analytics: boolean;
  };

  // Limits
  limits: {
    maxProjectsPerUser: number;
    maxDocumentsPerProject: number;
  };

  // Performance
  performance: {
    enableCompression: boolean;
    enableCaching: boolean;
    cdnUrl?: string;
  };

  // Logging
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
  };
}

class EnvironmentManager {
  private static instance: EnvironmentManager;
  private config: EnvironmentConfig;

  private constructor() {
    this.config = this.loadConfiguration();
    this.validateConfiguration();
  }

  public static getInstance(): EnvironmentManager {
    if (!EnvironmentManager.instance) {
      EnvironmentManager.instance = new EnvironmentManager();
    }
    return EnvironmentManager.instance;
  }

  private loadConfiguration(): EnvironmentConfig {
    const env = process.env;

    return {
      NODE_ENV: env.NODE_ENV || 'development',
      ENVIRONMENT: (env.ENVIRONMENT as Environment) || 'development',

      supabase: {
        url: env.VITE_SUPABASE_URL || env.SUPABASE_URL || '',
        anonKey: env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || '',
        serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
      },

      ai: {
        anthropicApiKey: env.VITE_ANTHROPIC_API_KEY || env.ANTHROPIC_API_KEY || '',
      },

      auth: {
        googleClientId: env.GOOGLE_CLIENT_ID || '',
        googleClientSecret: env.GOOGLE_CLIENT_SECRET || '',
        sessionSecret: env.SESSION_SECRET || '',
      },

      payment: {
        lemonSqueezy: {
          apiKey: env.LEMON_SQUEEZY_API_KEY || '',
          storeId: env.LEMON_SQUEEZY_STORE_ID || '',
          productId: env.LEMON_SQUEEZY_PRODUCT_ID || '',
          variantId: env.LEMON_SQUEEZY_VARIANT_ID || '',
          webhookSecret: env.LEMON_SQUEEZY_WEBHOOK_SECRET || '',
        },
      },

      cache: {
        redisUrl: env.REDIS_URL || '',
      },

      monitoring: {
        sentryDsn: env.SENTRY_DSN,
        vercelAnalyticsId: env.VERCEL_ANALYTICS_ID,
      },

      security: {
        corsOrigins: env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
        enableCSP: env.ENABLE_CSP === 'true',
        enableHSTS: env.ENABLE_HSTS === 'true',
        enableSecurityHeaders: env.ENABLE_SECURITY_HEADERS === 'true',
      },

      features: {
        ghostText: env.ENABLE_GHOST_TEXT !== 'false',
        smartImport: env.ENABLE_SMART_IMPORT !== 'false',
        authorshipTracking: env.ENABLE_AUTHORSHIP_TRACKING !== 'false',
        analytics: env.ENABLE_ANALYTICS === 'true',
      },

      limits: {
        maxProjectsPerUser: parseInt(env.MAX_PROJECTS_PER_USER || '10'),
        maxDocumentsPerProject: parseInt(env.MAX_DOCUMENTS_PER_PROJECT || '100'),
      },

      performance: {
        enableCompression: env.ENABLE_COMPRESSION === 'true',
        enableCaching: env.ENABLE_CACHING === 'true',
        cdnUrl: env.CDN_URL,
      },

      logging: {
        level: (env.LOG_LEVEL as any) || 'info',
      },
    };
  }

  private validateConfiguration(): void {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required for all environments
    if (!this.config.supabase.url) {
      errors.push('SUPABASE_URL is required');
    }
    if (!this.config.supabase.anonKey) {
      errors.push('SUPABASE_ANON_KEY is required');
    }

    // Required for production
    if (this.config.ENVIRONMENT === 'production') {
      if (!this.config.ai.anthropicApiKey || this.config.ai.anthropicApiKey.includes('your_')) {
        errors.push('ANTHROPIC_API_KEY is required for production');
      }
      if (!this.config.auth.googleClientId || this.config.auth.googleClientId.includes('your_')) {
        errors.push('GOOGLE_CLIENT_ID is required for production');
      }
      if (!this.config.auth.googleClientSecret || this.config.auth.googleClientSecret.includes('your_')) {
        errors.push('GOOGLE_CLIENT_SECRET is required for production');
      }
      if (!this.config.payment.lemonSqueezy.apiKey || this.config.payment.lemonSqueezy.apiKey.includes('your_')) {
        errors.push('LEMON_SQUEEZY_API_KEY is required for production');
      }
      if (!this.config.cache.redisUrl || this.config.cache.redisUrl.includes('your_')) {
        errors.push('REDIS_URL is required for production');
      }
    }

    // Warnings for staging/production
    if (['staging', 'production'].includes(this.config.ENVIRONMENT)) {
      if (!this.config.monitoring.sentryDsn) {
        warnings.push('SENTRY_DSN is recommended for error tracking');
      }
      if (!this.config.auth.sessionSecret || this.config.auth.sessionSecret.length < 32) {
        warnings.push('SESSION_SECRET should be at least 32 characters long');
      }
    }

    if (errors.length > 0) {
      console.error('❌ Environment configuration errors:');
      errors.forEach(error => console.error(`  - ${error}`));
      throw new Error('Invalid environment configuration');
    }

    if (warnings.length > 0) {
      console.warn('⚠️  Environment configuration warnings:');
      warnings.forEach(warning => console.warn(`  - ${warning}`));
    }
  }

  public getConfig(): EnvironmentConfig {
    return this.config;
  }

  public isProduction(): boolean {
    return this.config.ENVIRONMENT === 'production';
  }

  public isStaging(): boolean {
    return this.config.ENVIRONMENT === 'staging';
  }

  public isDevelopment(): boolean {
    return this.config.ENVIRONMENT === 'development';
  }

  public getSupabaseConfig() {
    return this.config.supabase;
  }

  public getAIConfig() {
    return this.config.ai;
  }

  public getAuthConfig() {
    return this.config.auth;
  }

  public getPaymentConfig() {
    return this.config.payment;
  }

  public getCacheConfig() {
    return this.config.cache;
  }

  public getMonitoringConfig() {
    return this.config.monitoring;
  }

  public getSecurityConfig() {
    return this.config.security;
  }

  public getFeatureFlags() {
    return this.config.features;
  }

  public getLimits() {
    return this.config.limits;
  }

  public getPerformanceConfig() {
    return this.config.performance;
  }

  public getLoggingConfig() {
    return this.config.logging;
  }
}

// Export singleton instance
export const env = EnvironmentManager.getInstance();
export default env;