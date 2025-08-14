/**
 * Environment-specific configuration
 * Manages different settings for development, staging, and production
 */

export type Environment = 'development' | 'staging' | 'production';

export interface EnvironmentConfig {
  name: Environment;
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey?: string;
  };
  ai: {
    anthropicApiKey: string;
    maxTokensPerDay: number;
    maxRequestsPerMinute: number;
  };
  payment: {
    lemonSqueezyApiKey: string;
    webhookSecret: string;
  };
  cache: {
    redisUrl: string;
    defaultTtl: number;
  };
  monitoring: {
    sentryDsn?: string;
    enableAnalytics: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
  };
  features: {
    enableGhostText: boolean;
    enableSmartImport: boolean;
    enableAuthorshipTracking: boolean;
    maxProjectsPerUser: number;
    maxDocumentsPerProject: number;
  };
  security: {
    enableCsp: boolean;
    enableHsts: boolean;
    corsOrigins: string[];
  };
}

const baseConfig: Omit<EnvironmentConfig, 'name' | 'supabase' | 'ai' | 'payment' | 'cache' | 'monitoring'> = {
  features: {
    enableGhostText: true,
    enableSmartImport: true,
    enableAuthorshipTracking: true,
    maxProjectsPerUser: 50,
    maxDocumentsPerProject: 1000,
  },
  security: {
    enableCsp: true,
    enableHsts: true,
    corsOrigins: [],
  },
};

