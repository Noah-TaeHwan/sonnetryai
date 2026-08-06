import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, 
  Brain, 
  ChevronDown, 
  Zap, 
  Timer, 
  AlertCircle, 
  TrendingUp,
  Lightbulb,
  Activity,
  Focus,
  Smile,
  Meh,
  Frown
} from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useEmotionState } from "~/hooks/useEmotionState";
import { useEmotionInsights } from "~/hooks/useEmotionInsights";
import type { EmotionSentiment, WritingFlow, FocusState } from "~/types/emotion.types";

interface WritingEmotionCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  userId: string;
  projectId?: string;
  documentId?: string;
}

// Emotion sentiment icons mapping
const getSentimentIcon = (sentiment: EmotionSentiment) => {
  switch (sentiment) {
    case 'positive': return <Smile className="w-3 h-3 text-green-400" />;
    case 'negative': return <Frown className="w-3 h-3 text-red-400" />;
    case 'neutral': return <Meh className="w-3 h-3 text-gray-400" />;
    case 'mixed': return <Activity className="w-3 h-3 text-yellow-400" />;
    default: return <Meh className="w-3 h-3 text-gray-400" />;
  }
};

// Writing flow colors
const getFlowColor = (flow: WritingFlow) => {
  switch (flow) {
    case 'smooth': return 'text-green-400';
    case 'inspired': return 'text-purple-400';
    case 'hesitant': return 'text-yellow-400';
    case 'blocked': return 'text-red-400';
    case 'rushed': return 'text-orange-400';
    default: return 'text-gray-400';
  }
};

// Focus state icons
const getFocusIcon = (focusState: FocusState) => {
  switch (focusState) {
    case 'focused': return <Focus className="w-3 h-3 text-blue-400" />;
    case 'deep_focus': return <Brain className="w-3 h-3 text-purple-400" />;
    case 'distracted': return <AlertCircle className="w-3 h-3 text-yellow-400" />;
    case 'scattered': return <Activity className="w-3 h-3 text-red-400" />;
    default: return <Timer className="w-3 h-3 text-gray-400" />;
  }
};

