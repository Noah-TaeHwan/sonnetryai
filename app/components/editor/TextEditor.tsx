import { useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";
import { useEnhancedAutoSave } from "~/lib/enhanced-auto-save";
import { GhostText } from "./GhostText";
import { EditorStatusBar } from "./EditorStatusBar";
import "~/styles/ghost-text.css";

interface TextEditorProps {
  value: string;
  onChange: (value: string) => void;
  documentId: string;
  projectId: string;
  placeholder?: string;
  className?: string;
  ghostTextEnabled?: boolean;
  showStatusBar?: boolean;
  onSaveStatusChange?: (status: string) => void;
}

export function TextEditor({
  value,
  onChange,
  documentId,
  projectId,
  placeholder,
  className,
  ghostTextEnabled = true,
  showStatusBar = true,
  onSaveStatusChange
}: TextEditorProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [selectedText, setSelectedText] = useState('');
  const [isOnline, setIsOnline] = useState(() => {
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      return navigator.onLine;
    }
    return true; // Default to online for SSR
  });

  // Enhanced auto-save integration
  const {
    content,
    saveState,
    handleContentChange,
    forceSave,
    undo,
    redo,
    canUndo,
    canRedo,
    wordCount,
    characterCount,
    getSaveStatusText,
    getSaveStatusColor
  } = useEnhancedAutoSave(documentId, projectId, value);

  // Sync with parent component
  useEffect(() => {
    if (content !== value) {
      onChange(content);
    }
  }, [content, value, onChange]);

  // Notify parent component of save status changes
  useEffect(() => {
    onSaveStatusChange?.(saveState.status);
  }, [saveState.status, onSaveStatusChange]);

  // Update cursor position and selection
  const updateCursorInfo = () => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      setCursorPosition(textarea.selectionStart);
      
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      if (start !== end) {
        setSelectedText(content.substring(start, end));
      } else {
        setSelectedText('');
      }
    }
  };

  // Handle text changes
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart;
    
    handleContentChange(newValue, cursorPos);
    updateCursorInfo();
  };

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 's':
          e.preventDefault();
          forceSave();
          break;
        case 'z':
          if (e.shiftKey) {
            e.preventDefault();
            const result = redo();
            if (result && textareaRef.current) {
              setTimeout(() => {
                if (textareaRef.current) {
                  textareaRef.current.selectionStart = result.cursorPosition;
                  textareaRef.current.selectionEnd = result.cursorPosition;
                }
              }, 0);
            }
          } else {
            e.preventDefault();
            const result = undo();
            if (result && textareaRef.current) {
              setTimeout(() => {
                if (textareaRef.current) {
                  textareaRef.current.selectionStart = result.cursorPosition;
                  textareaRef.current.selectionEnd = result.cursorPosition;
                }
              }, 0);
            }
          }
          break;
        case 'y':
          e.preventDefault();
          const result = redo();
          if (result && textareaRef.current) {
            setTimeout(() => {
              if (textareaRef.current) {
                textareaRef.current.selectionStart = result.cursorPosition;
                textareaRef.current.selectionEnd = result.cursorPosition;
              }
            }, 0);
          }
          break;
      }
    }
  };

  // Handle cursor movement and selection
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleSelect = () => updateCursorInfo();
    const handleKeyUp = () => updateCursorInfo();
    const handleMouseUp = () => updateCursorInfo();

    textarea.addEventListener("select", handleSelect);
    textarea.addEventListener("keyup", handleKeyUp);
    textarea.addEventListener("mouseup", handleMouseUp);

    return () => {
      textarea.removeEventListener("select", handleSelect);
      textarea.removeEventListener("keyup", handleKeyUp);
      textarea.removeEventListener("mouseup", handleMouseUp);
    };
  }, [updateCursorInfo]);

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Handle Ghost Text acceptance
  const handleAcceptSuggestion = (suggestion: string) => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newContent = content.substring(0, start) + suggestion + content.substring(end);
      
      handleContentChange(newContent, start + suggestion.length);
      
      // Set cursor position after the inserted text
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + suggestion.length;
          textareaRef.current.selectionEnd = start + suggestion.length;
          textareaRef.current.focus();
        }
      }, 0);
    }
  };

  // Calculate ghost text position
  const getGhostTextStyle = () => {
    if (!textareaRef.current) return {};

    const textarea = textareaRef.current;
    const textBeforeCursor = content.substring(0, cursorPosition);
    const lines = textBeforeCursor.split('\n');
    const currentLine = lines[lines.length - 1];

    // Create a temporary span to measure text width
    const measureSpan = document.createElement('span');
    const computedStyle = window.getComputedStyle(textarea);
    measureSpan.style.cssText = computedStyle.cssText;
    measureSpan.style.position = 'absolute';
    measureSpan.style.visibility = 'hidden';
    measureSpan.style.whiteSpace = 'pre';
    measureSpan.textContent = currentLine;
    document.body.appendChild(measureSpan);

    const textWidth = measureSpan.offsetWidth;
    document.body.removeChild(measureSpan);

    // Calculate position relative to textarea
    const lineHeight = parseInt(computedStyle.lineHeight);
    const paddingLeft = parseInt(computedStyle.paddingLeft);
    const paddingTop = parseInt(computedStyle.paddingTop);

    return {
      left: `${paddingLeft + textWidth}px`,
      top: `${paddingTop + (lines.length - 1) * lineHeight}px`
    };
  };

  return (
    <div className="flex flex-col w-full h-full">
      {/* Main editor area */}
      <div className="relative flex-1">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className={cn(
            "w-full h-full bg-transparent text-white resize-none focus:outline-none placeholder:text-gray-500",
            "font-mono text-base leading-relaxed",
            className
          )}
          style={{
            fontFamily: "'iA Writer Mono', 'SF Mono', 'Consolas', monospace",
            fontSize: '16px',
            lineHeight: '1.8',
            padding: '20px',
            minHeight: 'calc(100vh - 200px)'
          }}
          placeholder={placeholder || t("editor.startWriting", "Start writing your story...")}
          spellCheck="false"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
        />
        
        {/* Ghost Text */}
        {ghostTextEnabled && (
          <div
            className="absolute pointer-events-none"
            style={getGhostTextStyle()}
          >
            <GhostText
              currentText={content}
              cursorPosition={cursorPosition}
              isEnabled={ghostTextEnabled}
              onAccept={handleAcceptSuggestion}
            />
          </div>
        )}
      </div>

      {/* Status Bar */}
      {showStatusBar && (
        <EditorStatusBar
          saveStatus={saveState.status}
          saveStatusText={getSaveStatusText()}
          lastSaved={saveState.lastSaved}
          pendingChanges={saveState.pendingChanges}
          wordCount={wordCount}
          characterCount={characterCount}
          cursorPosition={cursorPosition}
          selectedText={selectedText}
          canUndo={canUndo}
          canRedo={canRedo}
          isOnline={isOnline}
          onSave={forceSave}
          onUndo={undo}
          onRedo={redo}
        />
      )}
    </div>
  );
}