import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Alert, AlertDescription } from '../ui/alert';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  Zap, 
  MessageSquare, 
  FileText,
  Calendar,
  DollarSign
} from 'lucide-react';
import { subscriptionService } from '~/lib/subscription-service';
import { useSubscriptionGuard, FREE_LIMITS, PRO_LIMITS } from '~/lib/subscription-guard';
import { useAuth } from '~/lib/auth-context';
import { AIUsageTracker } from '~/lib/ai-usage-tracker';
import type { AIUsageTracking } from '~/lib/subscription-service';
import type { UsageSummary, UsageAlert } from '~/lib/ai-usage-tracker';

interface UsageStats {
  today: AIUsageTracking | null;
  thisMonth: AIUsageTracking[];
  totalCostThisMonth: number;
  averageDailyCost: number;
}

interface EnhancedUsageStats {
  dailyUsage: UsageSummary;
  monthlyUsage: UsageSummary;
  alerts: UsageAlert[];
  hourlyStats: Array<{
    hour: Date;
    requests: number;
    tokens: number;
    cost: number;
    serviceBreakdown: { [key: string]: { requests: number; tokens: number; cost: number } };
  }>;
}

export function UsageDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { featureAccess, isProSubscriber } = useSubscriptionGuard();
  
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [enhancedStats, setEnhancedStats] = useState<EnhancedUsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (!user) return;

    loadUsageStats();
    loadEnhancedStats();
  }, [user, selectedMonth, selectedYear]);

  const loadUsageStats = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const [todayUsage, monthlyUsage] = await Promise.all([
        subscriptionService.getDailyAIUsage(user.id),
        subscriptionService.getMonthlyAIUsage(user.id, selectedYear, selectedMonth + 1)
      ]);

      const totalCostThisMonth = monthlyUsage.reduce((sum, day) => sum + day.total_cost_cents, 0);
      const averageDailyCost = monthlyUsage.length > 0 ? totalCostThisMonth / monthlyUsage.length : 0;

      setUsageStats({
        today: todayUsage,
        thisMonth: monthlyUsage,
        totalCostThisMonth,
        averageDailyCost
      });
    } catch (error) {
      console.error('Error loading usage stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEnhancedStats = async () => {
    if (!user) return;

    try {
      const [dailyUsage, monthlyUsage, alerts, hourlyStats] = await Promise.all([
        AIUsageTracker.getDailyUsage(user.id),
        AIUsageTracker.getMonthlyUsage(user.id, selectedYear, selectedMonth + 1),
        AIUsageTracker.getUsageAlerts(user.id),
        AIUsageTracker.getHourlyUsageStats(user.id, 24)
      ]);

      setEnhancedStats({
        dailyUsage,
        monthlyUsage,
        alerts,
        hourlyStats
      });
    } catch (error) {
      console.error('Error loading enhanced usage stats:', error);
    }
  };

  const formatCost = (costInCents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(costInCents / 100);
  };

  const getUsagePercentage = (used: number, limit: number) => {
    if (limit === -1) return 0; // 무제한
    return Math.min((used / limit) * 100, 100);
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 70) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const limits = isProSubscriber ? PRO_LIMITS : FREE_LIMITS;
  const todayUsage = usageStats?.today;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
                <div className="h-2 bg-gray-200 rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Usage Dashboard</h2>
          <p className="text-gray-600">
            Track your AI usage and costs
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={isProSubscriber ? 'default' : 'secondary'}>
            {isProSubscriber ? 'Pro Plan' : 'Free Plan'}
          </Badge>
        </div>
      </div>

      {/* Enhanced Usage Alerts */}
      {enhancedStats?.alerts && enhancedStats.alerts.length > 0 && (
        <div className="space-y-2">
          {enhancedStats.alerts.slice(0, 3).map((alert, index) => (
            <Alert 
              key={index}
              className={
                alert.level === 'critical' 
                  ? 'border-red-200 bg-red-50' 
                  : alert.level === 'warning'
                  ? 'border-yellow-200 bg-yellow-50'
                  : 'border-blue-200 bg-blue-50'
              }
            >
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>{alert.message}</span>
                  <Badge variant={alert.level === 'critical' ? 'destructive' : 'secondary'}>
                    {alert.percentage.toFixed(1)}%
                  </Badge>
                </div>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* 사용량 제한 경고 */}
      {!isProSubscriber && featureAccess && (
        <Alert className="border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-yellow-800 mb-1">
                  Daily Usage Limits Active
                </div>
                <div className="text-sm text-yellow-700">
                  Upgrade to Pro for unlimited AI features and advanced analytics
                </div>
              </div>
              <Button size="sm" className="bg-yellow-600 hover:bg-yellow-700">
                Upgrade to Pro
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* 오늘의 사용량 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Ghost Text 사용량 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ghost Text</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayUsage?.ghost_text_requests || 0}
              {limits.ghostTextDaily !== -1 && (
                <span className="text-sm font-normal text-gray-500">
                  /{limits.ghostTextDaily}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              {limits.ghostTextDaily === -1 ? 'Unlimited' : 'requests today'}
            </p>
            {limits.ghostTextDaily !== -1 && (
              <Progress 
                value={getUsagePercentage(todayUsage?.ghost_text_requests || 0, limits.ghostTextDaily)}
                className="h-2"
              />
            )}
            <div className="flex items-center justify-between mt-2 text-xs">
              <span className="text-gray-500">
                {todayUsage?.ghost_text_tokens || 0} tokens
              </span>
              {limits.ghostTextDaily !== -1 && (
                <span className={getUsageColor(getUsagePercentage(todayUsage?.ghost_text_requests || 0, limits.ghostTextDaily))}>
                  {Math.round(getUsagePercentage(todayUsage?.ghost_text_requests || 0, limits.ghostTextDaily))}%
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* AI Chat 사용량 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Chat</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayUsage?.chat_requests || 0}
              {limits.aiChatDaily !== -1 && (
                <span className="text-sm font-normal text-gray-500">
                  /{limits.aiChatDaily}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              {limits.aiChatDaily === -1 ? 'Unlimited' : 'requests today'}
            </p>
            {limits.aiChatDaily !== -1 && (
              <Progress 
                value={getUsagePercentage(todayUsage?.chat_requests || 0, limits.aiChatDaily)}
                className="h-2"
              />
            )}
            <div className="flex items-center justify-between mt-2 text-xs">
              <span className="text-gray-500">
                {todayUsage?.chat_tokens || 0} tokens
              </span>
              {limits.aiChatDaily !== -1 && (
                <span className={getUsageColor(getUsagePercentage(todayUsage?.chat_requests || 0, limits.aiChatDaily))}>
                  {Math.round(getUsagePercentage(todayUsage?.chat_requests || 0, limits.aiChatDaily))}%
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Smart Import 사용량 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Smart Import</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayUsage?.smart_import_requests || 0}
              {limits.smartImportDaily !== -1 && (
                <span className="text-sm font-normal text-gray-500">
                  /{limits.smartImportDaily}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              {limits.smartImportDaily === -1 ? 'Unlimited' : 'requests today'}
            </p>
            {limits.smartImportDaily !== -1 && (
              <Progress 
                value={getUsagePercentage(todayUsage?.smart_import_requests || 0, limits.smartImportDaily)}
                className="h-2"
              />
            )}
            <div className="flex items-center justify-between mt-2 text-xs">
              <span className="text-gray-500">
                {todayUsage?.smart_import_tokens || 0} tokens
              </span>
              {limits.smartImportDaily !== -1 && (
                <span className={getUsageColor(getUsagePercentage(todayUsage?.smart_import_requests || 0, limits.smartImportDaily))}>
                  {Math.round(getUsagePercentage(todayUsage?.smart_import_requests || 0, limits.smartImportDaily))}%
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 비용 정보 (Pro 사용자만) */}
      {isProSubscriber && usageStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Cost</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCost(todayUsage?.total_cost_cents || 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                AI API usage cost
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCost(usageStats.totalCostThisMonth)}
              </div>
              <p className="text-xs text-muted-foreground">
                Avg: {formatCost(usageStats.averageDailyCost)}/day
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 월별 사용량 차트 (간단한 표 형태) */}
      {usageStats && usageStats.thisMonth.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Monthly Usage Breakdown</span>
            </CardTitle>
            <CardDescription>
              Daily usage statistics for {new Date(selectedYear, selectedMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {usageStats.thisMonth.slice(-7).reverse().map((day) => (
                <div key={day.date} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                  <div className="flex items-center space-x-4">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium">
                      {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <div className="flex items-center space-x-6 text-sm">
                    <div className="text-center">
                      <div className="font-medium">{day.ghost_text_requests}</div>
                      <div className="text-xs text-gray-500">Ghost</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium">{day.chat_requests}</div>
                      <div className="text-xs text-gray-500">Chat</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium">{day.smart_import_requests}</div>
                      <div className="text-xs text-gray-500">Import</div>
                    </div>
                    {isProSubscriber && (
                      <div className="text-center">
                        <div className="font-medium">{formatCost(day.total_cost_cents)}</div>
                        <div className="text-xs text-gray-500">Cost</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Token Usage Breakdown */}
      {enhancedStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Token Usage Today</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Input Tokens:</span>
                  <span className="font-medium">{enhancedStats.dailyUsage.inputTokens.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Output Tokens:</span>
                  <span className="font-medium">{enhancedStats.dailyUsage.outputTokens.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold border-t pt-2">
                  <span>Total:</span>
                  <span>{enhancedStats.dailyUsage.totalTokens.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-green-600">
                  <span>Cost:</span>
                  <span>${enhancedStats.dailyUsage.totalCostUsd.toFixed(4)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Service Breakdown</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(enhancedStats.dailyUsage.serviceBreakdown).map(([service, stats]) => (
                  <div key={service} className="flex justify-between text-sm">
                    <span className="capitalize">{service.replace('_', ' ')}:</span>
                    <div className="text-right">
                      <div className="font-medium">{stats.requests} requests</div>
                      <div className="text-xs text-muted-foreground">
                        ${stats.cost.toFixed(4)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 비용 최적화 팁 */}
      {isProSubscriber && usageStats && usageStats.totalCostThisMonth > 500 && (
        <Alert>
          <TrendingUp className="h-4 w-4" />
          <AlertDescription>
            <div className="font-medium mb-1">Cost Optimization Tips</div>
            <ul className="text-sm space-y-1">
              <li>• Consider using shorter prompts for Ghost Text to reduce token usage</li>
              <li>• Use AI Chat for specific questions rather than general conversation</li>
              <li>• Smart Import analysis is most cost-effective for longer documents</li>
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}