export function WritingEmotionCard({ 
  isExpanded, 
  onToggle,
  userId,
  projectId,
  documentId
}: WritingEmotionCardProps) {
  const { t } = useTranslation();
  
  // Real-time emotion state
  const {
    currentEmotion,
    confidence,
    isLoading: emotionLoading,
    error: emotionError,
    isEmotionValid,
    isEmotionFresh,
    refreshEmotionState,
    isPositive,
    isFlowing,
    isFocused
  } = useEmotionState({
    updateInterval: 3000,
    enabled: true
  });

  // Emotion insights and patterns
  const {
    data: insights,
    isLoading: insightsLoading,
    error: insightsError,
    mostProductiveEmotion,
    confidenceLevel,
    hasEnoughData,
    learningProgress,
    refreshInsights
  } = useEmotionInsights({
    autoRefresh: false,
    includeRules: true
  });

  const isLoading = emotionLoading || insightsLoading;
  const hasError = emotionError || insightsError;

  // Get productivity score based on current emotion
  const getCurrentProductivityScore = () => {
    if (!currentEmotion || !insights?.emotionProductivity) return 50;
    
    const productivityData = insights.emotionProductivity.find(
      p => p.emotion === currentEmotion.sentiment
    );
    
    if (!productivityData) return 50;
    
    // Calculate score based on WPM and quality
    const wpmScore = Math.min(productivityData.averageWPM / 50 * 100, 100);
    const qualityScore = productivityData.qualityScore * 100;
    return Math.round((wpmScore + qualityScore) / 2);
  };

  const productivityScore = getCurrentProductivityScore();

  // Get personalized recommendation
  const getPersonalizedRecommendation = () => {
    if (!currentEmotion || !insights) return null;

    if (currentEmotion.writingFlow === 'blocked') {
      return {
        icon: <Lightbulb className="w-3 h-3 text-yellow-400" />,
        text: t("emotion.recommendations.unblock"),
        type: 'warning'
      };
    }

    if (currentEmotion.focusState === 'distracted') {
      return {
        icon: <Focus className="w-3 h-3 text-blue-400" />,
        text: t("emotion.recommendations.focus"),
        type: 'info'
      };
    }

    if (currentEmotion.sentiment === 'positive' && currentEmotion.writingFlow === 'smooth') {
      return {
        icon: <Zap className="w-3 h-3 text-green-400" />,
        text: t("emotion.recommendations.maintain"),
        type: 'success'
      };
    }

    return null;
  };

  const recommendation = getPersonalizedRecommendation();

  if (isLoading) {
    return (
      <Card className="border-white/10 bg-gray-900/30">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-pink-400" />
            <span className="font-medium text-sm text-white">
              {t("emotion.title")}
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
        isEmotionValid && isPositive && "ring-1 ring-green-500/30",
        hasError && "ring-1 ring-red-500/30"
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
          <Heart className={cn(
            "w-4 h-4",
            isEmotionValid && isPositive ? "text-pink-300 animate-pulse" : "text-pink-400",
            hasError && "text-red-400"
          )} />
          <span className="font-medium text-sm text-white">
            {t("emotion.title")}
          </span>
          {isEmotionValid && (
            <div className={cn(
              "w-2 h-2 rounded-full",
              isPositive ? "bg-green-400" : "bg-blue-400",
              isEmotionFresh && "animate-pulse"
            )}></div>
          )}
          {!isEmotionFresh && (
            <AlertCircle className="w-3 h-3 text-yellow-400" />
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
              {hasError && (
                <div className="bg-red-900/20 border border-red-500/30 rounded p-2">
                  <div className="text-red-400 text-xs flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {emotionError || insightsError}
                  </div>
                  <Button
                    onClick={() => {
                      refreshEmotionState();
                      refreshInsights();
                    }}
                    size="sm"
                    variant="outline"
                    className="mt-2 h-6 text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                    aria-label={t("emotion.retryAnalysis")}
                  >
                    {t("common.retry")}
                  </Button>
                </div>
              )}

              {/* Current emotion state */}
              {currentEmotion && (
                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-2">
                    <span>{t("emotion.currentState")}</span>
                    <span className="text-gray-500">
                      {t("emotion.confidence")}: {Math.round(confidence * 100)}%
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {/* Sentiment */}
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-gray-500 flex items-center gap-1">
                        {getSentimentIcon(currentEmotion.sentiment)}
                        {t("emotion.sentiment")}
                      </div>
                      <div 
                        className="text-white font-medium capitalize"
                        aria-label={`${t("emotion.sentiment")}: ${t(`emotion.sentiments.${currentEmotion.sentiment}`)}`}
                      >
                        {t(`emotion.sentiments.${currentEmotion.sentiment}`)}
                      </div>
                    </div>

                    {/* Writing Flow */}
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-gray-500 flex items-center gap-1">
                        <Activity className="w-3 h-3" />
                        {t("emotion.flow")}
                      </div>
                      <div 
                        className={cn("font-medium capitalize", getFlowColor(currentEmotion.writingFlow))}
                        aria-label={`${t("emotion.flow")}: ${t(`emotion.flows.${currentEmotion.writingFlow}`)}`}
                      >
                        {t(`emotion.flows.${currentEmotion.writingFlow}`)}
                      </div>
                    </div>

                    {/* Focus State */}
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-gray-500 flex items-center gap-1">
                        {getFocusIcon(currentEmotion.focusState)}
                        {t("emotion.focus")}
                      </div>
                      <div 
                        className="text-white font-medium capitalize"
                        aria-label={`${t("emotion.focus")}: ${t(`emotion.focusStates.${currentEmotion.focusState}`)}`}
                      >
                        {t(`emotion.focusStates.${currentEmotion.focusState}`)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Productivity Score */}
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span id="productivity-label">{t("emotion.productivity")}</span>
                  <span>{productivityScore}%</span>
                </div>
                <div className="relative">
                  <Progress
                    value={productivityScore}
                    className="h-2"
                    aria-labelledby="productivity-label"
                    aria-valuenow={productivityScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuetext={`${productivityScore}% ${t("emotion.productivity")}`}
                  />
                  <div 
                    className={cn(
                      "absolute top-0 left-0 h-2 rounded-full transition-all",
                      productivityScore >= 80 ? "bg-green-500" :
                      productivityScore >= 60 ? "bg-yellow-500" : "bg-red-500"
                    )}
                    style={{ width: `${productivityScore}%` }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Learning Progress & Insights */}
              {insights && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-800/50 rounded p-2">
                    <div className="text-gray-500 flex items-center gap-1">
                      <Brain className="w-3 h-3" />
                      {t("emotion.learning")}
                    </div>
                    <div className="text-white font-medium">
                      {learningProgress}% {t("emotion.complete")}
                    </div>
                    <div className="text-gray-400 text-xs">
                      {insights.totalEvents} {t("emotion.events")}
                    </div>
                  </div>

                  {mostProductiveEmotion && (
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-gray-500 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {t("emotion.bestMood")}
                      </div>
                      <div className="text-white font-medium capitalize flex items-center gap-1">
                        {getSentimentIcon(mostProductiveEmotion.emotion)}
                        {t(`emotion.sentiments.${mostProductiveEmotion.emotion}`)}
                      </div>
                      <div className="text-gray-400 text-xs">
                        {Math.round(mostProductiveEmotion.averageWPM)} WPM
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Personalized Recommendation */}
              {recommendation && (
                <div className={cn(
                  "rounded p-2 text-xs",
                  recommendation.type === 'success' ? "bg-green-900/20 border border-green-500/30" :
                  recommendation.type === 'warning' ? "bg-yellow-900/20 border border-yellow-500/30" :
                  "bg-blue-900/20 border border-blue-500/30"
                )}>
                  <div className={cn(
                    "flex items-center gap-1 font-medium",
                    recommendation.type === 'success' ? "text-green-400" :
                    recommendation.type === 'warning' ? "text-yellow-400" :
                    "text-blue-400"
                  )}>
                    {recommendation.icon}
                    {t("emotion.recommendation")}
                  </div>
                  <div className="text-gray-300 mt-1">
                    {recommendation.text}
                  </div>
                </div>
              )}

              {/* Not enough data message */}
              {!hasEnoughData && (
                <div className="bg-blue-900/20 border border-blue-500/30 rounded p-2">
                  <div className="text-blue-400 text-xs flex items-center gap-1">
                    <Brain className="w-3 h-3" />
                    {t("emotion.learningMore")}
                  </div>
                  <div className="text-gray-300 text-xs mt-1">
                    {t("emotion.needMoreData")}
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