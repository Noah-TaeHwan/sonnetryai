import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";

interface GhostTextProps {
  currentText: string;
  cursorPosition: number;
  isEnabled: boolean;
  onAccept: (suggestion: string) => void;
}

export function GhostText({
  currentText,
  cursorPosition,
  isEnabled,
  onAccept
}: GhostTextProps) {
  const [suggestion, setSuggestion] = useState("");
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [lastTypingTime, setLastTypingTime] = useState(Date.now());

  // Mock AI suggestions based on context
  const generateSuggestion = (text: string, position: number) => {
    // Get the last few words before cursor
    const textBeforeCursor = text.substring(0, position);
    const lastWords = textBeforeCursor.split(/\s+/).slice(-5).join(" ").toLowerCase();

    // Mock suggestions based on common patterns
    const suggestions: Record<string, string> = {
      "그는": " 천천히 걸어가며 생각에 잠겼다.",
      "그녀는": " 창밖을 바라보며 한숨을 쉬었다.",
      "the": " quick brown fox jumps over the lazy dog",
      "she": " walked slowly towards the door",
      "he": " couldn't believe what he was seeing",
      "하지만": " 그것은 쉬운 일이 아니었다.",
      "suddenly": ", everything changed in an instant",
      "어둠": "이 내려앉은 거리는 고요했다.",
      "the door": " creaked open slowly",
      "i": " couldn't help but wonder"
    };

    // Find matching pattern
    for (const [pattern, completion] of Object.entries(suggestions)) {
      if (lastWords.includes(pattern)) {
        return completion;
      }
    }

    // Default suggestions based on punctuation
    const lastChar = textBeforeCursor.trim().slice(-1);
    if (lastChar === ".") {
      return " 새로운 생각이 떠올랐다.";
    } else if (lastChar === "?") {
      return " 그 답은 아무도 모른다.";
    } else if (lastChar === "!") {
      return " 놀라운 일이었다.";
    }

    return "";
  };

  // Generate suggestion when text changes
  useEffect(() => {
    if (!isEnabled) {
      setShowSuggestion(false);
      return;
    }

    const timeSinceLastTyping = Date.now() - lastTypingTime;
    
    // Only show suggestion after 300ms of no typing
    const timeout = setTimeout(() => {
      const newSuggestion = generateSuggestion(currentText, cursorPosition);
      if (newSuggestion) {
        setSuggestion(newSuggestion);
        setShowSuggestion(true);
      } else {
        setShowSuggestion(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [currentText, cursorPosition, isEnabled, lastTypingTime]);

  // Update last typing time when text changes
  useEffect(() => {
    setLastTypingTime(Date.now());
    setShowSuggestion(false);
  }, [currentText]);

  // Handle keyboard events
  useEffect(() => {
    if (!showSuggestion || !isEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && showSuggestion) {
        e.preventDefault();
        onAccept(suggestion);
        setShowSuggestion(false);
      } else if (e.key === "Escape") {
        setShowSuggestion(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSuggestion, suggestion, onAccept, isEnabled]);

  if (!isEnabled || !showSuggestion) return null;

  return (
    <AnimatePresence mode="wait">
      {showSuggestion && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          exit={{ opacity: 0 }}
          transition={{ 
            duration: 0.15, 
            ease: "easeOut",
            // Prevent layout shifts during animation
            layout: false
          }}
          className={cn(
            "text-gray-500 select-none pointer-events-none",
            "absolute ghost-text-suggestion"
          )}
          style={{
            fontFamily: "inherit",
            fontSize: "inherit",
            lineHeight: "inherit",
            // Performance optimization
            willChange: "opacity",
            contain: "layout"
          }}
        >
          {suggestion}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

// Ghost Text Indicator Component
export function GhostTextIndicator({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation();
  
  return (
    <div className="flex items-center gap-2 text-xs">
      <div
        className={cn(
          "w-2 h-2 rounded-full transition-colors",
          enabled ? "bg-purple-400" : "bg-gray-600"
        )}
      />
      <span className="text-gray-400">
        {enabled ? t('editor.ghostText.on') : t('editor.ghostText.off')}
      </span>
      {enabled && (
        <span className="text-gray-500">
          ({t('editor.ghostText.tabToAccept')})
        </span>
      )}
    </div>
  );
}