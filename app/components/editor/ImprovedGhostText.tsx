import { useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "~/lib/utils";
import { getCaretCoordinates } from "~/utils/getCaretCoordinates";
import { useAutoSave, type SaveStatus } from "~/lib/auto-save";
import { useAuthorshipTracking } from "~/hooks/useAuthorshipTracking";
import { GhostTextEngine, GhostTextPerformanceMonitor, type GhostTextSuggestion, type WritingContext } from "~/lib/ghost-text-engine";
import { ghostTextService, type GhostTextServiceAdapter } from "~/lib/ghost-text-service-adapter";
import { WritingContextAnalyzer, ActivityTracker, type DocumentContext } from "~/lib/writing-context";
import "~/styles/ghost-text.css";
import "~/styles/authorship.css";

interface ImprovedGhostTextProps {
  value: string;
  onChange: (value: string) => void;
  documentId?: string;
  projectId?: string;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  ghostTextEnabled?: boolean;
  ghostTextSensitivity?: string;
  ghostTextLength?: string;
  autoSave?: boolean;
  showWordCount?: boolean;
  onSaveStatusChange?: (status: SaveStatus) => void;
  authorshipEnabled?: boolean;
  // Project context for AI suggestions
  projectData?: {
    characters?: any[];
    locations?: any[];
    genre?: string;
  };
}

// AI-powered suggestion generation using Ghost Text Engine
const generateAISuggestion = async (
  text: string, 
  cursorPosition: number, 
  projectData?: any,
  activityTracker?: ActivityTracker
): Promise<GhostTextSuggestion | null> => {
  try {
    // Create document context
    const documentContext: DocumentContext = {
      documentId: 'current-doc', // This would be passed from props in real usage
      projectId: 'current-project', // This would be passed from props in real usage
      content: text,
      cursorPosition,
      characters: projectData?.characters ? WritingContextAnalyzer.extractCharactersFromProject(projectData) : [],
      locations: projectData?.locations ? WritingContextAnalyzer.extractLocationsFromProject(projectData) : [],
      genre: projectData?.genre
    };

    // Get activity metrics
    const activityMetrics = activityTracker?.getActivityMetrics() || {
      typingSpeed: 30,
      pauseDuration: 1000,
      lastActivity: new Date(),
      sessionDuration: 60000,
      focusLevel: 'medium' as const,
      deletionCount: 0
    };

    // Analyze writing context
    const writingContext = WritingContextAnalyzer.analyzeContext(documentContext, activityMetrics);

    // Generate AI suggestion
    const ghostTextEngine = new GhostTextEngine();
    const suggestion = await ghostTextEngine.generateSuggestion(writingContext);

    return suggestion;
  } catch (error) {
    console.error('Failed to generate AI suggestion:', error);
    return null;
  }
};

export function ImprovedGhostText({
  value,
  onChange,
  documentId,
  projectId,
  placeholder,
  className,
  style,
  ghostTextEnabled = true,
  ghostTextSensitivity = 'balanced',
  ghostTextLength = 'medium',
  autoSave = true,
  showWordCount = true,
  onSaveStatusChange,
  authorshipEnabled = true,
  projectData
}: ImprovedGhostTextProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [suggestion, setSuggestion] = useState<GhostTextSuggestion | null>(null);
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [cursorCoords, setCursorCoords] = useState({ x: 0, y: 0 });
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentWritingContext, setCurrentWritingContext] = useState<WritingContext | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const activityTrackerRef = useRef(new ActivityTracker());
  const ghostTextEngineRef = useRef<GhostTextEngine | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  
  // Authorship tracking
  const {
    trackHumanInput,
    trackAIAssisted,
    trackPastedText
  } = useAuthorshipTracking({ 
    documentId: documentId || 'temp-doc', 
    enabled: authorshipEnabled 
  });

  // Initialize Ghost Text engine
  useEffect(() => {
    if (ghostTextEnabled && !ghostTextEngineRef.current) {
      // TODO: Get actual user ID from auth context
      const userId = 'demo-user'; // This should come from authentication
      ghostTextEngineRef.current = new GhostTextEngine(userId);
    }
    
    // Update settings when they change
    if (ghostTextEngineRef.current) {
      ghostTextEngineRef.current.updateSettings({
        sensitivity: ghostTextSensitivity,
        length: ghostTextLength
      });
    }
    
    return () => {
      // Cleanup on unmount
      if (ghostTextEngineRef.current) {
        ghostTextEngineRef.current.cancelAllRequests();
      }
    };
  }, [ghostTextEnabled]);

  // Auto-save integration (only if documentId and projectId are provided and autoSave is enabled)
  const autoSaveHook = documentId && projectId && autoSave ? useAutoSave(
    documentId,
    projectId,
    {
      debounceMs: 2000,
      maxRetries: 3,
      enableOfflineMode: true
    }
  ) : null;

  // Notify parent component of save status changes
  useEffect(() => {
    if (autoSaveHook && onSaveStatusChange) {
      onSaveStatusChange(autoSaveHook.saveState.status);
    }
  }, [autoSaveHook?.saveState.status, onSaveStatusChange]);

  // 커서 위치를 정확하게 계산
  const updateCursorPosition = () => {
    if (!textareaRef.current) return;

    const textarea = textareaRef.current;
    const cursorPos = textarea.selectionStart;
    
    // getCaretCoordinates 함수를 사용하여 정확한 커서 위치 계산
    const coordinates = getCaretCoordinates(textarea, cursorPos);
    
    // 스크롤 오프셋 고려
    setCursorCoords({
      x: coordinates.left,
      y: coordinates.top - textarea.scrollTop
    });
  };

  // AI suggestion generation (한글 조합 중에는 실행하지 않음)
  useEffect(() => {
    if (!ghostTextEnabled || !ghostTextEngineRef.current || isComposing) {
      setShowSuggestion(false);
      return;
    }

    // Hide suggestion while typing
    setShowSuggestion(false);
    setIsGenerating(false);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Generate suggestion after delay (300ms target)
    timeoutRef.current = setTimeout(async () => {
      if (textareaRef.current && value.length > 0) {
        const cursorPos = textareaRef.current.selectionStart;
        
        // Don't generate suggestions in the middle of words
        const textAfterCursor = value.substring(cursorPos);
        if (textAfterCursor && !textAfterCursor.match(/^\s/)) {
          return;
        }

        try {
          setIsGenerating(true);
          
          // Create document context
          const documentContext: DocumentContext = {
            documentId: documentId || 'temp-doc',
            projectId: projectId || 'temp-project',
            content: value,
            cursorPosition: cursorPos,
            characters: projectData?.characters ? WritingContextAnalyzer.extractCharactersFromProject(projectData) : [],
            locations: projectData?.locations ? WritingContextAnalyzer.extractLocationsFromProject(projectData) : [],
            genre: projectData?.genre
          };

          // Get activity metrics
          const activityMetrics = activityTrackerRef.current.getActivityMetrics();

          // Analyze writing context
          const writingContext = WritingContextAnalyzer.analyzeContext(documentContext, activityMetrics);
          
          // Add recent suggestions to context for better continuity
          writingContext.sessionContext.recentAcceptedSuggestions = []; // This would be maintained in component state

          // Store current context for feedback recording
          setCurrentWritingContext(writingContext);

          // Generate AI suggestion
          const aiSuggestion = await ghostTextEngineRef.current!.generateSuggestion(writingContext);

          if (aiSuggestion && aiSuggestion.text.trim()) {
            setSuggestion(aiSuggestion);
            setShowSuggestion(true);
            updateCursorPosition();
            
            // Record performance metrics
            GhostTextPerformanceMonitor.recordSuggestionRequest(
              Date.now() - Date.now(), // This would be calculated properly in real implementation
              false, // Cache hit would be determined by the engine
              0.001 // Estimated cost
            );
          }
        } catch (error) {
          console.error('Failed to generate AI suggestion:', error);
          // Could show fallback suggestion here
        } finally {
          setIsGenerating(false);
        }
      }
    }, 300);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, ghostTextEnabled, projectData, documentId, projectId, isComposing]);

  // 스크롤 시 위치 업데이트
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleScroll = () => {
      if (showSuggestion) {
        updateCursorPosition();
      }
    };

    textarea.addEventListener('scroll', handleScroll);
    return () => textarea.removeEventListener('scroll', handleScroll);
  }, [showSuggestion]);

  // Tab key handling for suggestion acceptance
  useEffect(() => {
    if (!showSuggestion || !ghostTextEnabled || !suggestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && showSuggestion && suggestion) {
        e.preventDefault();
        
        if (textareaRef.current) {
          const cursorPos = textareaRef.current.selectionStart;
          const textBefore = value.substring(0, cursorPos);
          const textAfter = value.substring(cursorPos);
          const suggestionText = suggestion.text;
          const newValue = textBefore + suggestionText + textAfter;
          onChange(newValue);
          setShowSuggestion(false);
          
          // Track AI-assisted authorship
          if (authorshipEnabled) {
            trackAIAssisted(
              cursorPos,
              suggestionText,
              'claude-3.5-sonnet', // 기본 모델명 사용
              'ghost-text-suggestion', // 기본 프롬프트 타입
              suggestion.confidence
            );
          }
          
          // Record user feedback (accepted)
          if (ghostTextEngineRef.current && currentWritingContext) {
            const suggestionId = `suggestion-${Date.now()}`;
            ghostTextEngineRef.current.recordUserFeedback(
              suggestionId,
              suggestion,
              currentWritingContext,
              true
            );
          }
          activityTrackerRef.current.recordKeystroke('insert');
          
          // Move cursor to end of suggestion
          setTimeout(() => {
            if (textareaRef.current) {
              const newPosition = cursorPos + suggestionText.length;
              textareaRef.current.setSelectionRange(newPosition, newPosition);
              textareaRef.current.focus();
            }
          }, 0);
        }
      } else if (e.key === "Escape") {
        if (showSuggestion && suggestion && ghostTextEngineRef.current && currentWritingContext) {
          // Record user feedback (rejected)
          const suggestionId = `suggestion-${Date.now()}`;
          ghostTextEngineRef.current.recordUserFeedback(
            suggestionId,
            suggestion,
            currentWritingContext,
            false
          );
        }
        setShowSuggestion(false);
      } else if (e.key === "ArrowRight" && e.ctrlKey && showSuggestion && suggestion) {
        // Ctrl+→ for word-by-word acceptance
        e.preventDefault();
        if (textareaRef.current) {
          const cursorPos = textareaRef.current.selectionStart;
          const textBefore = value.substring(0, cursorPos);
          const textAfter = value.substring(cursorPos);
          const words = suggestion.text.split(/(\s+)/);
          const firstWord = words[0] + (words[1] || '');
          const newValue = textBefore + firstWord + textAfter;
          onChange(newValue);
          
          // Track AI-assisted authorship for the accepted word
          if (authorshipEnabled) {
            trackAIAssisted(
              cursorPos,
              firstWord,
              'claude-3.5-sonnet', // 기본 모델명 사용
              'ghost-text-partial-suggestion', // 기본 프롬프트 타입
              suggestion.confidence
            );
          }
          
          const remainingText = suggestion.text.substring(firstWord.length);
          if (remainingText.trim()) {
            setSuggestion({
              ...suggestion,
              text: remainingText
            });
          } else {
            setShowSuggestion(false);
            if (ghostTextEngineRef.current && currentWritingContext) {
              const suggestionId = `suggestion-${Date.now()}`;
              ghostTextEngineRef.current.recordUserFeedback(
                suggestionId,
                suggestion,
                currentWritingContext,
                true,
                { acceptedPortion: firstWord, rejectedPortion: remainingText }
              );
            }
          }
          
          activityTrackerRef.current.recordKeystroke('insert');
          
          // Update cursor position
          setTimeout(() => {
            if (textareaRef.current) {
              const newPosition = cursorPos + firstWord.length;
              textareaRef.current.setSelectionRange(newPosition, newPosition);
              textareaRef.current.focus();
            }
          }, 0);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSuggestion, suggestion, value, onChange, ghostTextEnabled]);

  return (
    <div className="relative w-full h-full">
      <textarea
        ref={textareaRef}
        value={value}
        style={{
          fontFamily: "'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code', monospace",
          fontSize: '14px',
          lineHeight: '1.5',
          minHeight: 'calc(100vh - 200px)',
          tabSize: 2,
          padding: '2rem', // 명시적 padding 설정
          // Prevent hover-induced layout shifts
          resize: 'none',
          transform: 'none',
          transition: 'none',
          willChange: 'auto',
          ...style // Merge the passed style prop, allowing it to override defaults if needed
        }}
        onChange={async (e) => {
          const newValue = e.target.value;
          const oldValue = value;
          
          // 항상 value를 업데이트 (한글 입력 지원)
          onChange(newValue);
          
          // Composition 중에는 추가 처리만 스킵
          if (isComposing) {
            console.log('🔤 [IME] onChange during composition - value updated, skipping additional processing');
            return;
          }
          
          // Track activity
          if (newValue.length > oldValue.length) {
            activityTrackerRef.current.recordKeystroke('insert');
          } else if (newValue.length < oldValue.length) {
            activityTrackerRef.current.recordKeystroke('delete');
          }
          
          // Track human authorship
          if (authorshipEnabled && newValue !== oldValue) {
            await trackHumanInput(newValue, oldValue);
          }
          
          // Trigger auto-save if available
          if (autoSaveHook) {
            autoSaveHook.handleContentChange(newValue);
          }
        }}
        onCompositionStart={() => {
          console.log('🔤 [IME] Composition started');
          setIsComposing(true);
          setShowSuggestion(false); // 한글 조합 중에는 suggestion 숨김
        }}
        onCompositionEnd={async (e) => {
          console.log('🔤 [IME] Composition ended');
          setIsComposing(false);
          
          // Composition 완료 후 최종 값 업데이트
          const newValue = e.currentTarget.value;
          const oldValue = value;
          
          if (newValue !== oldValue) {
            console.log('🔤 [IME] Updating final composed value');
            
            // Track activity
            if (newValue.length > oldValue.length) {
              activityTrackerRef.current.recordKeystroke('insert');
            } else if (newValue.length < oldValue.length) {
              activityTrackerRef.current.recordKeystroke('delete');
            }
            
            // Track human authorship
            if (authorshipEnabled) {
              await trackHumanInput(newValue, oldValue);
            }
            
            onChange(newValue);
            
            // Trigger auto-save if available
            if (autoSaveHook) {
              autoSaveHook.handleContentChange(newValue);
            }
          }
        }}
        onKeyDown={(e) => {
          // Handle Ctrl+S or Cmd+S for manual save
          if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (autoSaveHook) {
              autoSaveHook.forceSave();
            }
          }
        }}
        onPaste={async (e) => {
          if (authorshipEnabled) {
            const pastedText = e.clipboardData.getData('text');
            if (pastedText && textareaRef.current) {
              const startPosition = textareaRef.current.selectionStart;
              await trackPastedText(startPosition, pastedText);
            }
          }
        }}
        onKeyUp={() => {
          if (showSuggestion) {
            updateCursorPosition();
          }
        }}
        onClick={() => {
          if (showSuggestion) {
            updateCursorPosition();
          }
        }}
        className={cn(
          "w-full h-full bg-transparent text-white resize-none focus:outline-none placeholder:text-gray-500",
          // Prevent hover-induced layout shifts
          "hover:resize-none hover:transform-none hover:transition-none hover:border-none hover:outline-none",
          className
        )}
        placeholder={placeholder || t("editor.startWriting")}
        spellCheck="false"
      />
      
      {/* Ghost Text */}
      <AnimatePresence>
        {ghostTextEnabled && showSuggestion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute pointer-events-none"
            style={{
              left: `${cursorCoords.x}px`,
              top: `${cursorCoords.y}px`,
              fontFamily: "'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code', monospace",
              fontSize: '14px',
              lineHeight: '1.5',
            }}
          >
            <span className="text-gray-500" style={{ opacity: 0.7 }}>
              {suggestion?.text.split('\n').map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Enhanced Tab hint */}
      <AnimatePresence>
        {ghostTextEnabled && showSuggestion && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-4 right-4 bg-gray-800/90 backdrop-blur-sm rounded-lg px-3 py-2 border border-gray-700"
          >
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300 font-mono">Tab</kbd>
                <span className="text-gray-400">Accept all</span>
              </div>
              <div className="w-px h-4 bg-gray-600" />
              <div className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300 font-mono">Ctrl</kbd>
                <span className="text-gray-500">+</span>
                <kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300 font-mono">→</kbd>
                <span className="text-gray-400">Accept word</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* AI Status indicator */}
      {ghostTextEnabled && (
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs bg-gray-800/50 rounded px-2 py-1">
            <div className={cn(
              "w-1.5 h-1.5 rounded-full",
              isGenerating ? "bg-blue-400 animate-pulse" : 
              showSuggestion ? "bg-green-400" : "bg-gray-600"
            )} />
            <span className="text-gray-400">
              {isGenerating ? t('editor.ghostText.thinking') : 
               showSuggestion ? t('editor.ghostText.ready') : t('editor.ghostText.enabled')}
            </span>
          </div>
          {suggestion && showSuggestion && (
            <div className="text-xs text-gray-500 bg-gray-800/30 rounded px-2 py-1">
              {suggestion.confidence && `${Math.round(suggestion.confidence * 100)}% confident`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}