import { useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "~/lib/utils";
import { getCaretCoordinates } from "~/utils/getCaretCoordinates";
import "~/styles/ghost-text.css";

interface ImprovedGhostTextProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ghostTextEnabled?: boolean;
}

// 더 현실적인 AI 제안 패턴들
const getSmartSuggestion = (text: string, cursorPosition: number, fileType: string = 'typescript'): string => {
  // 커서 위치 기준으로 텍스트 분석
  const textBeforeCursor = text.substring(0, cursorPosition);
  const textAfterCursor = text.substring(cursorPosition);
  
  const lines = textBeforeCursor.split('\n');
  const currentLine = lines[lines.length - 1];
  const previousLine = lines[lines.length - 2] || '';
  
  // 커서 뒤에 텍스트가 있으면 제안하지 않음 (줄 끝이 아닌 경우)
  if (textAfterCursor && !textAfterCursor.startsWith('\n')) {
    return '';
  }
  
  // 코드 패턴 감지
  const patterns: Array<[RegExp, string]> = [
    // TypeScript/React 패턴
    [/^import\s+{?\s*$/, 'useState, useEffect } from "react";'],
    [/^import\s+\w+\s+from\s+["']$/, './components";'],
    [/^export\s+function\s+(\w+)$/, '() {\n  return (\n    <div>\n      \n    </div>\n  );\n}'],
    [/^const\s+\[(\w+),\s+set\w+\]\s*=\s*$/, 'useState("");'],
    [/^useEffect\(\(\)\s*=>\s*{$/, '\n  // Effect logic here\n  \n  return () => {\n    // Cleanup\n  };\n}, []);'],
    [/^if\s*\($/, 'condition) {\n  \n}'],
    [/^function\s+(\w+)\($/, ') {\n  \n}'],
    [/^const\s+(\w+)\s*=\s*$/, '() => {\n  \n};'],
    [/^interface\s+(\w+)\s*{$/, '\n  id: string;\n  name: string;\n}'],
    [/^return\s*\($/, '\n    <div className="">\n      \n    </div>\n  );'],
    
    // CSS 클래스 제안
    [/className=["']$/, 'flex items-center justify-between'],
    [/className=["']flex\s*$/, 'items-center gap-4'],
    [/className=["']bg-$/, 'gray-900 p-4 rounded-lg'],
    
    // 일반적인 코드 완성
    [/console\.$/, 'log("");'],
    [/\.\s*$/, 'map((item) => (\n    \n  ))'],
    [/=>\s*$/, '{\n  \n}'],
    
    // 한국어 주석/문서
    [/^\/\/\s*$/, 'TODO: 구현 필요'],
    [/^\/\*\*$/, '\n * 함수 설명\n * @param {string} param - 파라미터 설명\n * @returns {void}\n */'],
  ];

  // 패턴 매칭
  for (const [pattern, suggestion] of patterns) {
    if (pattern.test(currentLine)) {
      return suggestion;
    }
  }

  // 컨텍스트 기반 제안
  if (currentLine.includes('async')) {
    return ' function fetchData() {\n  try {\n    const response = await fetch("");\n    const data = await response.json();\n    return data;\n  } catch (error) {\n    console.error("Error:", error);\n  }\n}';
  }

  if (currentLine.includes('onClick')) {
    return '={() => {\n    \n  }}';
  }

  // 자연어 기반 제안
  const lastWords = textBeforeCursor.trim().split(/\s+/).slice(-3).join(" ").toLowerCase();
  const naturalSuggestions: Record<string, string> = {
    "// todo": ": Implement this feature",
    "// fixme": ": This needs to be refactored",
    "const user": " = {\n  id: 1,\n  name: 'John Doe',\n  email: 'john@example.com'\n};",
    "function validate": "Email(email: string): boolean {\n  const regex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\n  return regex.test(email);\n}",
  };

  for (const [pattern, completion] of Object.entries(naturalSuggestions)) {
    if (lastWords.includes(pattern)) {
      return completion;
    }
  }

  return "";
};

export function ImprovedGhostText({
  value,
  onChange,
  placeholder,
  className,
  ghostTextEnabled = true
}: ImprovedGhostTextProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [suggestion, setSuggestion] = useState("");
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [cursorCoords, setCursorCoords] = useState({ x: 0, y: 0 });
  const timeoutRef = useRef<NodeJS.Timeout>();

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

  // 제안 생성
  useEffect(() => {
    if (!ghostTextEnabled) {
      setShowSuggestion(false);
      return;
    }

    // 타이핑 중에는 숨기기
    setShowSuggestion(false);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // 딜레이 후 제안 표시
    timeoutRef.current = setTimeout(() => {
      if (textareaRef.current) {
        const cursorPos = textareaRef.current.selectionStart;
        const newSuggestion = getSmartSuggestion(value, cursorPos);
        if (newSuggestion && value.length > 0) {
          setSuggestion(newSuggestion);
          setShowSuggestion(true);
          updateCursorPosition();
        }
      }
    }, 300); // 더 빠른 반응

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, ghostTextEnabled]);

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

  // Tab 키 처리
  useEffect(() => {
    if (!showSuggestion || !ghostTextEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && showSuggestion) {
        e.preventDefault();
        
        if (textareaRef.current) {
          const cursorPos = textareaRef.current.selectionStart;
          const textBefore = value.substring(0, cursorPos);
          const textAfter = value.substring(cursorPos);
          const newValue = textBefore + suggestion + textAfter;
          onChange(newValue);
          setShowSuggestion(false);
          
          // 커서를 제안 텍스트 끝으로 이동
          setTimeout(() => {
            if (textareaRef.current) {
              const newPosition = cursorPos + suggestion.length;
              textareaRef.current.setSelectionRange(newPosition, newPosition);
              textareaRef.current.focus();
            }
          }, 0);
        }
      } else if (e.key === "Escape") {
        setShowSuggestion(false);
      } else if (e.key === "ArrowRight" && e.ctrlKey && showSuggestion) {
        // Ctrl+→로 단어 단위 수락 (데모용)
        e.preventDefault();
        if (textareaRef.current) {
          const cursorPos = textareaRef.current.selectionStart;
          const textBefore = value.substring(0, cursorPos);
          const textAfter = value.substring(cursorPos);
          const firstWord = suggestion.split(/\s+/)[0] + ' ';
          const newValue = textBefore + firstWord + textAfter;
          onChange(newValue);
          
          const remainingSuggestion = suggestion.substring(firstWord.length);
          setSuggestion(remainingSuggestion);
          if (!remainingSuggestion) {
            setShowSuggestion(false);
          }
          
          // 커서 위치 업데이트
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
        onChange={(e) => onChange(e.target.value)}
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
          className
        )}
        style={{
          fontFamily: "'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code', monospace",
          fontSize: '14px',
          lineHeight: '1.5',
          minHeight: 'calc(100vh - 200px)',
          tabSize: 2,
          padding: '2rem' // 명시적 padding 설정
        }}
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
              {suggestion.split('\n').map((line, i) => (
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
      
      {/* Cursor-like indicator */}
      {ghostTextEnabled && (
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs bg-gray-800/50 rounded px-2 py-1">
            <div className={cn(
              "w-1.5 h-1.5 rounded-full",
              showSuggestion ? "bg-green-400 animate-pulse" : "bg-gray-600"
            )} />
            <span className="text-gray-400">Ghost Text</span>
          </div>
        </div>
      )}
    </div>
  );
}