import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { 
  TrendingUp, 
  DollarSign, 
  Lightbulb, 
  Target, 
  AlertTriangle,
  CheckCircle,
  X
} from 'lucide-react';
import { subscriptionService } from '~/lib/subscription-service';
import { useAuth } from '~/lib/auth-context';
import { useSubscriptionGuard } from '~/lib/subscription-guard';

interface CostOptimizationTip {
  id: string;
  title: string;
  description: string;
  potentialSavings: number; // 센트 단위
  difficulty: 'easy' | 'medium' | 'hard';
  category: 'ghost_text' | 'ai_chat' | 'smart_import' | 'general';
}

interface CostAnalysis {
  dailyCostCents: number;
  monthlyCostCents: number;
  projectedMonthlyCostCents: number;
  isOverBudget: boolean;
  topCostCategory: string;
  optimizationTips: CostOptimizationTip[];
}

export function CostOptimizationAlert() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isProSubscriber } = useSubscriptionGuard();
  
  const [costAnalysis, setCostAnalysis] = useState<CostAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [implementedTips, setImplementedTips] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user || !isProSubscriber) {
      setLoading(false);
      return;
    }

    analyzeCosts();
  }, [user, isProSubscriber]);

  const analyzeCosts = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const now = new Date();
      const [dailyUsage, monthlyUsage] = await Promise.all([
        subscriptionService.getDailyAIUsage(user.id),
        subscriptionService.getMonthlyAIUsage(user.id, now.getFullYear(), now.getMonth() + 1)
      ]);

      const dailyCostCents = dailyUsage?.total_cost_cents || 0;
      const monthlyCostCents = monthlyUsage.reduce((sum, day) => sum + day.total_cost_cents, 0);
      
      // 월말까지 남은 일수 기반 예상 비용 계산
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const daysPassed = now.getDate();
      const averageDailyCost = monthlyCostCents / daysPassed;
      const projectedMonthlyCostCents = averageDailyCost * daysInMonth;

      // 가장 비용이 많이 드는 카테고리 찾기
      const ghostTextCost = monthlyUsage.reduce((sum, day) => sum + (day.ghost_text_tokens * 0.003 / 1000 * 100), 0);
      const chatCost = monthlyUsage.reduce((sum, day) => sum + (day.chat_tokens * 0.015 / 1000 * 100), 0);
      const importCost = monthlyUsage.reduce((sum, day) => sum + (day.smart_import_tokens * 0.009 / 1000 * 100), 0);

      let topCostCategory = 'general';
      if (ghostTextCost > chatCost && ghostTextCost > importCost) {
        topCostCategory = 'ghost_text';
      } else if (chatCost > importCost) {
        topCostCategory = 'ai_chat';
      } else if (importCost > 0) {
        topCostCategory = 'smart_import';
      }

      const analysis: CostAnalysis = {
        dailyCostCents,
        monthlyCostCents,
        projectedMonthlyCostCents,
        isOverBudget: projectedMonthlyCostCents > 2000, // $20/월 기준
        topCostCategory,
        optimizationTips: generateOptimizationTips(topCostCategory, projectedMonthlyCostCents)
      };

      setCostAnalysis(analysis);
    } catch (error) {
      console.error('Error analyzing costs:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateOptimizationTips = (topCategory: string, projectedCostCents: number): CostOptimizationTip[] => {
    const tips: CostOptimizationTip[] = [];

    // 카테고리별 최적화 팁
    if (topCategory === 'ghost_text') {
      tips.push({
        id: 'ghost-text-shorter-context',
        title: 'Use shorter context for Ghost Text',
        description: 'Reduce the amount of previous text Ghost Text considers for suggestions. This can reduce token usage by 20-30%.',
        potentialSavings: Math.round(projectedCostCents * 0.25),
        difficulty: 'easy',
        category: 'ghost_text'
      });

      tips.push({
        id: 'ghost-text-selective-use',
        title: 'Use Ghost Text selectively',
        description: 'Enable Ghost Text only when you need inspiration, rather than keeping it on all the time.',
        potentialSavings: Math.round(projectedCostCents * 0.4),
        difficulty: 'medium',
        category: 'ghost_text'
      });
    }

    if (topCategory === 'ai_chat') {
      tips.push({
        id: 'ai-chat-specific-questions',
        title: 'Ask specific questions',
        description: 'Instead of general conversation, ask specific, focused questions to get more value per token.',
        potentialSavings: Math.round(projectedCostCents * 0.3),
        difficulty: 'easy',
        category: 'ai_chat'
      });

      tips.push({
        id: 'ai-chat-batch-questions',
        title: 'Batch related questions',
        description: 'Ask multiple related questions in one message instead of separate conversations.',
        potentialSavings: Math.round(projectedCostCents * 0.2),
        difficulty: 'easy',
        category: 'ai_chat'
      });
    }

    if (topCategory === 'smart_import') {
      tips.push({
        id: 'smart-import-longer-docs',
        title: 'Use Smart Import for longer documents',
        description: 'Smart Import is most cost-effective for documents over 10,000 words. For shorter texts, manual setup might be more economical.',
        potentialSavings: Math.round(projectedCostCents * 0.15),
        difficulty: 'medium',
        category: 'smart_import'
      });
    }

    // 일반적인 최적화 팁
    tips.push({
      id: 'general-review-usage',
      title: 'Review daily usage patterns',
      description: 'Check your usage dashboard regularly to identify peak usage times and optimize accordingly.',
      potentialSavings: Math.round(projectedCostCents * 0.1),
      difficulty: 'easy',
      category: 'general'
    });

    return tips.slice(0, 3); // 최대 3개 팁만 표시
  };

  const handleImplementTip = (tipId: string) => {
    setImplementedTips(prev => new Set(prev).add(tipId));
  };

  const formatCost = (costInCents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(costInCents / 100);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading || !isProSubscriber || !costAnalysis || dismissed) {
    return null;
  }

  // 비용이 낮으면 알림 표시하지 않음
  if (costAnalysis.projectedMonthlyCostCents < 500) { // $5/월 미만
    return null;
  }

  return (
    <div className="space-y-4">
      {/* 비용 경고 알림 */}
      {costAnalysis.isOverBudget && (
        <Alert className="border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <div className="font-medium text-yellow-800 mb-1">
                High Usage Alert
              </div>
              <div className="text-sm text-yellow-700">
                Your projected monthly cost is {formatCost(costAnalysis.projectedMonthlyCostCents)}. 
                Consider optimizing your usage to reduce costs.
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDismissed(true)}
              className="text-yellow-600 hover:text-yellow-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* 최적화 팁 카드 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Lightbulb className="h-5 w-5 text-blue-600" />
            <span>Cost Optimization Tips</span>
          </CardTitle>
          <CardDescription>
            Save up to {formatCost(costAnalysis.optimizationTips.reduce((sum, tip) => sum + tip.potentialSavings, 0))} 
            per month with these optimization strategies
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {costAnalysis.optimizationTips.map((tip) => (
              <div
                key={tip.id}
                className={`p-4 rounded-lg border ${
                  implementedTips.has(tip.id) 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h4 className="font-medium text-gray-900">{tip.title}</h4>
                      <Badge className={getDifficultyColor(tip.difficulty)}>
                        {tip.difficulty}
                      </Badge>
                      {implementedTips.has(tip.id) && (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{tip.description}</p>
                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      <span className="flex items-center space-x-1">
                        <DollarSign className="h-3 w-3" />
                        <span>Save up to {formatCost(tip.potentialSavings)}/month</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Target className="h-3 w-3" />
                        <span>{tip.category.replace('_', ' ')}</span>
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    {!implementedTips.has(tip.id) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImplementTip(tip.id)}
                      >
                        Mark as Done
                      </Button>
                    ) : (
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        Implemented
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 비용 요약 */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-900">Cost Summary</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-blue-700">Today's Cost</div>
                <div className="font-medium text-blue-900">
                  {formatCost(costAnalysis.dailyCostCents)}
                </div>
              </div>
              <div>
                <div className="text-blue-700">Projected Monthly</div>
                <div className="font-medium text-blue-900">
                  {formatCost(costAnalysis.projectedMonthlyCostCents)}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}