import React, { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageSquare, 
  ChevronDown, 
  ThumbsUp, 
  ThumbsDown,
  Star,
  Send,
  CheckCircle,
  AlertCircle,
  Lightbulb,
  TrendingUp,
  Target,
  X,
  RefreshCw
} from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";
import { useEmotionState } from "~/hooks/useEmotionState";
import { useEmotionInsights } from "~/hooks/useEmotionInsights";
import type { EmotionSentiment } from "~/types/emotion.types";

interface EmotionFeedbackWidgetProps {
  isExpanded: boolean;
  onToggle: () => void;
  userId: string;
}

interface FeedbackData {
  type: 'emotion_accuracy' | 'recommendation_usefulness' | 'rule_effectiveness';
  rating: number;
  comment?: string;
  context?: {
    emotionDetected?: EmotionSentiment;
    recommendationUsed?: boolean;
    ruleTriggered?: string;
  };
}

export function EmotionFeedbackWidget({ 
  isExpanded, 
  onToggle,
  userId
}: EmotionFeedbackWidgetProps) {
  const { t } = useTranslation();
  const [activeMode, setActiveMode] = useState<'quick' | 'detailed'>('quick');
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<Date | null>(null);
  
  // Real-time emotion state for feedback context
  const {
    currentEmotion,
    isEmotionValid
  } = useEmotionState({
    updateInterval: 5000,
    enabled: true
  });

  // Get feedback opportunities
  const {
    data: insights,
    getTopRules
  } = useEmotionInsights({
    autoRefresh: false,
    includeRules: true
  });

  const topRules = getTopRules(3);

  // Submit feedback
  const submitFeedback = useCallback(async (feedbackData: FeedbackData) => {
    setIsSubmitting(true);
    try {
      // In a real implementation, this would send feedback to the backend
      console.log('Submitting feedback:', feedbackData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setLastSubmitted(new Date());
      setFeedback(null);
      setFeedbackComment('');
      setActiveMode('quick');
      
    } catch (error) {
      console.error('Error submitting feedback:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  // Quick rating feedback
  const handleQuickRating = useCallback((type: FeedbackData['type'], rating: number) => {
    const feedbackData: FeedbackData = {
      type,
      rating,
      context: {
        emotionDetected: currentEmotion?.sentiment,
        recommendationUsed: type === 'recommendation_usefulness',
        ruleTriggered: type === 'rule_effectiveness' ? topRules[0]?.id : undefined
      }
    };

    submitFeedback(feedbackData);
  }, [currentEmotion, topRules, submitFeedback]);

  // Detailed feedback submission
  const handleDetailedFeedback = useCallback(() => {
    if (!feedback) return;

    const feedbackData: FeedbackData = {
      ...feedback,
      comment: feedbackComment.trim() || undefined
    };

    submitFeedback(feedbackData);
  }, [feedback, feedbackComment, submitFeedback]);

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30",
        lastSubmitted && "ring-1 ring-green-500/30"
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
          <MessageSquare className={cn(
            "w-4 h-4",
            lastSubmitted ? "text-green-300" : "text-orange-400"
          )} />
          <span className="font-medium text-sm text-white">
            {t("emotion.feedback")}
          </span>
          {lastSubmitted && (
            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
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
              {/* Recent feedback confirmation */}
              {lastSubmitted && (
                <div className="bg-green-900/20 border border-green-500/30 rounded p-2">
                  <div className="text-green-400 text-xs flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    {t("emotion.feedbackSubmitted")}
                  </div>
                  <div className="text-gray-300 text-xs mt-1">
                    {t("emotion.feedbackThanks")}
                  </div>
                </div>
              )}

              {/* Mode Toggle */}
              <div className="flex bg-gray-800/50 rounded p-1">
                <button
                  onClick={() => setActiveMode('quick')}
                  className={cn(
                    "flex-1 px-2 py-1 text-xs rounded transition-colors",
                    activeMode === 'quick' 
                      ? "bg-orange-600 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <Star className="w-3 h-3 inline mr-1" />
                  {t("emotion.quickFeedback")}
                </button>
                <button
                  onClick={() => setActiveMode('detailed')}
                  className={cn(
                    "flex-1 px-2 py-1 text-xs rounded transition-colors",
                    activeMode === 'detailed' 
                      ? "bg-purple-600 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <MessageSquare className="w-3 h-3 inline mr-1" />
                  {t("emotion.detailedFeedback")}
                </button>
              </div>

              {/* Quick Feedback Mode */}
              {activeMode === 'quick' && (
                <div className="space-y-3">
                  {/* Emotion Accuracy Feedback */}
                  {isEmotionValid && currentEmotion && (
                    <div>
                      <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        {t("emotion.emotionAccuracy")}
                      </div>
                      <div className="bg-gray-800/50 rounded p-2">
                        <div className="text-white text-xs mb-2">
                          {t("emotion.currentlyDetected")}: 
                          <span className="ml-1 capitalize text-blue-400">
                            {t(`emotion.sentiments.${currentEmotion.sentiment}`)}
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            onClick={() => handleQuickRating('emotion_accuracy', 5)}
                            size="sm"
                            variant="outline"
                            className="flex-1 h-7 text-xs border-green-500/50 text-green-300 hover:bg-green-500/10"
                            disabled={isSubmitting}
                          >
                            <ThumbsUp className="w-3 h-3 mr-1" />
                            {t("emotion.accurate")}
                          </Button>
                          <Button
                            onClick={() => handleQuickRating('emotion_accuracy', 1)}
                            size="sm"
                            variant="outline"
                            className="flex-1 h-7 text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                            disabled={isSubmitting}
                          >
                            <ThumbsDown className="w-3 h-3 mr-1" />
                            {t("emotion.inaccurate")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recommendation Usefulness */}
                  <div>
                    <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                      <Lightbulb className="w-3 h-3" />
                      {t("emotion.recommendationFeedback")}
                    </div>
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-white text-xs mb-2">
                        {t("emotion.recommendationHelpful")}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          onClick={() => handleQuickRating('recommendation_usefulness', 5)}
                          size="sm"
                          variant="outline"
                          className="flex-1 h-7 text-xs border-green-500/50 text-green-300 hover:bg-green-500/10"
                          disabled={isSubmitting}
                        >
                          <ThumbsUp className="w-3 h-3 mr-1" />
                          {t("emotion.helpful")}
                        </Button>
                        <Button
                          onClick={() => handleQuickRating('recommendation_usefulness', 1)}
                          size="sm"
                          variant="outline"
                          className="flex-1 h-7 text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                          disabled={isSubmitting}
                        >
                          <ThumbsDown className="w-3 h-3 mr-1" />
                          {t("emotion.notHelpful")}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Rule Effectiveness */}
                  {topRules.length > 0 && (
                    <div>
                      <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {t("emotion.ruleEffectiveness")}
                      </div>
                      <div className="bg-gray-800/50 rounded p-2">
                        <div className="text-white text-xs mb-2">
                          {t("emotion.ruleWorking")}: {topRules[0]?.name}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            onClick={() => handleQuickRating('rule_effectiveness', 5)}
                            size="sm"
                            variant="outline"
                            className="flex-1 h-7 text-xs border-green-500/50 text-green-300 hover:bg-green-500/10"
                            disabled={isSubmitting}
                          >
                            <ThumbsUp className="w-3 h-3 mr-1" />
                            {t("emotion.working")}
                          </Button>
                          <Button
                            onClick={() => handleQuickRating('rule_effectiveness', 1)}
                            size="sm"
                            variant="outline"
                            className="flex-1 h-7 text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                            disabled={isSubmitting}
                          >
                            <ThumbsDown className="w-3 h-3 mr-1" />
                            {t("emotion.notWorking")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Detailed Feedback Mode */}
              {activeMode === 'detailed' && (
                <div className="space-y-3">
                  {/* Feedback Type Selection */}
                  {!feedback && (
                    <div>
                      <div className="text-xs text-gray-400 mb-2">
                        {t("emotion.selectFeedbackType")}
                      </div>
                      <div className="grid gap-2">
                        <Button
                          onClick={() => setFeedback({ type: 'emotion_accuracy', rating: 3 })}
                          size="sm"
                          variant="outline"
                          className="justify-start h-8 text-xs border-gray-500/50 text-gray-300 hover:bg-gray-500/10"
                        >
                          <Target className="w-3 h-3 mr-2" />
                          {t("emotion.emotionAccuracy")}
                        </Button>
                        <Button
                          onClick={() => setFeedback({ type: 'recommendation_usefulness', rating: 3 })}
                          size="sm"
                          variant="outline"
                          className="justify-start h-8 text-xs border-gray-500/50 text-gray-300 hover:bg-gray-500/10"
                        >
                          <Lightbulb className="w-3 h-3 mr-2" />
                          {t("emotion.recommendationFeedback")}
                        </Button>
                        <Button
                          onClick={() => setFeedback({ type: 'rule_effectiveness', rating: 3 })}
                          size="sm"
                          variant="outline"
                          className="justify-start h-8 text-xs border-gray-500/50 text-gray-300 hover:bg-gray-500/10"
                          disabled={topRules.length === 0}
                        >
                          <TrendingUp className="w-3 h-3 mr-2" />
                          {t("emotion.ruleEffectiveness")}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Detailed Feedback Form */}
                  {feedback && (
                    <div className="space-y-3">
                      {/* Rating */}
                      <div>
                        <div className="text-xs text-gray-400 mb-2">
                          {t("emotion.rating")}
                        </div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <button
                              key={rating}
                              onClick={() => setFeedback(prev => prev ? { ...prev, rating } : null)}
                              className={cn(
                                "w-6 h-6 rounded transition-colors",
                                feedback.rating >= rating 
                                  ? "bg-yellow-500 text-black" 
                                  : "bg-gray-700 text-gray-400 hover:bg-gray-600"
                              )}
                            >
                              <Star className="w-3 h-3 mx-auto" />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Comment */}
                      <div>
                        <div className="text-xs text-gray-400 mb-2">
                          {t("emotion.additionalComments")} ({t("common.optional")})
                        </div>
                        <Textarea
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder={t("emotion.commentPlaceholder")}
                          className="h-16 text-xs resize-none"
                        />
                      </div>

                      {/* Submit Actions */}
                      <div className="flex gap-2">
                        <Button
                          onClick={handleDetailedFeedback}
                          size="sm"
                          className="flex-1 h-7 text-xs bg-orange-600 hover:bg-orange-700"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3 mr-1" />
                          )}
                          {t("emotion.submitFeedback")}
                        </Button>
                        <Button
                          onClick={() => {
                            setFeedback(null);
                            setFeedbackComment('');
                          }}
                          size="sm"
                          variant="outline"
                          className="h-7 w-7 p-0 border-gray-500/50 text-gray-400 hover:bg-gray-500/10"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* No data message */}
              {!isEmotionValid && topRules.length === 0 && (
                <div className="bg-blue-900/20 border border-blue-500/30 rounded p-2">
                  <div className="text-blue-400 text-xs flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {t("emotion.noFeedbackData")}
                  </div>
                  <div className="text-gray-300 text-xs mt-1">
                    {t("emotion.feedbackAvailableSoon")}
                  </div>
                </div>
              )}

              {/* Loading state during submission */}
              {isSubmitting && (
                <div className="bg-orange-900/20 border border-orange-500/30 rounded p-2">
                  <div className="text-orange-400 text-xs flex items-center gap-1">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    {t("emotion.submittingFeedback")}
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