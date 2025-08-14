/**
 * Monitoring Dashboard Component
 * Displays performance metrics, error reports, and usage statistics
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './card';
import { Badge } from './badge';
import { Button } from './button';
import { Progress } from './progress';
import { 
  Activity, 
  AlertTriangle, 
  BarChart3, 
  Brain, 
  Clock, 
  DollarSign, 
  Download,
  Eye,
  MemoryStick,
  Network,
  RefreshCw,
  TrendingUp,
  Users,
  Zap
} from 'lucide-react';
import { usePerformanceMonitor } from '../../lib/performance-monitor';
import { useMemoryMonitor } from '../../lib/memory-monitor';
import { useNetworkErrorHandler } from '../../lib/network-error-handler';
import { useMonitoring, AIUsageCostCalculator } from '../../lib/monitoring-system';

interface MonitoringDashboardProps {
  className?: string;
  showDetails?: boolean;
}

export function MonitoringDashboard({ className, showDetails = false }: MonitoringDashboardProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'performance' | 'errors' | 'usage' | 'network'>('performance');
  
  const { getVitals, getSummary } = usePerformanceMonitor();
  const { usageMB, heapUsage, recommendations } = useMemoryMonitor();
  const { networkStatus } = useNetworkErrorHandler();
  const { getUsageStats } = useMonitoring();

  // Only show in development or when explicitly enabled
  useEffect(() => {
    const shouldShow = process.env.NODE_ENV === 'development' || 
                     localStorage.getItem('show-monitoring-dashboard') === 'true' ||
                     showDetails;
    setIsVisible(shouldShow);
  }, [showDetails]);

  if (!isVisible) {
    return null;
  }

  const vitals = getVitals();
  const performanceSummary = getSummary();
  const usageStats = getUsageStats();

  return (
    <div className={`fixed bottom-4 right-4 z-50 ${className}`}>
      <Card className="w-96 max-h-96 overflow-hidden bg-gray-900/95 backdrop-blur border-gray-700">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-gray-200 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              System Monitor
            </CardTitle>
            <div className="flex items-center gap-1">
              <NetworkStatusIndicator status={networkStatus} />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsVisible(false)}
                className="h-6 w-6 p-0 text-gray-400 hover:text-gray-200"
              >
                ×
              </Button>
            </div>
          </div>
          
          {/* Tab Navigation */}
          <div className="flex gap-1 mt-2">
            {[
              { id: 'performance', label: 'Perf', icon: Zap },
              { id: 'errors', label: 'Errors', icon: AlertTriangle },
              { id: 'usage', label: 'Usage', icon: BarChart3 },
              { id: 'network', label: 'Net', icon: Network }
            ].map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant={activeTab === id ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab(id as any)}
                className="h-6 px-2 text-xs"
              >
                <Icon className="w-3 h-3 mr-1" />
                {label}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="pt-0 pb-2 text-xs">
          {activeTab === 'performance' && (
            <PerformanceTab vitals={vitals} summary={performanceSummary} />
          )}
          {activeTab === 'errors' && (
            <ErrorsTab />
          )}
          {activeTab === 'usage' && (
            <UsageTab stats={usageStats} />
          )}
          {activeTab === 'network' && (
            <NetworkTab status={networkStatus} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Performance Tab
function PerformanceTab({ vitals, summary }: any) {
  // Calculate memory usage
  const memoryInfo = (performance as any)?.memory || {};
  const usedJSHeapSize = memoryInfo.usedJSHeapSize || 0;
  const totalJSHeapSize = memoryInfo.totalJSHeapSize || 0;
  
  const usageMB = usedJSHeapSize / (1024 * 1024);
  const heapUsage = totalJSHeapSize > 0 ? (usedJSHeapSize / totalJSHeapSize) * 100 : 0;

  return (
    <div className="space-y-3">
      {/* Core Web Vitals */}
      <div>
        <h4 className="text-gray-300 font-medium mb-2 flex items-center gap-1">
          <TrendingUp className="w-3 h-3" />
          Core Web Vitals
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <MetricCard
            label="FCP"
            value={vitals.FCP ? `${Math.round(vitals.FCP)}ms` : 'N/A'}
            status={getVitalStatus('FCP', vitals.FCP)}
          />
          <MetricCard
            label="LCP"
            value={vitals.LCP ? `${Math.round(vitals.LCP)}ms` : 'N/A'}
            status={getVitalStatus('LCP', vitals.LCP)}
          />
          <MetricCard
            label="FID"
            value={vitals.FID ? `${Math.round(vitals.FID)}ms` : 'N/A'}
            status={getVitalStatus('FID', vitals.FID)}
          />
          <MetricCard
            label="CLS"
            value={vitals.CLS ? vitals.CLS.toFixed(3) : 'N/A'}
            status={getVitalStatus('CLS', vitals.CLS)}
          />
        </div>
      </div>

      {/* Memory Usage */}
      <div>
        <h4 className="text-gray-300 font-medium mb-2 flex items-center gap-1">
          <MemoryStick className="w-3 h-3" />
          Memory
        </h4>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-400">Usage</span>
            <span className="text-gray-200">{usageMB.toFixed(1)} MB</span>
          </div>
          <Progress value={Math.min(heapUsage, 100)} className="h-1" />
        </div>
      </div>

      {/* Recommendations */}
      {summary.recommendations.length > 0 && (
        <div>
          <h4 className="text-gray-300 font-medium mb-1">Recommendations</h4>
          <div className="text-gray-400 text-xs space-y-1">
            {summary.recommendations.slice(0, 2).map((rec, index) => (
              <div key={index} className="flex items-start gap-1">
                <span className="text-yellow-400 mt-0.5">•</span>
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Errors Tab
function ErrorsTab() {
  const [errorReports, setErrorReports] = useState<any[]>([]);

  useEffect(() => {
    try {
      const reports = JSON.parse(localStorage.getItem('error-reports') || '[]');
      setErrorReports(reports.slice(-5)); // Last 5 errors
    } catch (error) {
      console.error('Failed to load error reports:', error);
    }
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-gray-300 font-medium flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          Recent Errors ({errorReports.length})
        </h4>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const data = JSON.stringify(errorReports, null, 2);
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `error-reports-${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="h-6 px-2"
        >
          <Download className="w-3 h-3" />
        </Button>
      </div>

      {errorReports.length === 0 ? (
        <div className="text-gray-400 text-center py-4">
          No errors recorded
        </div>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {errorReports.map((report, index) => (
            <div key={index} className="bg-red-500/10 border border-red-500/20 rounded p-2">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-red-300 font-medium truncate">
                    {report.error?.name || 'Unknown Error'}
                  </div>
                  <div className="text-gray-400 text-xs truncate">
                    {report.error?.message || 'No message'}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {new Date(report.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Usage Tab
function UsageTab({ stats }: any) {
  const aiUsage = stats.aiUsage || {};
  const dailyCostLimit = AIUsageCostCalculator.getDailyCostLimit();
  const costPercentage = (aiUsage.totalCost / dailyCostLimit) * 100;

  return (
    <div className="space-y-3">
      {/* Session Info */}
      <div>
        <h4 className="text-gray-300 font-medium mb-2 flex items-center gap-1">
          <Users className="w-3 h-3" />
          Session
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <MetricCard
            label="Duration"
            value={formatDuration(stats.sessionDuration)}
          />
          <MetricCard
            label="Events"
            value={stats.totalEvents.toString()}
          />
        </div>
      </div>

      {/* AI Usage */}
      {aiUsage.totalCost > 0 && (
        <div>
          <h4 className="text-gray-300 font-medium mb-2 flex items-center gap-1">
            <Brain className="w-3 h-3" />
            AI Usage
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Cost</span>
              <span className="text-gray-200">${aiUsage.totalCost.toFixed(4)}</span>
            </div>
            <Progress value={Math.min(costPercentage, 100)} className="h-1" />
            <div className="grid grid-cols-2 gap-2">
              <MetricCard
                label="Tokens"
                value={aiUsage.totalTokens.toLocaleString()}
              />
              <MetricCard
                label="Avg Time"
                value={`${Math.round(aiUsage.avgResponseTime)}ms`}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Network Tab
function NetworkTab({ status }: any) {
  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-gray-300 font-medium mb-2 flex items-center gap-1">
          <Network className="w-3 h-3" />
          Connection
        </h4>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-400">Status</span>
            <Badge variant={status.isOnline ? 'default' : 'destructive'}>
              {status.isOnline ? 'Online' : 'Offline'}
            </Badge>
          </div>
          
          {status.effectiveType && (
            <div className="flex justify-between">
              <span className="text-gray-400">Type</span>
              <span className="text-gray-200">{status.effectiveType}</span>
            </div>
          )}
          
          {status.downlink && (
            <div className="flex justify-between">
              <span className="text-gray-400">Speed</span>
              <span className="text-gray-200">{status.downlink} Mbps</span>
            </div>
          )}
          
          {status.rtt && (
            <div className="flex justify-between">
              <span className="text-gray-400">Latency</span>
              <span className="text-gray-200">{status.rtt}ms</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Helper Components
function MetricCard({ label, value, status }: { 
  label: string; 
  value: string; 
  status?: 'good' | 'needs-improvement' | 'poor' 
}) {
  const statusColors = {
    good: 'text-green-400',
    'needs-improvement': 'text-yellow-400',
    poor: 'text-red-400'
  };

  return (
    <div className="bg-gray-800/50 rounded p-2">
      <div className="text-gray-400 text-xs">{label}</div>
      <div className={`font-medium ${status ? statusColors[status] : 'text-gray-200'}`}>
        {value}
      </div>
    </div>
  );
}

function NetworkStatusIndicator({ status }: { status: any }) {
  return (
    <div className="flex items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${status.isOnline ? 'bg-green-400' : 'bg-red-400'}`} />
      <span className="text-xs text-gray-400">
        {status.isOnline ? 'Online' : 'Offline'}
      </span>
    </div>
  );
}

// Helper Functions
function getVitalStatus(name: string, value?: number): 'good' | 'needs-improvement' | 'poor' | undefined {
  if (!value) return undefined;
  
  const thresholds = {
    FCP: { good: 1800, poor: 3000 },
    LCP: { good: 2500, poor: 4000 },
    FID: { good: 100, poor: 300 },
    CLS: { good: 0.1, poor: 0.25 }
  };

  const threshold = thresholds[name as keyof typeof thresholds];
  if (!threshold) return undefined;

  if (value <= threshold.good) return 'good';
  if (value <= threshold.poor) return 'needs-improvement';
  return 'poor';
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

// Development toggle
export function toggleMonitoringDashboard() {
  const current = localStorage.getItem('show-monitoring-dashboard') === 'true';
  localStorage.setItem('show-monitoring-dashboard', (!current).toString());
  window.location.reload();
}