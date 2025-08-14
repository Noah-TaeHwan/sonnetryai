#!/usr/bin/env tsx

/**
 * Monitoring and Logging System Setup
 * Configures Sentry, Vercel Analytics, and custom monitoring
 */

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';

interface MonitoringConfig {
  sentry: {
    dsn: string;
    environment: string;
    tracesSampleRate: number;
    profilesSampleRate: number;
  };
  vercel: {
    analyticsId: string;
    speedInsights: boolean;
  };
  custom: {
    errorTracking: boolean;
    performanceMonitoring: boolean;
    userAnalytics: boolean;
    apiMonitoring: boolean;
  };
}

class MonitoringSetup {
  private environment: 'development' | 'staging' | 'production';
  private config: MonitoringConfig;

  constructor(environment: 'development' | 'staging' | 'production') {
    this.environment = environment;
    this.config = this.loadConfig();
  }

  private loadConfig(): MonitoringConfig {
    const envFile = `.env.${this.environment}`;
    const envVars: Record<string, string> = {};

    if (existsSync(envFile)) {
      const envContent = readFileSync(envFile, 'utf8');
      envContent.split('\n').forEach(line => {
        line = line.trim();
        if (line && !line.startsWith('#') && line.includes('=')) {
          const [key, ...valueParts] = line.split('=');
          const value = valueParts.join('=');
          envVars[key] = value;
        }
      });
    }

    return {
      sentry: {
        dsn: envVars.SENTRY_DSN || '',
        environment: this.environment,
        tracesSampleRate: this.environment === 'production' ? 0.1 : 1.0,
        profilesSampleRate: this.environment === 'production' ? 0.1 : 1.0
      },
      vercel: {
        analyticsId: envVars.VERCEL_ANALYTICS_ID || '',
        speedInsights: true
      },
      custom: {
        errorTracking: true,
        performanceMonitoring: true,
        userAnalytics: this.environment !== 'development',
        apiMonitoring: true
      }
    };
  }

  async setupMonitoring(): Promise<void> {
    console.log(`🔧 Setting up monitoring for ${this.environment}...\n`);

    // Install monitoring dependencies
    await this.installDependencies();

    // Configure Sentry
    await this.configureSentry();

    // Configure Vercel Analytics
    await this.configureVercelAnalytics();

    // Set up custom monitoring
    await this.setupCustomMonitoring();

    // Create monitoring dashboard
    await this.createMonitoringDashboard();

    // Set up alerts
    await this.setupAlerts();

    console.log('✅ Monitoring setup completed!\n');
  }

  private async installDependencies(): Promise<void> {
    console.log('📦 Installing monitoring dependencies...');

    const dependencies = [
      '@sentry/remix',
      '@vercel/analytics',
      '@vercel/speed-insights'
    ];

    try {
      execSync(`npm install ${dependencies.join(' ')}`, { stdio: 'inherit' });
      console.log('✅ Dependencies installed\n');
    } catch (error) {
      console.error('❌ Failed to install dependencies:', error);
      throw error;
    }
  }

  private async configureSentry(): Promise<void> {
    console.log('🐛 Configuring Sentry error tracking...');

    if (!this.config.sentry.dsn) {
      console.log('⚠️  Sentry DSN not configured, skipping...');
      return;
    }

    // Create Sentry configuration
    const sentryConfig = `
import * as Sentry from "@sentry/remix";

Sentry.init({
  dsn: "${this.config.sentry.dsn}",
  environment: "${this.config.sentry.environment}",
  tracesSampleRate: ${this.config.sentry.tracesSampleRate},
  profilesSampleRate: ${this.config.sentry.profilesSampleRate},
  
  beforeSend(event, hint) {
    // Filter out development errors
    if (event.environment === 'development') {
      return null;
    }
    
    // Filter out known non-critical errors
    if (event.exception?.values?.[0]?.type === 'ChunkLoadError') {
      return null;
    }
    
    return event;
  },
  
  integrations: [
    new Sentry.BrowserTracing({
      // Set sampling rate for performance monitoring
      routingInstrumentation: Sentry.remixRouterInstrumentation(
        useEffect,
        useLocation,
        useMatches
      ),
    }),
  ],
});
`;

    writeFileSync('app/lib/sentry.client.ts', sentryConfig);

    // Server-side Sentry configuration
    const sentryServerConfig = `
import * as Sentry from "@sentry/remix";

Sentry.init({
  dsn: "${this.config.sentry.dsn}",
  environment: "${this.config.sentry.environment}",
  tracesSampleRate: ${this.config.sentry.tracesSampleRate},
  
  beforeSend(event, hint) {
    // Filter sensitive data
    if (event.request?.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.cookie;
    }
    
    return event;
  },
});
`;

    writeFileSync('app/lib/sentry.server.ts', sentryServerConfig);

    console.log('✅ Sentry configured\n');
  }

