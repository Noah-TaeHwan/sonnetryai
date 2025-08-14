import { useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "~/lib/utils";
import "~/styles/ghost-text.css";

interface SimpleGhostTextProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ghostTextEnabled?: boolean;
}

// Mock AI suggestions
const getSuggestion = (text: string): string => {
  const lastWords = text.trim().split(/\s+/).slice(-3).join(" ").toLowerCase();
  
  const suggestions: Record<string, string> = {
    "once upon a": " time, in a land far away",
    "그는": " 천천히 걸어가며 생각에 잠겼다",
    "그녀는": " 창밖을 바라보며 한숨을 쉬었다", 
    "the sun": " was setting over the horizon",
    "it was": " a dark and stormy night",
    "she walked": " slowly through the empty streets",
    "하지만": " 그것은 쉬운 일이 아니었다",
    "in the": " beginning, everything seemed simple",
    "he couldn't": " believe what he was seeing",
    "suddenly": ", everything changed",
  };

  // Check for matches
  for (const [pattern, completion] of Object.entries(suggestions)) {
    if (lastWords.includes(pattern)) {
      return completion;
    }
  }

  // Check last character for sentence completion
  const lastChar = text.trim().slice(-1);
  if (text.length > 10) {
    if (lastChar === ".") return " The story continues";
    if (lastChar === "?") return " No one knew the answer";
    if (lastChar === "!") return " It was incredible";
  }

  return "";
};

export function SimpleGhostText({
  value,
  onChange,
  placeholder,
  className,
  ghostTextEnabled = true
}: SimpleGhostTextProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [suggestion, setSuggestion] = useState("");
  const [showSuggestion, setShowSuggestion] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Generate suggestions
  useEffect(() => {
    if (!ghostTextEnabled) {
      setShowSuggestion(false);
      return;
    }

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Hide suggestion immediately on typing
    setShowSuggestion(false);

    // Show suggestion after delay
    timeoutRef.current = setTimeout(() => {
      const newSuggestion = getSuggestion(value);
      if (newSuggestion) {
        setSuggestion(newSuggestion);
        setShowSuggestion(true);
      }
    }, 500);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, ghostTextEnabled]);

  // Handle keyboard shortcuts
  useEffect(() => {
    if (!showSuggestion || !ghostTextEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && showSuggestion) {
        e.preventDefault();
        onChange(value + suggestion);
        setShowSuggestion(false);
        
        // Move cursor to end
        setTimeout(() => {
          if (textareaRef.current) {
            const len = textareaRef.current.value.length;
            textareaRef.current.setSelectionRange(len, len);
            textareaRef.current.focus();
          }
        }, 0);
      } else if (e.key === "Escape") {
        setShowSuggestion(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSuggestion, suggestion, value, onChange, ghostTextEnabled]);

  // Calculate where to show the ghost text
  const getGhostTextPosition = () => {
    if (!textareaRef.current) return { display: 'none' };
    
    const lines = value.split('\n');
    const lastLine = lines[lines.length - 1];
    
    // Simple positioning based on last line length
    const charWidth = 9.6; // Approximate character width for monospace font
    const lineHeight = 28.8; // Line height (16px * 1.8)
    const paddingLeft = 32; // 2rem padding
    const paddingTop = 32;
    
    return {
      position: 'absolute' as const,
      left: `${paddingLeft + lastLine.length * charWidth}px`,
      top: `${paddingTop + (lines.length - 1) * lineHeight}px`,
      pointerEvents: 'none' as const,
    };
  };

  return (
    <div className="relative w-full h-full">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-full h-full bg-transparent text-white resize-none focus:outline-none placeholder:text-gray-500",
          className
        )}
        style={{
          fontFamily: "'iA Writer Mono', 'SF Mono', 'Consolas', monospace",
          fontSize: '16px',
          lineHeight: '1.8',
          minHeight: 'calc(100vh - 200px)'
        }}
        placeholder={placeholder || t("editor.startWriting")}
        spellCheck="false"
      />
      
      <AnimatePresence>
        {ghostTextEnabled && showSuggestion && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="text-gray-400 select-none"
            style={{
              ...getGhostTextPosition(),
              fontFamily: "'iA Writer Mono', 'SF Mono', 'Consolas', monospace",
              fontSize: '16px',
              lineHeight: '1.8',
            }}
          >
            {suggestion}
          </motion.span>
        )}
      </AnimatePresence>
      
      {/* Tab hint */}
      <AnimatePresence>
        {ghostTextEnabled && showSuggestion && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="ghost-text-hint"
          >
            Press <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Tab</kbd> to accept
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}