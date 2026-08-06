import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, PenTool, Sparkles, Zap, Activity } from "lucide-react";
import { WritingCard } from "../cards/WritingCard";
import { WritingEmotionCard } from "../cards/WritingEmotionCard";
import { StoryCard } from "../cards/StoryCard";
import { AIQuickCard } from "../cards/AIQuickCard";
import { PatternInsightsCard } from "../cards/PatternInsightsCard";
import { EmotionInsightsCard } from "../cards/EmotionInsightsCard";
import { EmotionFeedbackWidget } from "../cards/EmotionFeedbackWidget";
import { ProjectExplorer } from "../ProjectExplorer";
import { useContextAwareness } from "~/hooks/useContextAwareness";
import { cn } from "~/lib/utils";

interface LeftPanelProps {
  project: any;
  document: any;
  chapters: any[];
  wordCount: number;
  userId: string;
  onNavigate?: (documentId: string) => void;
  onCharacterEdit?: (character: any) => void;
  onLocationEdit?: (location: any) => void;
  onAddCharacter?: () => void;
  onAddLocation?: () => void;
  onStartWritingSession?: () => void;
  onEndWritingSession?: () => void;
  onTextChange?: (text: string, cursorPosition: number) => void;
  enableContextAwareness?: boolean;
  selectedText?: string;
  currentText?: string;
  cursorPosition?: number;
  onTextInsert?: (text: string, position?: 'cursor' | 'replace' | 'append') => void;
  onOpenAIChat?: () => void;
}

