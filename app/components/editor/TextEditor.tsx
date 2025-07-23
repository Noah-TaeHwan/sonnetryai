import { useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";
import "~/styles/ghost-text.css";

interface TextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ghostTextEnabled?: boolean;
}

export function TextEditor({
  value,
  onChange,
  placeholder,
  className,
  ghostTextEnabled = true
}: TextEditorProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [suggestion, setSuggestion] = useState("");
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [lastTypingTime, setLastTypingTime] = useState(Date.now());

  // Update cursor position
  const updateCursorPosition = () => {
    if (textareaRef.current) {
      setCursorPosition(textareaRef.current.selectionStart);
    }
  };

  // Handle text changes
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    updateCursorPosition();
  };

  // Handle cursor movement
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleSelect = () => updateCursorPosition();
    const handleKeyUp = () => updateCursorPosition();
    const handleMouseUp = () => updateCursorPosition();

    textarea.addEventListener("select", handleSelect);
    textarea.addEventListener("keyup", handleKeyUp);
    textarea.addEventListener("mouseup", handleMouseUp);

    return () => {
      textarea.removeEventListener("select", handleSelect);
      textarea.removeEventListener("keyup", handleKeyUp);
      textarea.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Handle Ghost Text acceptance
  const handleAcceptSuggestion = (suggestion: string) => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = value.substring(0, start) + suggestion + value.substring(end);
      
      onChange(newValue);
      
      // Set cursor position after the inserted text
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + suggestion.length;
        textarea.focus();
      }, 0);
    }
  };

  // Calculate ghost text position
  const getGhostTextStyle = () => {
    if (!textareaRef.current || !ghostTextRef.current) return {};

    const textarea = textareaRef.current;
    const textBeforeCursor = value.substring(0, cursorPosition);
    const lines = textBeforeCursor.split('\n');
    const currentLine = lines[lines.length - 1];

    // Create a temporary span to measure text width
    const measureSpan = document.createElement('span');
    measureSpan.style.cssText = window.getComputedStyle(textarea).cssText;
    measureSpan.style.position = 'absolute';
    measureSpan.style.visibility = 'hidden';
    measureSpan.style.whiteSpace = 'pre';
    measureSpan.textContent = currentLine;
    document.body.appendChild(measureSpan);

    const textWidth = measureSpan.offsetWidth;
    document.body.removeChild(measureSpan);

    // Calculate position relative to textarea
    const lineHeight = parseInt(window.getComputedStyle(textarea).lineHeight);
    const paddingLeft = parseInt(window.getComputedStyle(textarea).paddingLeft);
    const paddingTop = parseInt(window.getComputedStyle(textarea).paddingTop);

    return {
      left: `${paddingLeft + textWidth}px`,
      top: `${paddingTop + (lines.length - 1) * lineHeight}px`
    };
  };

  return (
    <div className="relative w-full h-full">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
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
      
      {ghostTextEnabled && (
        <div
          ref={ghostTextRef}
          className="absolute pointer-events-none"
          style={getGhostTextStyle()}
        >
          <GhostText
            currentText={value}
            cursorPosition={cursorPosition}
            isEnabled={ghostTextEnabled}
            onAccept={handleAcceptSuggestion}
          />
        </div>
      )}
    </div>
  );
}