  private async configureVercelAnalytics(): Promise<void> {
    console.log('📊 Configuring Vercel Analytics...');

    // Create analytics configuration
    const analyticsConfig = `
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Analytics />
      <SpeedInsights />
    </>
  );
}
`;

    writeFileSync('app/components/analytics/AnalyticsProvider.tsx', analyticsConfig);

    console.log('✅ Vercel Analytics configured\n');
  }

  private async setupCustomMonitoring(): Promise<void> {
    console.log('🔍 Setting up custom monitoring...');

    // Create performance monitor
    const performanceMonitor = `
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  
  public static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }
  
  trackPageLoad(route: string): void {
    if (typeof window !== 'undefined' && window.performance) {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      const metrics = {
        route,
        loadTime: navigation.loadEventEnd - navigation.loadEventStart,
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        firstContentfulPaint: this.getFirstContentfulPaint(),
        largestContentfulPaint: this.getLargestContentfulPaint(),
        timestamp: new Date().toISOString()
      };
      
      this.sendMetrics('page_load', metrics);
    }
  }
  
  trackAPICall(endpoint: string, method: string, duration: number, status: number): void {
    const metrics = {
      endpoint,
      method,
      duration,
      status,
      timestamp: new Date().toISOString()
    };
    
    this.sendMetrics('api_call', metrics);
  }
  
  trackUserAction(action: string, metadata?: Record<string, any>): void {
    const metrics = {
      action,
      metadata,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };
    
    this.sendMetrics('user_action', metrics);
  }
  
  private getFirstContentfulPaint(): number {
    const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
    return fcpEntry ? fcpEntry.startTime : 0;
  }
  
  private getLargestContentfulPaint(): number {
    return new Promise((resolve) => {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        resolve(lastEntry.startTime);
      }).observe({ entryTypes: ['largest-contentful-paint'] });
    });
  }
  
  private async sendMetrics(type: string, data: any): Promise<void> {
    try {
      await fetch('/api/metrics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type, data }),
      });
    } catch (error) {
      console.warn('Failed to send metrics:', error);
    }
  }
}
`;

    writeFileSync('app/lib/performance-monitor.ts', performanceMonitor);

    // Create error boundary with monitoring
    const errorBoundary = `
import React from 'react';
import * as Sentry from '@sentry/remix';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class MonitoredErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  ErrorBoundaryState
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Send to Sentry
    Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack,
        },
      },
    });

    // Send to custom monitoring
    this.trackError(error, errorInfo);
  }

  private trackError(error: Error, errorInfo: React.ErrorInfo) {
    fetch('/api/errors', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
      }),
    }).catch(console.warn);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-gray-800">
                  Something went wrong
                </h3>
                <div className="mt-2 text-sm text-gray-500">
                  <p>We've been notified and are working on a fix.</p>
                </div>
                <div className="mt-4">
                  <button
                    type="button"
                    className="bg-red-100 px-2 py-1 text-sm font-medium text-red-800 rounded-md hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                    onClick={() => window.location.reload()}
                  >
                    Reload page
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
`;

    writeFileSync('app/components/monitoring/MonitoredErrorBoundary.tsx', errorBoundary);

    console.log('✅ Custom monitoring configured\n');
  }

