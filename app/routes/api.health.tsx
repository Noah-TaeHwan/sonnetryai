/**
 * Health check endpoint for deployment verification
 * Returns system status and basic connectivity checks
 */

import type { LoaderFunctionArgs } from 'react-router';
import { json } from 'react-router';
import { getEnvironmentConfig } from '../../config/environments';

interface HealthCheckResult {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  environment: string;
  version: string;
  checks: {
    database: HealthStatus;
    ai: HealthStatus;
    cache: HealthStatus;
    storage: HealthStatus;
  };
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
}

interface HealthStatus {
  status: 'ok' | 'warning' | 'error';
  message: string;
  responseTime?: number;
  lastChecked: string;
}

const startTime = Date.now();

export async function loader({ request }: LoaderFunctionArgs) {
  const config = getEnvironmentConfig();
  const startCheck = Date.now();

  try {
    // Run all health checks in parallel
    const [databaseCheck, aiCheck, cacheCheck, storageCheck] = await Promise.allSettled([
      checkDatabase(),
      checkAI(),
      checkCache(),
      checkStorage(),
    ]);

    // Calculate memory usage
    const memoryUsage = process.memoryUsage();
    const memory = {
      used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
      total: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
      percentage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100),
    };

    // Determine overall status
    const checks = {
      database: getCheckResult(databaseCheck),
      ai: getCheckResult(aiCheck),
      cache: getCheckResult(cacheCheck),
      storage: getCheckResult(storageCheck),
    };

    const overallStatus = determineOverallStatus(checks);

    const healthResult: HealthCheckResult = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      environment: config.name,
      version: process.env.npm_package_version || '1.0.0',
      checks,
      uptime: Math.round((Date.now() - startTime) / 1000), // seconds
      memory,
    };

    // Return appropriate HTTP status based on health
    const httpStatus = overallStatus === 'healthy' ? 200 : 
                      overallStatus === 'degraded' ? 200 : 503;

    return json(healthResult, { 
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Health check failed:', error);
    
    return json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      environment: config.name,
      error: error instanceof Error ? error.message : 'Unknown error',
      uptime: Math.round((Date.now() - startTime) / 1000),
    }, { 
      status: 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  }
}

async function checkDatabase(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    const config = getEnvironmentConfig();
    
    // Simple connectivity check - try to create a Supabase client
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(config.supabase.url, config.supabase.anonKey);
    
    // Try a simple query
    const { error } = await supabase.from('profiles').select('count').limit(1);
    
    if (error && !error.message.includes('permission denied')) {
      throw error;
    }
    
    return {
      status: 'ok',
      message: 'Database connection successful',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: 'error',
      message: `Database check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  }
}

async function checkAI(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    const config = getEnvironmentConfig();
    
    if (!config.ai.anthropicApiKey) {
      return {
        status: 'warning',
        message: 'AI service not configured',
        lastChecked: new Date().toISOString(),
      };
    }
    
    // For production, we might want to make a simple API call
    // For now, just check if the key is configured
    return {
      status: 'ok',
      message: 'AI service configured',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: 'error',
      message: `AI service check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  }
}

async function checkCache(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    const config = getEnvironmentConfig();
    
    if (!config.cache.redisUrl || config.name === 'development') {
      return {
        status: 'warning',
        message: 'Cache service not configured or in development mode',
        lastChecked: new Date().toISOString(),
      };
    }
    
    // In a real implementation, you would test Redis connectivity here
    return {
      status: 'ok',
      message: 'Cache service configured',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: 'error',
      message: `Cache service check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  }
}

async function checkStorage(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    const config = getEnvironmentConfig();
    
    // Check Supabase Storage
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(config.supabase.url, config.supabase.anonKey);
    
    // Try to list buckets (this should work with anon key if properly configured)
    const { error } = await supabase.storage.listBuckets();
    
    if (error && !error.message.includes('permission denied')) {
      throw error;
    }
    
    return {
      status: 'ok',
      message: 'Storage service accessible',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: 'error',
      message: `Storage service check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString(),
    };
  }
}

function getCheckResult(settledResult: PromiseSettledResult<HealthStatus>): HealthStatus {
  if (settledResult.status === 'fulfilled') {
    return settledResult.value;
  } else {
    return {
      status: 'error',
      message: `Check failed: ${settledResult.reason}`,
      lastChecked: new Date().toISOString(),
    };
  }
}

function determineOverallStatus(checks: HealthCheckResult['checks']): 'healthy' | 'degraded' | 'unhealthy' {
  const statuses = Object.values(checks).map(check => check.status);
  
  if (statuses.every(status => status === 'ok')) {
    return 'healthy';
  }
  
  if (statuses.some(status => status === 'error')) {
    // If database is down, system is unhealthy
    if (checks.database.status === 'error') {
      return 'unhealthy';
    }
    // Other services down means degraded
    return 'degraded';
  }
  
  // Only warnings
  return 'degraded';
}