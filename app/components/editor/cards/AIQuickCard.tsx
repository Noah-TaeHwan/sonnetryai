import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronDown, Wand2, Lightbulb, MessageSquare, Loader2 } from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useState } from "react";
import { GhostTextEngine } from "~/lib/ghost-text-engine";
import { AIChatService } from "~/lib/ai-chat-service";

interface AIQuickCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  projectId?: string;
  documentId?: string;
  userId?: string;
  selectedText?: string;
  currentText?: string;
  cursorPosition?: number;
  onTextInsert?: (text: string, position?: 'cursor' | 'replace' | 'append') => void;
  onOpenChat?: () => void;
}

export function AIQuickCard({ 
  isExpanded, 
  onToggle,
  projectId,
  documentId,
  userId,
  selectedText,
  currentText = '',
  cursorPosition = 0,
  onTextInsert,
  onOpenChat
}: AIQuickCardProps) {
  const { t } = useTranslation();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const handleContinueWriting = async () => {
    if (!projectId || !documentId || !userId) {
      console.warn('Missing required props for AI continue writing');
      return;
    }

    try {
      setLoadingAction('continue');
      
      // Use ghost text engine to generate continuation
      const ghostEngine = new GhostTextEngine(userId);
      const suggestion = await ghostEngine.generateSuggestion({
        previousText: currentText.slice(Math.max(0, cursorPosition - 500), cursorPosition),
        currentParagraph: getCurrentParagraph(currentText, cursorPosition),
        activeCharacters: [],
        sceneType: 'description' as const,
        sessionContext: {
          recentAcceptedSuggestions: [],
          rejectedPatterns: [],
          typingSpeed: 0,
          currentMood: 'focused' as const
        }
      });

      if (suggestion && suggestion.text) {
        onTextInsert?.(suggestion.text, 'cursor');
      }
    } catch (error) {
      console.error('Error generating continuation:', error);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleImproveSelection = async () => {
    if (!selectedText || !projectId || !userId) {
      console.warn('No text selected or missing required props');
      return;
    }

    try {
      setLoadingAction('improve');
      
      // Create a chat session and generate response for text improvement
      const chatContext = {
        projectId,
        selectedText,
        activeCharacters: [],
        sceneType: 'description' as const
      };
      
      const responseGenerator = await AIChatService.generateResponse(
        `Please improve this text while maintaining the same style and tone: "${selectedText}"`,
        chatContext,
        'temp-session', // We'll need to create a proper session
        'writing_help'
      );
      
      // Get the final response
      let response = { content: '' };
      for await (const chunk of responseGenerator) {
        if (chunk.isComplete) {
          response = chunk;
          break;
        }
      }

      if (response.content) {
        onTextInsert?.(response.content, 'replace');
      }
    } catch (error) {
      console.error('Error improving text:', error);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleBrainstormIdeas = async () => {
    if (!projectId || !userId) {
      console.warn('Missing required props for brainstorming');
      return;
    }

    try {
      setLoadingAction('brainstorm');
      
      // Generate brainstorming ideas based on current context
      const contextText = currentText.slice(Math.max(0, cursorPosition - 200), cursorPosition + 200);
      
      // Create a chat context for brainstorming
      const chatContext = {
        projectId,
        previousText: contextText,
        activeCharacters: [],
        sceneType: 'description' as const
      };
      
      const responseGenerator = await AIChatService.generateResponse(
        `Based on this context, suggest 3 creative ideas for what could happen next: "${contextText}"`,
        chatContext,
        'temp-session', // We'll need to create a proper session
        'brainstorming'
      );
      
      // Get the final response
      let response = { content: '' };
      for await (const chunk of responseGenerator) {
        if (chunk.isComplete) {
          response = chunk;
          break;
        }
      }

      if (response.content) {
        // For brainstorming, we might want to show results in a different way
        // For now, we'll insert as a comment or note
        const brainstormNote = `\n\n<!-- AI Brainstorming Ideas:\n${response.content}\n-->\n\n`;
        onTextInsert?.(brainstormNote, 'cursor');
      }
    } catch (error) {
      console.error('Error generating ideas:', error);
    } finally {
      setLoadingAction(null);
    }
  };

  const getCurrentParagraph = (text: string, position: number): string => {
    const beforeCursor = text.slice(0, position);
    const afterCursor = text.slice(position);
    
    const paragraphStart = beforeCursor.lastIndexOf('\n\n') + 2;
    const paragraphEnd = afterCursor.indexOf('\n\n');
    
    const start = paragraphStart > 0 ? paragraphStart : 0;
    const end = paragraphEnd > -1 ? position + paragraphEnd : text.length;
    
    return text.slice(start, end);
  };

  const isActionDisabled = (action: string): boolean => {
    if (loadingAction) return true;
    
    switch (action) {
      case 'continue':
        return !projectId || !documentId || !userId;
      case 'improve':
        return !selectedText || !projectId || !userId;
      case 'brainstorm':
        return !projectId || !userId;
      default:
        return false;
    }
  };

  const getActionIcon = (action: string) => {
    if (loadingAction === action) {
      return <Loader2 className="w-3 h-3 mr-2 animate-spin" />;
    }
    
    switch (action) {
      case 'continue':
        return <Wand2 className="w-3 h-3 mr-2 text-purple-400" />;
      case 'improve':
        return <Lightbulb className="w-3 h-3 mr-2 text-purple-400" />;
      case 'brainstorm':
        return <MessageSquare className="w-3 h-3 mr-2 text-purple-400" />;
      default:
        return null;
    }
  };

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="font-medium text-sm text-white">
            {t("editor.aiAssistant")}
          </span>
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
            <CardContent className="p-3 pt-0 space-y-2">
              {/* Continue Writing */}
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "w-full justify-start text-xs h-8 bg-gray-800/30 hover:bg-gray-800/50",
                  isActionDisabled('continue') && "opacity-50 cursor-not-allowed"
                )}
                onClick={handleContinueWriting}
                disabled={isActionDisabled('continue')}
              >
                {getActionIcon('continue')}
                {t("editor.quickActions.continue")}
              </Button>
              
              {/* Improve Selection */}
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "w-full justify-start text-xs h-8 bg-gray-800/30 hover:bg-gray-800/50",
                  isActionDisabled('improve') && "opacity-50 cursor-not-allowed",
                  selectedText && "ring-1 ring-blue-400/30 bg-blue-500/10"
                )}
                onClick={handleImproveSelection}
                disabled={isActionDisabled('improve')}
                title={selectedText ? `Improve: "${selectedText.slice(0, 30)}..."` : t("editor.selectTextToImprove")}
              >
                {getActionIcon('improve')}
                {selectedText ? t("editor.quickActions.improveSelected") : t("editor.quickActions.improve")}
              </Button>
              
              {/* Brainstorm Ideas */}
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "w-full justify-start text-xs h-8 bg-gray-800/30 hover:bg-gray-800/50",
                  isActionDisabled('brainstorm') && "opacity-50 cursor-not-allowed"
                )}
                onClick={handleBrainstormIdeas}
                disabled={isActionDisabled('brainstorm')}
              >
                {getActionIcon('brainstorm')}
                {t("editor.quickActions.brainstorm")}
              </Button>
              
              {/* Status indicator */}
              {loadingAction && (
                <div className="text-xs text-gray-400 text-center py-1">
                  {loadingAction === 'continue' && t("editor.generatingContinuation")}
                  {loadingAction === 'improve' && t("editor.improvingText")}
                  {loadingAction === 'brainstorm' && t("editor.generatingIdeas")}
                </div>
              )}
              
              <div className="pt-2 border-t border-white/[0.08]">
                <Button
                  variant="link"
                  size="sm"
                  className="w-full text-xs h-6 text-purple-400 hover:text-purple-300"
                  onClick={onOpenChat}
                >
                  {t("editor.openFullChat")} →
                </Button>
              </div>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}