  private async createMonitoringDashboard(): Promise<void> {
    console.log('📈 Creating monitoring dashboard...');

    const dashboardComponent = `
import React, { useState, useEffect } from 'react';

interface MetricData {
  timestamp: string;
  value: number;
  label: string;
}

interface DashboardData {
  pageViews: MetricData[];
  apiCalls: MetricData[];
  errors: MetricData[];
  performance: {
    averageLoadTime: number;
    p95LoadTime: number;
    errorRate: number;
    uptime: number;
  };
}

export function MonitoringDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('/api/monitoring/dashboard');
      const dashboardData = await response.json();
      setData(dashboardData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-6">Loading monitoring data...</div>;
  }

  if (!data) {
    return <div className="p-6">Failed to load monitoring data</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">System Monitoring</h1>
      
      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Average Load Time"
          value={\`\${data.performance.averageLoadTime}ms\`}
          trend="down"
          color="green"
        />
        <MetricCard
          title="95th Percentile"
          value={\`\${data.performance.p95LoadTime}ms\`}
          trend="stable"
          color="blue"
        />
        <MetricCard
          title="Error Rate"
          value={\`\${(data.performance.errorRate * 100).toFixed(2)}%\`}
          trend="down"
          color={data.performance.errorRate > 0.01 ? "red" : "green"}
        />
        <MetricCard
          title="Uptime"
          value={\`\${(data.performance.uptime * 100).toFixed(2)}%\`}
          trend="stable"
          color="green"
        />
      </div>

      {/* Charts would go here */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Page Views</h3>
          <div className="h-64 flex items-center justify-center text-gray-500">
            Chart placeholder - integrate with your preferred charting library
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">API Response Times</h3>
          <div className="h-64 flex items-center justify-center text-gray-500">
            Chart placeholder - integrate with your preferred charting library
          </div>
        </div>
      </div>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: string;
  trend: 'up' | 'down' | 'stable';
  color: 'green' | 'red' | 'blue' | 'yellow';
}

function MetricCard({ title, value, trend, color }: MetricCardProps) {
  const colorClasses = {
    green: 'text-green-600 bg-green-100',
    red: 'text-red-600 bg-red-100',
    blue: 'text-blue-600 bg-blue-100',
    yellow: 'text-yellow-600 bg-yellow-100',
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex items-center">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
        </div>
        <div className={\`p-2 rounded-full \${colorClasses[color]}\`}>
          {trend === 'up' && <TrendUpIcon />}
          {trend === 'down' && <TrendDownIcon />}
          {trend === 'stable' && <TrendStableIcon />}
        </div>
      </div>
    </div>
  );
}

// Simple trend icons
function TrendUpIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17l9.2-9.2M17 17V7h-10" />
    </svg>
  );
}

function TrendDownIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 7l-9.2 9.2M7 7v10h10" />
    </svg>
  );
}

function TrendStableIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
    </svg>
  );
}
`;

    writeFileSync('app/components/monitoring/MonitoringDashboard.tsx', dashboardComponent);

    console.log('✅ Monitoring dashboard created\n');
  }

  private async setupAlerts(): Promise<void> {
    console.log('🚨 Setting up monitoring alerts...');

    const alertConfig = `
export interface AlertRule {
  id: string;
  name: string;
  condition: string;
  threshold: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  channels: ('email' | 'slack' | 'webhook')[];
  enabled: boolean;
}

export const ALERT_RULES: AlertRule[] = [
  {
    id: 'high_error_rate',
    name: 'High Error Rate',
    condition: 'error_rate > threshold',
    threshold: 0.05, // 5%
    severity: 'high',
    channels: ['email', 'slack'],
    enabled: true,
  },
  {
    id: 'slow_response_time',
    name: 'Slow Response Time',
    condition: 'avg_response_time > threshold',
    threshold: 3000, // 3 seconds
    severity: 'medium',
    channels: ['slack'],
    enabled: true,
  },
  {
    id: 'high_memory_usage',
    name: 'High Memory Usage',
    condition: 'memory_usage > threshold',
    threshold: 0.85, // 85%
    severity: 'medium',
    channels: ['email'],
    enabled: true,
  },
  {
    id: 'ssl_certificate_expiry',
    name: 'SSL Certificate Expiring',
    condition: 'days_until_ssl_expiry < threshold',
    threshold: 30, // 30 days
    severity: 'high',
    channels: ['email', 'slack'],
    enabled: true,
  },
  {
    id: 'api_quota_exceeded',
    name: 'API Quota Exceeded',
    condition: 'api_usage > threshold',
    threshold: 0.9, // 90% of quota
    severity: 'medium',
    channels: ['email'],
    enabled: true,
  },
];

export class AlertManager {
  private static instance: AlertManager;
  
  public static getInstance(): AlertManager {
    if (!AlertManager.instance) {
      AlertManager.instance = new AlertManager();
    }
    return AlertManager.instance;
  }
  
  async checkAlerts(metrics: Record<string, number>): Promise<void> {
    for (const rule of ALERT_RULES) {
      if (!rule.enabled) continue;
      
      const shouldAlert = this.evaluateCondition(rule, metrics);
      
      if (shouldAlert) {
        await this.sendAlert(rule, metrics);
      }
    }
  }
  
  private evaluateCondition(rule: AlertRule, metrics: Record<string, number>): boolean {
    const metricKey = this.getMetricKeyFromCondition(rule.condition);
    const metricValue = metrics[metricKey];
    
    if (metricValue === undefined) return false;
    
    switch (rule.condition.split(' ')[1]) {
      case '>':
        return metricValue > rule.threshold;
      case '<':
        return metricValue < rule.threshold;
      case '>=':
        return metricValue >= rule.threshold;
      case '<=':
        return metricValue <= rule.threshold;
      default:
        return false;
    }
  }
  
  private getMetricKeyFromCondition(condition: string): string {
    return condition.split(' ')[0];
  }
  
  private async sendAlert(rule: AlertRule, metrics: Record<string, number>): Promise<void> {
    const alertData = {
      rule: rule.name,
      severity: rule.severity,
      threshold: rule.threshold,
      currentValue: metrics[this.getMetricKeyFromCondition(rule.condition)],
      timestamp: new Date().toISOString(),
    };
    
    for (const channel of rule.channels) {
      try {
        await this.sendToChannel(channel, alertData);
      } catch (error) {
        console.error(\`Failed to send alert to \${channel}:\`, error);
      }
    }
  }
  
  private async sendToChannel(channel: string, alertData: any): Promise<void> {
    switch (channel) {
      case 'email':
        await this.sendEmailAlert(alertData);
        break;
      case 'slack':
        await this.sendSlackAlert(alertData);
        break;
      case 'webhook':
        await this.sendWebhookAlert(alertData);
        break;
    }
  }
  
  private async sendEmailAlert(alertData: any): Promise<void> {
    // Implement email sending logic
    console.log('Email alert sent:', alertData);
  }
  
  private async sendSlackAlert(alertData: any): Promise<void> {
    // Implement Slack webhook logic
    console.log('Slack alert sent:', alertData);
  }
  
  private async sendWebhookAlert(alertData: any): Promise<void> {
    // Implement webhook logic
    console.log('Webhook alert sent:', alertData);
  }
}
`;

    writeFileSync('app/lib/alert-manager.ts', alertConfig);

    console.log('✅ Alert system configured\n');
  }

