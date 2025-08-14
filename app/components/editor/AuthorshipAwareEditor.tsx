import { useRef, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '~/lib/utils';
import { useAuthorshipTracking } from '~/hooks/useAuthorshipTracking';
import { AuthorshipTracker } from './AuthorshipTracker';
import { AuthorshipTooltip, useAuthorshipTooltip } from './AuthorshipTooltip';
import { useAutoSave, type SaveStatus } from '~/lib/auto-save';
import '~/styles/authorship.css';

interface AuthorshipAwareEditorProps {
  value: string;
  onChange: (value: string) => void;
  documentId: string;
  projectId: string;
  placeholder?: string;
  className?: string;
  onSaveStatusChange?: (status: SaveStatus) => void;
  authorshipEnabled?: boolean;
  showAuthorshipIndicators?: boolean;
  highContrastMode?: boolean;
  focusMode?: boolean;
}

export function AuthorshipAwareEditor({
  value,
  onChange,
  documentId,
  projectId,
  placeholder,
  className,
  onSaveStatusChange,
  authorshipEnabled = true,
  showAuthorshipIndicators = true,
  highContrastMode = false,
  focusMode = false
}: AuthorshipAwareEditorProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastContent = useRef<string>(value);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [isComposing, setIsComposing] = useState(false);
  
  // Authorship tracking
  const {
    trackHumanInput,
    trackPastedText,
    flushPendingSegments,
    currentTypingSpeed
  } = useAuthorshipTracking({ 
    documentId, 
    enabled: authorshipEnabled 
  });

  // Tooltip management
  const { tooltip, showTooltip, hideTooltip, updatePosition } = useAuthorshipTooltip();

  // Auto-save integration
  const { handleContentChange, forceSave, saveState } = useAutoSave(
    documentId,
    projectId,
    {
      debounceMs: 2000,
      maxRetries: 3,
      enableOfflineMode: true
    }
  );

  // Notify parent of save status changes
  useEffect(() => {
    onSaveStatusChange?.(saveState.status);
  }, [saveState.status, onSaveStatusChange]);

  // Handle text changes with authorship tracking
  const handleChange = useCallback(async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isComposing) return; // Don't track during IME composition
    
    const newValue = e.target.value;
    const oldValue = lastContent.current;
    
    // Update cursor position
    setCursorPosition(e.target.selectionStart);
    
    // Track authorship if content changed
    if (authorshipEnabled && newValue !== oldValue) {
      await trackHumanInput(newValue, oldValue);
    }
    
    // Update content
    onChange(newValue);
    handleContentChange(newValue);
    lastContent.current = newValue;
  }, [isComposing, authorshipEnabled, trackHumanInput, onChange, handleContentChange]);

  // Handle paste events
  const handlePaste = useCallback(async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!authorshipEnabled) return;
    
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && textareaRef.current) {
      const startPosition = textareaRef.current.selectionStart;
      await trackPastedText(startPosition, pastedText);
    }
  }, [authorshipEnabled, trackPastedText]);

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+S or Cmd+S for manual save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      forceSave();
    }
    
    // Update cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        setCursorPosition(textareaRef.current.selectionStart);
      }
    }, 0);
  }, [forceSave]);

  // Handle IME composition events
  const handleCompositionStart = useCallback(() => {
    setIsComposing(true);
  }, []);

  const handleCompositionEnd = useCallback(async (e: React.CompositionEvent<HTMLTextAreaElement>) => {
    setIsComposing(false);
    
    // Track the composed text
    if (authorshipEnabled) {
      const newValue = e.currentTarget.value;
      const oldValue = lastContent.current;
      
      if (newValue !== oldValue) {
        await trackHumanInput(newValue, oldValue);
        lastContent.current = newValue;
      }
    }
  }, [authorshipEnabled, trackHumanInput]);

  // Handle cursor movement
  const handleSelect = useCallback(() => {
    if (textareaRef.current) {
      setCursorPosition(textareaRef.current.selectionStart);
    }
  }, []);

  // Set up event listeners for cursor tracking
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.addEventListener('select', handleSelect);
    textarea.addEventListener('keyup', handleSelect);
    textarea.addEventListener('mouseup', handleSelect);

    return () => {
      textarea.removeEventListener('select', handleSelect);
      textarea.removeEventListener('keyup', handleSelect);
      textarea.removeEventListener('mouseup', handleSelect);
    };
  }, [handleSelect]);

  // Handle authorship tooltip events
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !showAuthorshipIndicators) return;

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const authorElement = target.closest('[data-author]') as HTMLElement;
      
      if (authorElement && authorElement.getAttribute('data-author') !== 'human') {
        showTooltip(authorElement, e);
      }
    };

    const handleMouseOut = () => {
      hideTooltip();
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (tooltip.visible) {
        updatePosition(e);
      }
    };

    container.addEventListener('mouseover', handleMouseOver);
    container.addEventListener('mouseout', handleMouseOut);
    container.addEventListener('mousemove', handleMouseMove);

    return () => {
      container.removeEventListener('mouseover', handleMouseOver);
      container.removeEventListener('mouseout', handleMouseOut);
      container.removeEventListener('mousemove', handleMouseMove);
    };
  }, [showAuthorshipIndicators, tooltip.visible, showTooltip, hideTooltip, updatePosition]);

  // Flush pending segments on unmount
  useEffect(() => {
    return () => {
      flushPendingSegments();
    };
  }, [flushPendingSegments]);

  // Expose methods for external use (Ghost Text, AI Chat)
  const trackAIAssisted = useCallback(async (
    startPosition: number,
    insertedText: string,
    aiModel: string,
    aiPrompt?: string,
    confidenceScore?: number
  ) => {
    const { trackAIAssisted } = useAuthorshipTracking({ documentId, enabled: authorshipEnabled });
    await trackAIAssisted(startPosition, insertedText, aiModel, aiPrompt, confidenceScore);
  }, [documentId, authorshipEnabled]);

  const trackAIGenerated = useCallback(async (
    startPosition: number,
    insertedText: string,
    aiModel: string,
    aiPrompt: string,
    confidenceScore?: number
  ) => {
    const { trackAIGenerated } = useAuthorshipTracking({ documentId, enabled: authorshipEnabled });
    await trackAIGenerated(startPosition, insertedText, aiModel, aiPrompt, confidenceScore);
  }, [documentId, authorshipEnabled]);

  // Expose methods to parent components
  useEffect(() => {
    if (containerRef.current) {
      (containerRef.current as any).trackAIAssisted = trackAIAssisted;
      (containerRef.current as any).trackAIGenerated = trackAIGenerated;
    }
  }, [trackAIAssisted, trackAIGenerated]);

  return (
    <div 
      ref={containerRef}
      className={cn(
        'relative w-full h-full',
        !showAuthorshipIndicators && 'focus-mode',
        className
      )}
    >
      <AuthorshipTracker
        documentId={documentId}
        content={value}
        onContentChange={onChange}
        enabled={authorshipEnabled}
        showIndicators={showAuthorshipIndicators}
        highContrast={highContrastMode}
        focusMode={focusMode}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          className={cn(
            'w-full h-full bg-transparent text-white resize-none focus:outline-none placeholder:text-gray-500',
            'font-mono text-base leading-relaxed'
          )}
          style={{
            fontFamily: "'iA Writer Mono', 'SF Mono', 'Consolas', monospace",
            fontSize: '16px',
            lineHeight: '1.8',
            minHeight: 'calc(100vh - 200px)'
          }}
          placeholder={placeholder || t('editor.startWriting')}
          spellCheck="false"
          data-document-id={documentId}
          data-typing-speed={currentTypingSpeed}
        />
      </AuthorshipTracker>

      {/* Authorship Tooltip */}
      {showAuthorshipIndicators && (
        <AuthorshipTooltip
          authorshipType={tooltip.authorshipType}
          aiModel={tooltip.aiModel}
          confidence={tooltip.confidence}
          timestamp={tooltip.timestamp}
          visible={tooltip.visible}
          position={tooltip.position}
        />
      )}

      {/* Debug info (development only) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed bottom-4 right-4 bg-black bg-opacity-75 text-white p-2 rounded text-xs">
          <div>Cursor: {cursorPosition}</div>
          <div>Typing Speed: {currentTypingSpeed} WPM</div>
          <div>Save Status: {saveState.status}</div>
          <div>Authorship: {authorshipEnabled ? 'ON' : 'OFF'}</div>
        </div>
      )}
    </div>
  );
}

// Export for external use
export { useAuthorshipTracking } from '~/hooks/useAuthorshipTracking';