export function LeftPanel({ 
  project,
  document,
  chapters,
  wordCount,
  userId,
  onNavigate,
  onCharacterEdit,
  onLocationEdit,
  onAddCharacter,
  onAddLocation,
  onStartWritingSession,
  onEndWritingSession,
  onTextChange,
  enableContextAwareness = true,
  selectedText,
  currentText,
  cursorPosition,
  onTextInsert,
  onOpenAIChat
}: LeftPanelProps) {
  const { t } = useTranslation();
  const [manualExpandedCards, setManualExpandedCards] = useState<Set<string>>(
    new Set(["writing", "emotion", "story"])
  );

  // Context awareness integration
  const contextAwareness = useContextAwareness({
    projectId: project?.id || '',
    documentId: document?.id || '',
    enabled: enableContextAwareness && !!project?.id && !!document?.id
  });

  // Expose keystroke handler to parent
  useEffect(() => {
    if (onTextChange && enableContextAwareness) {
      // This would be called by the parent editor component
      // when text changes occur
    }
  }, [onTextChange, enableContextAwareness]);

  const toggleCard = (cardId: string) => {
    if (enableContextAwareness && project?.id && document?.id) {
      // Use context awareness system
      const currentState = contextAwareness.getCardState(cardId);
      const newState = currentState?.currentState === 'expanded' ? 'collapsed' : 'expanded';
      contextAwareness.setCardState(cardId, newState, true); // User override
    } else {
      // Fallback to manual state management
      setManualExpandedCards((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(cardId)) {
          newSet.delete(cardId);
        } else {
          newSet.add(cardId);
        }
        return newSet;
      });
    }
  };

  // Determine if card is expanded
  const isCardExpanded = (cardId: string): boolean => {
    if (enableContextAwareness && project?.id && document?.id) {
      return contextAwareness.isCardExpanded(cardId);
    }
    return manualExpandedCards.has(cardId);
  };

  // Determine if card is minimized (for context awareness)
  const isCardMinimized = (cardId: string): boolean => {
    if (enableContextAwareness && project?.id && document?.id) {
      return contextAwareness.isCardMinimized(cardId);
    }
    return false;
  };

  // Handle text changes from editor
  const handleTextChange = (text: string, cursorPosition: number) => {
    if (enableContextAwareness) {
      contextAwareness.onKeystroke(text, cursorPosition);
    }
    onTextChange?.(text, cursorPosition);
  };

  // Expose text change handler to parent
  useEffect(() => {
    if (onTextChange) {
      // Store the handler so parent can call it
      (window as any).__leftPanelTextChangeHandler = handleTextChange;
    }
    
    return () => {
      delete (window as any).__leftPanelTextChangeHandler;
    };
  }, [handleTextChange, onTextChange]);

  return (
    <div className="h-full flex flex-col">
      {/* Project Explorer */}
      <div className="flex-shrink-0 max-h-[40%] min-h-[200px] border-b border-white/[0.08]">
        <ProjectExplorer
          projectId={project.id}
          projectTitle={project.title}
          currentDocumentId={document?.id}
          onNavigate={onNavigate || ((documentId) => console.log("Navigate to:", documentId))}
        />
      </div>

      {/* Context Awareness Status */}
      {enableContextAwareness && project?.id && document?.id && (
        <div className="flex-shrink-0 px-4 py-2 border-b border-white/[0.05]">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Activity className={cn(
              "w-3 h-3",
              contextAwareness.typingMetrics.isTyping ? "text-green-400 animate-pulse" : "text-gray-500"
            )} />
            <span>
              {contextAwareness.typingMetrics.wpm > 0 && (
                <>{contextAwareness.typingMetrics.wpm} WPM</>
              )}
              {contextAwareness.typingMetrics.wpm > 40 && (
                <span className="ml-2 text-blue-400">
                  <Zap className="w-3 h-3 inline mr-1" />
                  Fast typing
                </span>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Scrollable Cards Container */}
      <div className={cn(
        "flex-1 scrollbar-invisible p-4 space-y-4",
        // Apply minimized styling when fast typing
        enableContextAwareness && contextAwareness.typingMetrics.wpm > 40 && "space-y-2"
      )}>
        {/* Writing Stats Card */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("writing") && "scale-95 opacity-75"
        )}>
          <WritingCard
            isExpanded={isCardExpanded("writing")}
            onToggle={() => toggleCard("writing")}
            userId={userId}
            projectId={project?.id}
            documentId={document?.id}
            currentWordCount={wordCount}
            onStartSession={onStartWritingSession}
            onEndSession={onEndWritingSession}
          />
        </div>

        {/* Writing Emotion Card */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("emotion") && "scale-95 opacity-75",
          // Highlight when emotion is positive and flowing
          enableContextAwareness && "ring-1 ring-pink-400/20 shadow-sm shadow-pink-400/5"
        )}>
          <WritingEmotionCard
            isExpanded={isCardExpanded("emotion")}
            onToggle={() => toggleCard("emotion")}
            userId={userId}
            projectId={project?.id}
            documentId={document?.id}
          />
        </div>

        {/* Story Context Card */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("story") && "scale-95 opacity-75",
          // Highlight when character mentioned
          enableContextAwareness && contextAwareness.getCardState("story")?.currentState === 'expanded' && 
          contextAwareness.getRecentEvents && contextAwareness.getRecentEvents(1)[0]?.type === 'character_mention' &&
          "ring-2 ring-blue-400/50 shadow-lg shadow-blue-400/20"
        )}>
          <StoryCard
            isExpanded={isCardExpanded("story")}
            onToggle={() => toggleCard("story")}
            projectId={project?.id}
            currentDocumentId={document?.id}
            onCharacterEdit={onCharacterEdit}
            onLocationEdit={onLocationEdit}
            onAddCharacter={onAddCharacter}
            onAddLocation={onAddLocation}
          />
        </div>

        {/* AI Quick Actions Card */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("ai") && "scale-95 opacity-75",
          // Subtle glow when in peek mode after pause
          enableContextAwareness && contextAwareness.getCardState("ai")?.currentState === 'peek' &&
          "ring-1 ring-purple-400/30 shadow-md shadow-purple-400/10"
        )}>
          <AIQuickCard
            isExpanded={isCardExpanded("ai")}
            onToggle={() => toggleCard("ai")}
            projectId={project?.id}
            documentId={document?.id}
            userId={userId}
            selectedText={selectedText}
            currentText={currentText}
            cursorPosition={cursorPosition}
            onTextInsert={onTextInsert}
            onOpenChat={onOpenAIChat}
          />
        </div>

        {/* Pattern Insights Card */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("insights") && "scale-95 opacity-75",
          // Highlight when learning confidence is high
          enableContextAwareness && contextAwareness.typingMetrics.averageWPM > 0 &&
          "ring-1 ring-blue-400/20 shadow-sm shadow-blue-400/5"
        )}>
          <PatternInsightsCard
            isExpanded={isCardExpanded("insights")}
            onToggle={() => toggleCard("insights")}
            enabled={enableContextAwareness && !!project?.id && !!document?.id}
          />
        </div>

        {/* Emotion Insights Card */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("emotion-insights") && "scale-95 opacity-75",
          // Subtle highlight when data is sufficient
          enableContextAwareness && "ring-1 ring-blue-400/15 shadow-sm shadow-blue-400/3"
        )}>
          <EmotionInsightsCard
            isExpanded={isCardExpanded("emotion-insights")}
            onToggle={() => toggleCard("emotion-insights")}
            userId={userId}
          />
        </div>

        {/* Emotion Feedback Widget */}
        <div className={cn(
          "transition-all duration-300",
          isCardMinimized("emotion-feedback") && "scale-95 opacity-75",
          // Gentle orange glow for feedback opportunities
          enableContextAwareness && "ring-1 ring-orange-400/15 shadow-sm shadow-orange-400/3"
        )}>
          <EmotionFeedbackWidget
            isExpanded={isCardExpanded("emotion-feedback")}
            onToggle={() => toggleCard("emotion-feedback")}
            userId={userId}
          />
        </div>
      </div>
    </div>
  );
}