  async generateMonitoringReport(): Promise<void> {
    console.log('📋 Generating monitoring setup report...\n');

    const report = {
      environment: this.environment,
      timestamp: new Date().toISOString(),
      configuration: this.config,
      components: {
        sentry: {
          configured: !!this.config.sentry.dsn,
          environment: this.config.sentry.environment,
          sampleRate: this.config.sentry.tracesSampleRate
        },
        vercelAnalytics: {
          configured: !!this.config.vercel.analyticsId,
          speedInsights: this.config.vercel.speedInsights
        },
        customMonitoring: this.config.custom
      },
      recommendations: this.generateRecommendations()
    };

    const reportPath = `reports/monitoring-setup-${this.environment}.json`;
    writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log('📊 Monitoring Configuration Report');
    console.log('==================================');
    console.log(`Environment: ${this.environment}`);
    console.log(`Sentry: ${report.components.sentry.configured ? '✅' : '❌'}`);
    console.log(`Vercel Analytics: ${report.components.vercelAnalytics.configured ? '✅' : '❌'}`);
    console.log(`Custom Monitoring: ✅`);
    console.log('');

    if (report.recommendations.length > 0) {
      console.log('💡 Recommendations:');
      report.recommendations.forEach(rec => console.log(`  - ${rec}`));
    }

    console.log(`\n📄 Full report saved to: ${reportPath}`);
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];

    if (!this.config.sentry.dsn) {
      recommendations.push('Configure Sentry DSN for error tracking');
    }

    if (!this.config.vercel.analyticsId) {
      recommendations.push('Set up Vercel Analytics for user insights');
    }

    if (this.environment === 'production') {
      recommendations.push('Set up automated alerts for critical metrics');
      recommendations.push('Configure log retention policies');
      recommendations.push('Set up regular monitoring health checks');
    }

    recommendations.push('Test error reporting and alert systems');
    recommendations.push('Create monitoring runbooks for incident response');

    return recommendations;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const environment = args[1] as 'development' | 'staging' | 'production';

  if (!environment || !['development', 'staging', 'production'].includes(environment)) {
    console.error('Usage: npm run monitoring:setup <environment>');
    console.error('       npm run monitoring:report <environment>');
    console.error('Environments: development, staging, production');
    process.exit(1);
  }

  const setup = new MonitoringSetup(environment);

  switch (command) {
    case 'setup':
      await setup.setupMonitoring();
      break;

    case 'report':
      await setup.generateMonitoringReport();
      break;

    default:
      console.log('Monitoring Setup Tool');
      console.log('');
      console.log('Commands:');
      console.log('  setup <env>    Set up monitoring for environment');
      console.log('  report <env>   Generate monitoring configuration report');
      console.log('');
      console.log('Examples:');
      console.log('  npm run monitoring:setup production');
      console.log('  npm run monitoring:report staging');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { MonitoringSetup };