import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BarChart3, 
  ChevronDown, 
  Brain, 
  Settings, 
  TrendingUp,
  Target,
  Clock,
  Zap,
  Eye,
  EyeOff,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Edit,
  Trash2,
  PlusCircle
} from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { cn } from "~/lib/utils";
import { useEmotionInsights } from "~/hooks/useEmotionInsights";
import type { EmotionSentiment } from "~/types/emotion.types";

interface EmotionInsightsCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  userId: string;
}

// Emotion color mapping for visualization
const getEmotionColor = (emotion: EmotionSentiment) => {
  switch (emotion) {
    case 'positive': return 'bg-green-500';
    case 'negative': return 'bg-red-500';
    case 'neutral': return 'bg-gray-500';
    case 'mixed': return 'bg-yellow-500';
    default: return 'bg-gray-500';
  }
};

const getEmotionTextColor = (emotion: EmotionSentiment) => {
  switch (emotion) {
    case 'positive': return 'text-green-400';
    case 'negative': return 'text-red-400';
    case 'neutral': return 'text-gray-400';
    case 'mixed': return 'text-yellow-400';
    default: return 'text-gray-400';
  }
};

export function EmotionInsightsCard({ 
  isExpanded, 
  onToggle,
  userId
}: EmotionInsightsCardProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'patterns' | 'rules'>('patterns');
  
  // Emotion insights and patterns
  const {
    data: insights,
    isLoading,
    error,
    hasEnoughData,
    learningProgress,
    confidenceLevel,
    mostProductiveEmotion,
    getTopRules,
    refreshInsights
  } = useEmotionInsights({
    autoRefresh: false,
    includeRules: true
  });

  // Get dominant emotions with percentages
  const getDominantEmotionsWithPercentage = () => {
    if (!insights?.emotionProductivity || insights.emotionProductivity.length === 0) {
      return [];
    }

    const totalEvents = insights.totalEvents;
    return insights.dominantEmotions.map(emotion => {
      const emotionData = insights.emotionProductivity.find(p => p.emotion === emotion);
      const percentage = emotionData ? Math.round((emotionData.averageWPM / 100) * 100) : 0;
      return { emotion, percentage, data: emotionData };
    }).slice(0, 4); // Top 4 emotions
  };

  const emotionDistribution = getDominantEmotionsWithPercentage();
  const topRules = getTopRules(5);

  if (isLoading) {
    return (
      <Card className="border-white/10 bg-gray-900/30">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <span className="font-medium text-sm text-white">
              {t("emotion.insights")}
            </span>
          </div>
          <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isExpanded && "rotate-180")} />
        </CardHeader>
        {isExpanded && (
          <CardContent className="p-3 pt-0">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-gray-700 rounded"></div>
              <div className="h-2 bg-gray-700 rounded"></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-12 bg-gray-700 rounded"></div>
                <div className="h-12 bg-gray-700 rounded"></div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30",
        hasEnoughData && "ring-1 ring-blue-500/30",
        error && "ring-1 ring-red-500/30"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
        role="button"
        tabIndex={0}
        aria-label={t("emotion.toggleCard")}
        aria-expanded={isExpanded}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        <div className="flex items-center gap-2">
          <BarChart3 className={cn(
            "w-4 h-4",
            hasEnoughData ? "text-blue-300" : "text-blue-400",
            error && "text-red-400"
          )} />
          <span className="font-medium text-sm text-white">
            {t("emotion.insights")}
          </span>
          {hasEnoughData && (
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
          )}
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-gray-400 transition-transform",
            isExpanded && "rotate-180"
          )}
        />
      </CardHeader>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="p-3 pt-0 space-y-3">
              {/* Error state */}
              {error && (
                <div className="bg-red-900/20 border border-red-500/30 rounded p-2">
                  <div className="text-red-400 text-xs flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {error}
                  </div>
                  <Button
                    onClick={refreshInsights}
                    size="sm"
                    variant="outline"
                    className="mt-2 h-6 text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                  >
                    {t("common.retry")}
                  </Button>
                </div>
              )}

              {/* Learning Progress */}
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                  <span>{t("emotion.learningProgress")}</span>
                  <span>
                    {learningProgress}% • {confidenceLevel} {t("emotion.confidence")}
                  </span>
                </div>
                <div className="relative">
                  <Progress
                    value={learningProgress}
                    className="h-2"
                  />
                  <div 
                    className={cn(
                      "absolute top-0 left-0 h-2 rounded-full transition-all",
                      learningProgress >= 80 ? "bg-green-500" :
                      learningProgress >= 50 ? "bg-blue-500" : "bg-yellow-500"
                    )}
                    style={{ width: `${learningProgress}%` }}
                  />
                </div>
                {insights && (
                  <div className="text-xs text-gray-500 mt-1">
                    {insights.totalEvents} {t("emotion.events")} • {insights.personalRulesCount} {t("emotion.rules")}
                  </div>
                )}
              </div>

              {/* Tab Navigation */}
              <div className="flex bg-gray-800/50 rounded p-1">
                <button
                  onClick={() => setActiveTab('patterns')}
                  className={cn(
                    "flex-1 px-2 py-1 text-xs rounded transition-colors",
                    activeTab === 'patterns' 
                      ? "bg-blue-600 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <BarChart3 className="w-3 h-3 inline mr-1" />
                  {t("emotion.patterns")}
                </button>
                <button
                  onClick={() => setActiveTab('rules')}
                  className={cn(
                    "flex-1 px-2 py-1 text-xs rounded transition-colors",
                    activeTab === 'rules' 
                      ? "bg-purple-600 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <Settings className="w-3 h-3 inline mr-1" />
                  {t("emotion.rules")} ({topRules.length})
                </button>
              </div>

              {/* Patterns Tab */}
              {activeTab === 'patterns' && (
                <div className="space-y-3">
                  {/* Emotion Distribution */}
                  {emotionDistribution.length > 0 && (
                    <div>
                      <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                        <BarChart3 className="w-3 h-3" />
                        {t("emotion.emotionDistribution")}
                      </div>
                      <div className="space-y-2">
                        {emotionDistribution.map(({ emotion, percentage, data }) => (
                          <div key={emotion} className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs">
                              <div className={cn("w-2 h-2 rounded-full", getEmotionColor(emotion))}></div>
                              <span className={cn("capitalize", getEmotionTextColor(emotion))}>
                                {t(`emotion.sentiments.${emotion}`)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <div className="text-gray-400">
                                {data ? Math.round(data.averageWPM) : 0} WPM
                              </div>
                              <div className="w-12 bg-gray-700 rounded-full h-1">
                                <div 
                                  className={cn("h-1 rounded-full", getEmotionColor(emotion))}
                                  style={{ width: `${Math.min(percentage, 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Best Performance */}
                  {mostProductiveEmotion && (
                    <div className="bg-green-900/20 border border-green-500/30 rounded p-2">
                      <div className="text-green-400 text-xs flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        {t("emotion.bestPerformance")}
                      </div>
                      <div className="text-white text-xs mt-1 font-medium capitalize">
                        {t(`emotion.sentiments.${mostProductiveEmotion.emotion}`)} 
                        <span className="text-gray-400 ml-1">
                          ({Math.round(mostProductiveEmotion.averageWPM)} WPM)
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Optimal States */}
                  {insights?.optimalStates && (
                    <div>
                      <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {t("emotion.optimalStates")}
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-xs">
                        <div className="bg-gray-800/50 rounded p-1">
                          <div className="text-purple-400 text-xs">
                            {t("emotion.creative")}
                          </div>
                          <div className="text-white text-xs capitalize">
                            {insights.optimalStates.creative.map(e => 
                              t(`emotion.sentiments.${e}`)
                            ).join(', ')}
                          </div>
                        </div>
                        <div className="bg-gray-800/50 rounded p-1">
                          <div className="text-blue-400 text-xs">
                            {t("emotion.editing")}
                          </div>
                          <div className="text-white text-xs capitalize">
                            {insights.optimalStates.editing.map(e => 
                              t(`emotion.sentiments.${e}`)
                            ).join(', ')}
                          </div>
                        </div>
                        <div className="bg-gray-800/50 rounded p-1">
                          <div className="text-green-400 text-xs">
                            {t("emotion.review")}
                          </div>
                          <div className="text-white text-xs capitalize">
                            {insights.optimalStates.review.map(e => 
                              t(`emotion.sentiments.${e}`)
                            ).join(', ')}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Rules Tab */}
              {activeTab === 'rules' && (
                <div className="space-y-3">
                  {/* Active Rules */}
                  {topRules.length > 0 ? (
                    <div>
                      <div className="text-xs text-gray-400 mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Settings className="w-3 h-3" />
                          {t("emotion.activeRules")}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 text-xs border-purple-500/50 text-purple-300 hover:bg-purple-500/10"
                        >
                          <PlusCircle className="w-3 h-3 mr-1" />
                          {t("emotion.addRule")}
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {topRules.map((rule) => (
                          <div key={rule.id} className="bg-gray-800/50 rounded p-2">
                            <div className="flex items-center justify-between mb-1">
                              <div className="text-white text-xs font-medium">
                                {rule.name}
                              </div>
                              <div className="flex items-center gap-1">
                                <Switch 
                                  checked={true} 
                                  size="sm"
                                  className="scale-75"
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-4 w-4 p-0 text-gray-400 hover:text-white"
                                >
                                  <Edit className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <div className="text-gray-400">
                                {t("emotion.effectiveness")}: 
                                <span className={cn(
                                  "ml-1",
                                  rule.effectiveness >= 0.8 ? "text-green-400" :
                                  rule.effectiveness >= 0.6 ? "text-yellow-400" : "text-red-400"
                                )}>
                                  {Math.round(rule.effectiveness * 100)}%
                                </span>
                              </div>
                              <div className="text-gray-500">
                                {rule.usageCount} {t("emotion.uses")}
                              </div>
                            </div>
                            <div className="mt-1">
                              <div className="w-full bg-gray-700 rounded-full h-1">
                                <div 
                                  className={cn(
                                    "h-1 rounded-full transition-all",
                                    rule.effectiveness >= 0.8 ? "bg-green-500" :
                                    rule.effectiveness >= 0.6 ? "bg-yellow-500" : "bg-red-500"
                                  )}
                                  style={{ width: `${rule.effectiveness * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-blue-900/20 border border-blue-500/30 rounded p-2">
                      <div className="text-blue-400 text-xs flex items-center gap-1">
                        <Brain className="w-3 h-3" />
                        {t("emotion.noRulesYet")}
                      </div>
                      <div className="text-gray-300 text-xs mt-1">
                        {t("emotion.rulesWillDevelop")}
                      </div>
                    </div>
                  )}

                  {/* Rule Management Actions */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-7 text-xs border-gray-500/50 text-gray-300 hover:bg-gray-500/10"
                    >
                      <RotateCcw className="w-3 h-3 mr-1" />
                      {t("emotion.resetRules")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-7 text-xs border-blue-500/50 text-blue-300 hover:bg-blue-500/10"
                    >
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {t("emotion.optimizeRules")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Not enough data message */}
              {!hasEnoughData && (
                <div className="bg-yellow-900/20 border border-yellow-500/30 rounded p-2">
                  <div className="text-yellow-400 text-xs flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {t("emotion.collectingData")}
                  </div>
                  <div className="text-gray-300 text-xs mt-1">
                    {t("emotion.moreDataNeeded")}
                  </div>
                </div>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}