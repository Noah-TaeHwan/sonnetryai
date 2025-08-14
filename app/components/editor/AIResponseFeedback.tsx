import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThumbsUp, ThumbsDown, MessageCircle, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "~/components/ui/popover";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";
import { AIChatService } from "~/lib/ai-chat-service";

interface AIResponseFeedbackProps {
  messageId: string;
  sessionId: string;
  onFeedbackSubmitted?: (rating: 'positive' | 'negative', feedback?: string) => void;
  className?: string;
}

export function AIResponseFeedback({ 
  messageId, 
  sessionId, 
  onFeedbackSubmitted,
  className 
}: AIResponseFeedbackProps) {
  const { t } = useTranslation();
  const [rating, setRating] = useState<'positive' | 'negative' | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);

  const handleRatingClick = async (newRating: 'positive' | 'negative') => {
    if (isSubmitted) return;

    setRating(newRating);
    
    // For positive feedback, submit immediately
    if (newRating === 'positive') {
      await submitFeedback(newRating);
    } else {
      // For negative feedback, show form for additional details
      setShowFeedbackForm(true);
    }
  };

  const submitFeedback = async (finalRating: 'positive' | 'negative', additionalFeedback?: string) => {
    setIsSubmitting(true);
    
    try {
      await AIChatService.saveFeedback(
        messageId,
        sessionId,
        finalRating,
        additionalFeedback || feedback,
        {
          timestamp: new Date().toISOString(),
          hasAdditionalFeedback: Boolean(additionalFeedback || feedback)
        }
      );
      
      setIsSubmitted(true);
      setShowFeedbackForm(false);
      onFeedbackSubmitted?.(finalRating, additionalFeedback || feedback);
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitWithFeedback = () => {
    if (rating) {
      submitFeedback(rating, feedback);
    }
  };

  if (isSubmitted) {
    return (
      <div className={cn("flex items-center gap-1 text-xs text-gray-500", className)}>
        <span>{t('ai.feedback.thankYou', '피드백 감사합니다!')}</span>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {/* Positive Feedback Button */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "h-6 w-6 p-0 hover:bg-green-100 dark:hover:bg-green-900/20",
          rating === 'positive' && "bg-green-100 dark:bg-green-900/20 text-green-600"
        )}
        onClick={() => handleRatingClick('positive')}
        disabled={isSubmitting}
        title={t('ai.feedback.helpful', '도움이 되었습니다')}
      >
        <ThumbsUp className="h-3 w-3" />
      </Button>

      {/* Negative Feedback Button with Popover */}
      <Popover open={showFeedbackForm} onOpenChange={setShowFeedbackForm}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-6 w-6 p-0 hover:bg-red-100 dark:hover:bg-red-900/20",
              rating === 'negative' && "bg-red-100 dark:bg-red-900/20 text-red-600"
            )}
            onClick={() => handleRatingClick('negative')}
            disabled={isSubmitting}
            title={t('ai.feedback.notHelpful', '도움이 되지 않았습니다')}
          >
            <ThumbsDown className="h-3 w-3" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">
                {t('ai.feedback.improvementSuggestion', '개선 제안')}
              </Label>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => setShowFeedbackForm(false)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
            
            <Textarea
              placeholder={t('ai.feedback.placeholder', '어떤 부분이 개선되면 좋을까요? (선택사항)')}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="min-h-[80px] text-sm"
              maxLength={500}
            />
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {feedback.length}/500
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => submitFeedback('negative')}
                  disabled={isSubmitting}
                >
                  {t('ai.feedback.skipFeedback', '건너뛰기')}
                </Button>
                <Button
                  size="sm"
                  onClick={handleSubmitWithFeedback}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1" />
                      {t('common.submitting', '제출 중...')}
                    </>
                  ) : (
                    t('common.submit', '제출')
                  )}
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Loading indicator */}
      {isSubmitting && !showFeedbackForm && (
        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-400" />
      )}
    </div>
  );
}

interface FeedbackSummaryProps {
  sessionId: string;
  className?: string;
}

export function FeedbackSummary({ sessionId, className }: FeedbackSummaryProps) {
  const { t } = useTranslation();
  const [trends, setTrends] = useState<{
    positiveRate: number;
    commonIssues: string[];
    recommendations: string[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadTrends = async () => {
    setIsLoading(true);
    try {
      const feedbackTrends = await AIChatService.analyzeFeedbackTrends(sessionId);
      setTrends(feedbackTrends);
    } catch (error) {
      console.error('Failed to load feedback trends:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!trends && !isLoading) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={loadTrends}
        className={cn("text-xs text-gray-500 hover:text-gray-700", className)}
      >
        <MessageCircle className="h-3 w-3 mr-1" />
        {t('ai.feedback.viewSummary', '피드백 요약 보기')}
      </Button>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("flex items-center gap-1 text-xs text-gray-500", className)}>
        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-400" />
        {t('common.loading', '로딩 중...')}
      </div>
    );
  }

  if (!trends) return null;

  const positivePercentage = Math.round(trends.positiveRate * 100);

  return (
    <div className={cn("space-y-2 text-xs", className)}>
      <div className="flex items-center gap-2">
        <span className="text-gray-600 dark:text-gray-400">
          {t('ai.feedback.satisfaction', '만족도:')}
        </span>
        <span className={cn(
          "font-medium",
          positivePercentage >= 70 ? "text-green-600" : 
          positivePercentage >= 50 ? "text-yellow-600" : "text-red-600"
        )}>
          {positivePercentage}%
        </span>
      </div>
      
      {trends.recommendations.length > 0 && (
        <div className="space-y-1">
          <span className="text-gray-600 dark:text-gray-400">
            {t('ai.feedback.recommendations', '개선 제안:')}
          </span>
          <ul className="list-disc list-inside space-y-1 text-gray-700 dark:text-gray-300">
            {trends.recommendations.slice(0, 2).map((rec, index) => (
              <li key={index} className="text-xs">{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}