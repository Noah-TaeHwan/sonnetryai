/**
 * Enhanced Text Editor
 * Provides advanced editing features with auto-save, undo/redo, word count, and keyboard shortcuts
 */

import { useRef, useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";
import { useEnhancedAutoSave } from "~/lib/enhanced-auto-save";
import { GhostText } from "./GhostText";
import { 
  Save, 
  RotateCcw, 
  RotateCw, 
  FileText, 
  Clock,
  Wifi,
  WifiOff,
  AlertCircle,
  CheckCircle
} from "lucide-react";
import "~/styles/ghost-text.css";

interface EnhancedTextEditorProps {
  documentId: string;
  projectId: string;
  initialContent?: string;
  placeholder?: string;
  className?: string;
  ghostTextEnabled?: boolean;
  showStatusBar?: boolean;
  showWordCount?: boolean;
  onContentChange?: (content: string) => void;
  onSaveStatusChange?: (status: string) => void;
}

export function EnhancedTextEditor({
  documentId,
  projectId,
  initialContent = '',
  placeholder,
  className,
  ghostTextEnabled = true,
  showStatusBar = true,
  showWordCount = true,
  onContentChange,
  onSaveStatusChange
}: EnhancedTextEditorProps) {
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

  // Enhanced auto-save hook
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
  } = useEnhancedAutoSave(documentId, projectId, initialContent);

  // Update cursor position and selection
  const updateCursorInfo = useCallback(() => {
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
  }, [content]);

  // Debug hover effects
  const handleMouseEnter = useCallback(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const computedStyle = window.getComputedStyle(textarea);
      console.log('🔍 [HOVER DEBUG] Mouse Enter - Textarea Styles:', {
        width: textarea.offsetWidth,
        height: textarea.offsetHeight,
        padding: computedStyle.padding,
        border: computedStyle.border,
        resize: computedStyle.resize,
        transform: computedStyle.transform,
        transition: computedStyle.transition,
        boxSizing: computedStyle.boxSizing
      });
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const computedStyle = window.getComputedStyle(textarea);
      console.log('🔍 [HOVER DEBUG] Mouse Leave - Textarea Styles:', {
        width: textarea.offsetWidth,
        height: textarea.offsetHeight,
        padding: computedStyle.padding,
        border: computedStyle.border,
        resize: computedStyle.resize,
        transform: computedStyle.transform,
        transition: computedStyle.transition,
        boxSizing: computedStyle.boxSizing
      });
    }
  }, []);

  // Handle text changes
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    const cursorPos = e.target.selectionStart;
    
    handleContentChange(newContent, cursorPos);
    onContentChange?.(newContent);
    updateCursorInfo();
  }, [handleContentChange, onContentChange, updateCursorInfo]);

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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
  }, [forceSave, undo, redo]);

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

  // Notify parent of save status changes
  useEffect(() => {
    onSaveStatusChange?.(saveState.status);
  }, [saveState.status, onSaveStatusChange]);

  // Handle Ghost Text acceptance
  const handleAcceptSuggestion = useCallback((suggestion: string) => {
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
  }, [content, handleContentChange]);

  // Calculate ghost text position
  const getGhostTextStyle = useCallback(() => {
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
  }, [content, cursorPosition]);

  // Get save status icon
  const getSaveStatusIcon = () => {
    switch (saveState.status) {
      case 'saved':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'saving':
        return <Clock className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'pending':
        return <FileText className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'offline':
        return <WifiOff className="w-4 h-4 text-orange-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div 
      className="flex flex-col w-full h-full"
      onMouseEnter={() => console.log('🔍 [HOVER DEBUG] Container div mouseenter')}
      onMouseLeave={() => console.log('🔍 [HOVER DEBUG] Container div mouseleave')}
    >
      {/* Main editor area */}
      <div 
        className="relative flex-1"
        onMouseEnter={() => console.log('🔍 [HOVER DEBUG] Editor area div mouseenter')}
        onMouseLeave={() => console.log('🔍 [HOVER DEBUG] Editor area div mouseleave')}
      >
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className={cn(
            "w-full h-full bg-transparent text-white resize-none focus:outline-none placeholder:text-gray-500",
            "font-mono text-base leading-relaxed",
            // Prevent any hover-induced layout shifts
            "hover:resize-none hover:transform-none hover:transition-none",
            className
          )}
          style={{
            fontFamily: "'iA Writer Mono', 'SF Mono', 'Consolas', monospace",
            fontSize: '16px',
            lineHeight: '1.8',
            padding: '20px',
            minHeight: 'calc(100vh - 200px)',
            // Force prevent any resize or transform effects
            resize: 'none',
            transform: 'none',
            transition: 'none',
            willChange: 'auto'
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
        <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-t border-gray-700 text-sm">
          {/* Left side - Save status and actions */}
          <div className="flex items-center space-x-4">
            {/* Save status */}
            <div className="flex items-center space-x-2">
              {getSaveStatusIcon()}
              <span className={getSaveStatusColor()}>
                {getSaveStatusText()}
              </span>
            </div>

            {/* Manual save button */}
            <button
              onClick={forceSave}
              disabled={saveState.status === 'saving' || !saveState.pendingChanges}
              className="flex items-center space-x-1 px-2 py-1 rounded text-xs bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              title={t('editor.actions.saveTooltip')}
            >
              <Save className="w-3 h-3" />
              <span>Save</span>
            </button>

            {/* Undo/Redo buttons */}
            <div className="flex items-center space-x-1">
              <button
                onClick={undo}
                disabled={!canUndo}
                className="p-1 rounded text-xs bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('editor.actions.undoTooltip')}
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                onClick={redo}
                disabled={!canRedo}
                className="p-1 rounded text-xs bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('editor.actions.redoTooltip')}
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>

            {/* Online status */}
            <div className="flex items-center space-x-1">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-500" title={t('editor.status.online')} />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" title={t('editor.status.offline')} />
              )}
            </div>
          </div>

          {/* Right side - Statistics */}
          {showWordCount && (
            <div className="flex items-center space-x-4 text-gray-400">
              {/* Selection info */}
              {selectedText && (
                <span className="text-xs">
                  Selected: {selectedText.length} chars
                </span>
              )}

              {/* Cursor position */}
              <span className="text-xs">
                Pos: {cursorPosition}
              </span>

              {/* Word count */}
              <span className="text-xs">
                Words: {wordCount.toLocaleString()}
              </span>

              {/* Character count */}
              <span className="text-xs">
                Chars: {characterCount.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}