const environments: Record<Environment, EnvironmentConfig> = {
  development: {
    ...baseConfig,
    name: 'development',
    supabase: {
      url: process.env.SUPABASE_URL || 'http://localhost:54321',
      anonKey: process.env.SUPABASE_ANON_KEY || '',
      serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
    ai: {
      anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
      maxTokensPerDay: 100000, // Higher limit for development
      maxRequestsPerMinute: 60,
    },
    payment: {
      lemonSqueezyApiKey: process.env.LEMON_SQUEEZY_API_KEY || '',
      webhookSecret: process.env.LEMON_SQUEEZY_WEBHOOK_SECRET || '',
    },
    cache: {
      redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
      defaultTtl: 300, // 5 minutes
    },
    monitoring: {
      sentryDsn: process.env.SENTRY_DSN,
      enableAnalytics: false,
      logLevel: 'debug',
    },
    security: {
      ...baseConfig.security,
      enableCsp: false, // Disabled for easier development
      enableHsts: false,
      corsOrigins: ['http://localhost:3000', 'http://localhost:5173'],
    },
  },

  staging: {
    ...baseConfig,
    name: 'staging',
    supabase: {
      url: process.env.SUPABASE_STAGING_URL || '',
      anonKey: process.env.SUPABASE_STAGING_ANON_KEY || '',
      serviceRoleKey: process.env.SUPABASE_STAGING_SERVICE_ROLE_KEY,
    },
    ai: {
      anthropicApiKey: process.env.ANTHROPIC_API_KEY_STAGING || '',
      maxTokensPerDay: 50000, // Moderate limit for staging
      maxRequestsPerMinute: 30,
    },
    payment: {
      lemonSqueezyApiKey: process.env.LEMON_SQUEEZY_API_KEY_STAGING || '',
      webhookSecret: process.env.LEMON_SQUEEZY_WEBHOOK_SECRET_STAGING || '',
    },
    cache: {
      redisUrl: process.env.REDIS_URL_STAGING || '',
      defaultTtl: 600, // 10 minutes
    },
    monitoring: {
      sentryDsn: process.env.SENTRY_DSN_STAGING,
      enableAnalytics: true,
      logLevel: 'info',
    },
    security: {
      ...baseConfig.security,
      corsOrigins: ['https://staging.sonnetryai.com'],
    },
    features: {
      ...baseConfig.features,
      maxProjectsPerUser: 20, // Lower limits for staging
      maxDocumentsPerProject: 500,
    },
  },

  production: {
    ...baseConfig,
    name: 'production',
    supabase: {
      url: process.env.SUPABASE_PRODUCTION_URL || '',
      anonKey: process.env.SUPABASE_PRODUCTION_ANON_KEY || '',
      serviceRoleKey: process.env.SUPABASE_PRODUCTION_SERVICE_ROLE_KEY,
    },
    ai: {
      anthropicApiKey: process.env.ANTHROPIC_API_KEY_PRODUCTION || '',
      maxTokensPerDay: 1000000, // Production limits
      maxRequestsPerMinute: 100,
    },
    payment: {
      lemonSqueezyApiKey: process.env.LEMON_SQUEEZY_API_KEY_PRODUCTION || '',
      webhookSecret: process.env.LEMON_SQUEEZY_WEBHOOK_SECRET_PRODUCTION || '',
    },
    cache: {
      redisUrl: process.env.REDIS_URL_PRODUCTION || '',
      defaultTtl: 3600, // 1 hour
    },
    monitoring: {
      sentryDsn: process.env.SENTRY_DSN_PRODUCTION,
      enableAnalytics: true,
      logLevel: 'warn',
    },
    security: {
      ...baseConfig.security,
      corsOrigins: ['https://sonnetryai.com', 'https://www.sonnetryai.com'],
    },
  },
};

/**
 * Get the current environment configuration
 */
export function getEnvironmentConfig(): EnvironmentConfig {
  const env = (process.env.NODE_ENV as Environment) || 'development';
  const config = environments[env];
  
  if (!config) {
    throw new Error(`Invalid environment: ${env}`);
  }
  
  // Validate required environment variables
  validateEnvironmentConfig(config);
  
  return config;
}

/**
 * Validate that all required environment variables are present
 */
function validateEnvironmentConfig(config: EnvironmentConfig): void {
  const errors: string[] = [];
  
  // Validate Supabase configuration
  if (!config.supabase.url) {
    errors.push('SUPABASE_URL is required');
  }
  if (!config.supabase.anonKey) {
    errors.push('SUPABASE_ANON_KEY is required');
  }
  
  // Validate AI configuration for production/staging
  if (config.name !== 'development' && !config.ai.anthropicApiKey) {
    errors.push('ANTHROPIC_API_KEY is required for production/staging');
  }
  
  // Validate payment configuration for production
  if (config.name === 'production') {
    if (!config.payment.lemonSqueezyApiKey) {
      errors.push('LEMON_SQUEEZY_API_KEY is required for production');
    }
    if (!config.payment.webhookSecret) {
      errors.push('LEMON_SQUEEZY_WEBHOOK_SECRET is required for production');
    }
  }
  
  // Validate cache configuration for production/staging
  if (config.name !== 'development' && !config.cache.redisUrl) {
    errors.push('REDIS_URL is required for production/staging');
  }
  
  if (errors.length > 0) {
    throw new Error(`Environment configuration errors:\n${errors.join('\n')}`);
  }
}

/**
 * Check if we're running in a specific environment
 */
export function isEnvironment(env: Environment): boolean {
  return getEnvironmentConfig().name === env;
}

/**
 * Check if we're running in production
 */
export function isProduction(): boolean {
  return isEnvironment('production');
}

/**
 * Check if we're running in development
 */
export function isDevelopment(): boolean {
  return isEnvironment('development');
}

/**
 * Check if we're running in staging
 */
export function isStaging(): boolean {
  return isEnvironment('staging');
}

/**
 * Get environment-specific feature flags
 */
export function getFeatureFlags() {
  return getEnvironmentConfig().features;
}

/**
 * Get environment-specific security settings
 */
export function getSecurityConfig() {
  return getEnvironmentConfig().security;
}

/**
 * Get environment-specific monitoring settings
 */
export function getMonitoringConfig() {
  return getEnvironmentConfig().monitoring;
}