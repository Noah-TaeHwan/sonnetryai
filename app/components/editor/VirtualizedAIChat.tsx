import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FixedSizeList as List } from 'react-window';
import { 
  Sparkles, 
  Send, 
  Loader2, 
  RotateCcw, 
  Plus,
  MessageCircle,
  ChevronDown,
  Check,
  MoreVertical,
  Trash2,
  Download,
  RefreshCw,
  X,
  Pause
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { ScrollArea } from "~/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";
import { AIChatService, type ChatContext, type ChatAction, type ChatMessageWithActions } from "~/lib/ai-chat-service";
import type { ChatSession, Character, Location, Document } from "~/lib/database.types";
import { useAuth } from "~/lib/auth-context";

interface VirtualizedAIChatProps {
  projectId: string;
  currentDocument?: Document;
  selectedText?: string;
  activeCharacters?: Character[];
  currentLocation?: Location;
  sceneType?: 'dialogue' | 'action' | 'description' | 'internal' | 'transition';
  previousText?: string;
  enabled?: boolean;
  onInsertText?: (text: string, position?: 'cursor' | 'paragraph_end' | 'new_paragraph') => void;
  onReplaceSelection?: (text: string) => void;
}

interface MessageItemProps {
  index: number;
  style: React.CSSProperties;
  data: {
    messages: ChatMessageWithActions[];
    streamingContent: string;
    isGenerating: boolean;
    onExecuteAction: (action: ChatAction) => void;
  };
}

// Message item component for virtualization
const MessageItem = ({ index, style, data }: MessageItemProps) => {
  const { messages, streamingContent, isGenerating, onExecuteAction } = data;
  const message = messages[index];
  
  if (!message) return null;

  return (
    <div style={style} className="px-3 py-2">
      <div className="space-y-2">
        <div
          className={cn(
            "rounded-lg p-3 text-sm",
            message.role === 'user' 
              ? "bg-purple-500/10 text-white ml-4" 
              : "bg-gray-800/50 text-gray-200 mr-4"
          )}
        >
          <div className="whitespace-pre-wrap">{message.content}</div>
          
          {/* 메타데이터 표시 */}
          {message.metadata && typeof message.metadata === 'object' && message.metadata !== null && (
            <div className="text-xs text-gray-500 mt-2 flex items-center gap-2">
              {(message.metadata as any).tokensUsed && (
                <span>{(message.metadata as any).tokensUsed} tokens</span>
              )}
              {(message.metadata as any).processingTime && (
                <span>{(message.metadata as any).processingTime}ms</span>
              )}
            </div>
          )}
        </div>

        {/* 액션 버튼들 */}
        {message.role === 'assistant' && message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-1 mr-4">
            {message.actions.map((action, actionIndex) => (
              <Button
                key={actionIndex}
                variant="ghost"
                size="sm"
                className="text-xs h-6 px-2 text-gray-400 hover:text-white"
                onClick={() => onExecuteAction(action)}
              >
                {action.type === 'insert_text' && <Download className="w-3 h-3 mr-1" />}
                {action.type === 'replace_selection' && <RefreshCw className="w-3 h-3 mr-1" />}
                {action.type === 'regenerate' && <RotateCcw className="w-3 h-3 mr-1" />}
                {action.type === 'create_character' && <Plus className="w-3 h-3 mr-1" />}
                {action.type === 'add_location' && <Plus className="w-3 h-3 mr-1" />}
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Streaming message component
const StreamingMessage = ({ content, isGenerating }: { content: string; isGenerating: boolean }) => {
  if (!content && !isGenerating) return null;

  return (
    <div className="px-3 py-2">
      <div className="bg-gray-800/50 text-gray-200 mr-4 rounded-lg p-3 text-sm">
        {content && <div className="whitespace-pre-wrap">{content}</div>}
        {isGenerating && (
          <div className="flex items-center gap-2 text-gray-400 text-xs mt-2">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>생성 중...</span>
          </div>
        )}
      </div>
    </div>
  );
};

export function VirtualizedAIChat({ 
  projectId, 
  currentDocument,
  selectedText,
  activeCharacters = [],
  currentLocation,
  sceneType,
  previousText,
  onInsertText,
  onReplaceSelection
}: VirtualizedAIChatProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const listRef = useRef<List>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // 대화 관리 상태
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageWithActions[]>([]);
  const [showSessionList, setShowSessionList] = useState(false);
  
  // 채팅 상태
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [mode, setMode] = useState<'general' | 'writing_help' | 'brainstorming' | 'research'>('general');
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  // 메모리 최적화를 위한 메시지 청킹
  const MESSAGES_PER_CHUNK = 50;
  const [loadedChunks, setLoadedChunks] = useState(1);
  
  const visibleMessages = useMemo(() => {
    const totalToShow = loadedChunks * MESSAGES_PER_CHUNK;
    return messages.slice(-totalToShow);
  }, [messages, loadedChunks]);

  // 가상 스크롤링을 위한 아이템 높이 계산
  const getItemHeight = useCallback((index: number) => {
    const message = visibleMessages[index];
    if (!message) return 80;
    
    // 기본 높이 + 내용 길이에 따른 추가 높이
    const baseHeight = 80;
    const contentLines = Math.ceil(message.content.length / 60); // 대략적인 줄 수 계산
    const contentHeight = contentLines * 20;
    const actionsHeight = message.actions && message.actions.length > 0 ? 40 : 0;
    
    return Math.min(baseHeight + contentHeight + actionsHeight, 400); // 최대 높이 제한
  }, [visibleMessages]);

  // 스트리밍 취소 기능
  const cancelStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
      setStreamingContent("");
    }
  }, []);

  // 입력 대기열 관리
  const processInputQueue = useCallback(async () => {
    if (inputQueue.length === 0 || isGenerating) return;
    
    const nextInput = inputQueue[0];
    setInputQueue(prev => prev.slice(1));
    
    // 실제 메시지 전송 로직 실행
    await sendMessageInternal(nextInput);
  }, [inputQueue, isGenerating]);

  // 메시지 전송 (내부 함수)
  const sendMessageInternal = async (messageContent: string) => {
    if (!messageContent.trim() || isGenerating || !activeSessionId || !user) return;

    setIsGenerating(true);
    setStreamingContent("");

    // AbortController 생성
    abortControllerRef.current = new AbortController();

    try {
      // Save user message
      const userMessage = await AIChatService.saveMessage(
        activeSessionId,
        'user',
        messageContent
      );

      // Add to local state
      setMessages(prev => [...prev, userMessage]);

      // Update session title if it's the first message
      if (messages.length === 0) {
        const title = messageContent.slice(0, 30) + (messageContent.length > 30 ? '...' : '');
        await AIChatService.updateSessionTitle(activeSessionId, title);
        setSessions(prev => prev.map(s => 
          s.id === activeSessionId ? { ...s, title } : s
        ));
      }

      // Build context for AI
      const context: ChatContext = {
        projectId,
        currentDocument,
        selectedText,
        activeCharacters,
        currentLocation,
        sceneType,
        previousText
      };

      // Generate AI response with streaming and cancellation support
      const responseGenerator = await AIChatService.generateResponseWithCancellation(
        messageContent,
        context,
        activeSessionId,
        mode,
        abortControllerRef.current
      );

      let fullContent = '';
      let finalActions: ChatAction[] = [];
      let finalMetadata: any = {};

      for await (const chunk of responseGenerator) {
        // Check if cancelled
        if (abortControllerRef.current?.signal.aborted) {
          break;
        }

        fullContent = chunk.content;
        setStreamingContent(fullContent);

        if (chunk.isComplete) {
          finalActions = chunk.actions || [];
          finalMetadata = chunk.metadata || {};
          break;
        }
      }

      // Only save if not cancelled
      if (!abortControllerRef.current?.signal.aborted) {
        // Save AI message
        const aiMessage = await AIChatService.saveMessage(
          activeSessionId,
          'assistant',
          fullContent,
          context,
          finalActions,
          finalMetadata
        );

        // Add to local state with actions
        setMessages(prev => [...prev, aiMessage]);

        // Track usage
        if (finalMetadata.tokensUsed) {
          const cost = (finalMetadata.tokensUsed / 1000000) * 3; // $3 per million tokens
          await AIChatService.trackUsage(user.id, finalMetadata.tokensUsed, cost, 'ai_chat');
        }
      }

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Handle cancellation gracefully
        console.log('Message generation cancelled by user');
      } else {
        console.error('Failed to send message:', error);
        // Show error message
        const errorMessage = await AIChatService.saveMessage(
          activeSessionId,
          'assistant',
          '죄송합니다. 응답을 생성하는 중 오류가 발생했습니다. 다시 시도해 주세요.',
          {},
          [],
          { error: true }
        );
        setMessages(prev => [...prev, errorMessage]);
      }
    } finally {
      setIsGenerating(false);
      setStreamingContent("");
      abortControllerRef.current = null;
    }
  };

  // 메시지 전송 (공개 함수)
  const sendMessage = useCallback(async () => {
    if (!input.trim()) return;
    
    const messageContent = input;
    setInput("");
    
    if (isGenerating) {
      // 생성 중이면 대기열에 추가
      setInputQueue(prev => [...prev, messageContent]);
    } else {
      await sendMessageInternal(messageContent);
    }
  }, [input, isGenerating, sendMessageInternal]);

  // 새 세션 시작
  const startNewSession = async () => {
    if (!user) return;

    setIsTransitioning(true);
    try {
      const newSession = await AIChatService.createChatSession(
        projectId,
        user.id,
        mode,
        t("editor.aiChat.newConversation")
      );
      
      setSessions(prev => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setMessages([]);
      setLoadedChunks(1); // Reset chunk loading
      setShowSessionList(false);
    } catch (error) {
      console.error('Failed to create new session:', error);
    } finally {
      setIsTransitioning(false);
    }
  };

  // 세션 삭제
  const deleteSession = async (sessionId: string) => {
    if (sessions.length === 1) return; // 최소 1개는 유지
    
    try {
      await AIChatService.deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      
      // 삭제한 세션이 활성 세션이었다면 첫 번째 세션으로 전환
      if (sessionId === activeSessionId) {
        const remaining = sessions.filter(s => s.id !== sessionId);
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
          await loadMessages(remaining[0].id);
        } else {
          setActiveSessionId(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  // 세션 메시지 지우기
  const clearSession = async () => {
    if (!activeSessionId) return;

    try {
      await AIChatService.clearSession(activeSessionId);
      setMessages([]);
      setLoadedChunks(1);
    } catch (error) {
      console.error('Failed to clear session:', error);
    }
  };

  // 메시지 로드 (lazy loading 지원)
  const loadMessages = async (sessionId: string, loadMore = false) => {
    try {
      const sessionMessages = await AIChatService.getChatMessages(sessionId);
      setMessages(sessionMessages);
      
      if (!loadMore) {
        setLoadedChunks(1);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
      setMessages([]);
    }
  };

  // 더 많은 메시지 로드
  const loadMoreMessages = useCallback(() => {
    if (visibleMessages.length < messages.length) {
      setLoadedChunks(prev => prev + 1);
    }
  }, [visibleMessages.length, messages.length]);

  // 세션 전환
  const switchSession = async (sessionId: string) => {
    setIsTransitioning(true);
    try {
      setActiveSessionId(sessionId);
      setShowSessionList(false);
      await loadMessages(sessionId);
    } finally {
      setIsTransitioning(false);
    }
  };

  // 액션 실행
  const executeAction = async (action: ChatAction) => {
    try {
      switch (action.type) {
        case 'insert_text':
          if (onInsertText) {
            onInsertText(action.payload.text, action.insertPosition);
          }
          break;
        
        case 'replace_selection':
          if (onReplaceSelection) {
            onReplaceSelection(action.payload.newText);
          }
          break;
        
        case 'regenerate':
          // Regenerate the last AI response
          if (messages.length > 0) {
            const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
            if (lastUserMessage) {
              setInput(lastUserMessage.content);
              // Remove the last AI response
              setMessages(prev => prev.slice(0, -1));
            }
          }
          break;
        
        case 'create_character':
          // This would integrate with character management system
          console.log('Create characters:', action.payload.characters);
          break;
        
        case 'add_location':
          // This would integrate with location management system
          console.log('Add locations:', action.payload.locations);
          break;
      }
    } catch (error) {
      console.error('Failed to execute action:', error);
    }
  };

  // 빠른 작업
  const handleQuickAction = (action: string) => {
    const prompts: Record<string, string> = {
      continue: "이어서 작성해줘",
      improve: selectedText ? `다음 텍스트를 개선해줘: "${selectedText}"` : "이 부분을 개선해줘",
      brainstorm: "아이디어를 브레인스토밍해줘"
    };
    
    setInput(prompts[action] || '');
  };

  // 초기화
  useEffect(() => {
    const initializeSessions = async () => {
      if (!user) return;

      try {
        const projectSessions = await AIChatService.getChatSessions(projectId);
        setSessions(projectSessions);

        if (projectSessions.length > 0) {
          const firstSession = projectSessions[0];
          setActiveSessionId(firstSession.id);
          await loadMessages(firstSession.id);
        } else {
          // Create initial session
          await startNewSession();
        }
      } catch (error) {
        console.error('Failed to initialize sessions:', error);
      }
    };

    initializeSessions();
  }, [projectId, user]);

  // 입력 대기열 처리
  useEffect(() => {
    processInputQueue();
  }, [processInputQueue]);

  // 스크롤을 하단으로 이동
  useEffect(() => {
    if (listRef.current && (messages.length > 0 || streamingContent)) {
      const totalItems = visibleMessages.length + (streamingContent ? 1 : 0);
      listRef.current.scrollToItem(totalItems - 1, 'end');
    }
  }, [visibleMessages.length, streamingContent]);

  // 컴포넌트 언마운트 시 스트리밍 취소
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // 가상화된 리스트 데이터
  const listData = useMemo(() => ({
    messages: visibleMessages,
    streamingContent,
    isGenerating,
    onExecuteAction: executeAction
  }), [visibleMessages, streamingContent, isGenerating, executeAction]);

  return (
    <div className="h-full flex flex-col" ref={containerRef}>
      {/* 채팅 헤더 */}
      <div className="border-b border-white/[0.08] p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-medium text-sm flex items-center gap-2 text-white">
            <Sparkles className="w-4 h-4 text-purple-400" />
            {t("editor.aiChatTitle")}
          </h3>
          <div className="flex items-center gap-1">
            {isGenerating && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-red-400 hover:text-red-300"
                onClick={cancelStreaming}
                title="스트리밍 취소"
              >
                <X className="w-3 h-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={startNewSession}
              disabled={isTransitioning}
            >
              <Plus className="w-3 h-3" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 text-gray-400 hover:text-white"
                >
                  <MoreVertical className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={clearSession}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {t("editor.aiChat.clearConversation")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => activeSessionId && deleteSession(activeSessionId)}
                  className="text-red-400"
                  disabled={sessions.length === 1}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t("editor.aiChat.deleteConversation")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        {/* 모드 선택기 */}
        <div className="flex gap-1 mb-2">
          {[
            { key: 'general' as const, label: '일반' },
            { key: 'writing_help' as const, label: '글쓰기' },
            { key: 'brainstorming' as const, label: '아이디어' },
            { key: 'research' as const, label: '연구' }
          ].map(({ key, label }) => (
            <Button
              key={key}
              variant={mode === key ? "default" : "ghost"}
              size="sm"
              className={cn(
                "text-xs h-6 px-2",
                mode === key && "bg-purple-500/20 text-purple-300"
              )}
              onClick={() => setMode(key)}
              disabled={isGenerating}
            >
              {label}
            </Button>
          ))}
        </div>
        
        {/* 세션 선택기 */}
        {activeSession && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between text-xs h-7 px-2"
            onClick={() => setShowSessionList(!showSessionList)}
            disabled={isTransitioning}
          >
            <span className="truncate">{activeSession.title}</span>
            <ChevronDown className={cn(
              "w-3 h-3 transition-transform",
              showSessionList && "rotate-180"
            )} />
          </Button>
        )}
      </div>

      {/* 세션 목록 */}
      {showSessionList && (
        <div className="border-b border-white/[0.08] max-h-48 scrollbar-invisible">
          {sessions.map(session => (
            <button
              key={session.id}
              className={cn(
                "w-full text-left px-3 py-2 hover:bg-gray-800/50 transition-colors flex items-center justify-between group",
                session.id === activeSessionId && "bg-purple-500/10"
              )}
              onClick={() => switchSession(session.id)}
              disabled={isTransitioning}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageCircle className="w-3 h-3 text-gray-400 flex-shrink-0" />
                <span className="text-sm truncate">{session.title}</span>
                {session.id === activeSessionId && (
                  <Check className="w-3 h-3 text-purple-400 flex-shrink-0" />
                )}
              </div>
              <span className="text-xs text-gray-500 capitalize">
                {session.mode}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 메시지 영역 - 가상화된 리스트 */}
      <div className="flex-1 relative">
        {isTransitioning ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>세션 전환 중...</span>
            </div>
          </div>
        ) : visibleMessages.length === 0 && !streamingContent ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center py-8">
              <p className="text-sm text-gray-400 mb-4">
                {t("editor.aiChatEmpty")}
              </p>
              <div className="space-y-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={() => handleQuickAction("help")}
                >
                  {t("editor.aiChatHelp")}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 더 많은 메시지 로드 버튼 */}
            {visibleMessages.length < messages.length && (
              <div className="absolute top-0 left-0 right-0 z-10 p-2 bg-gradient-to-b from-gray-900 to-transparent">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  onClick={loadMoreMessages}
                >
                  이전 메시지 {messages.length - visibleMessages.length}개 더 보기
                </Button>
              </div>
            )}
            
            {/* 가상화된 메시지 리스트 */}
            <List
              ref={listRef}
              height={containerRef.current?.clientHeight ? containerRef.current.clientHeight - 200 : 400}
              itemCount={visibleMessages.length + (streamingContent ? 1 : 0)}
              itemSize={getItemHeight}
              itemData={listData}
              overscanCount={5}
            >
              {({ index, style, data }) => {
                if (index < visibleMessages.length) {
                  return <MessageItem index={index} style={style} data={data} />;
                } else {
                  // 스트리밍 메시지
                  return (
                    <div style={style}>
                      <StreamingMessage content={streamingContent} isGenerating={isGenerating} />
                    </div>
                  );
                }
              }}
            </List>
          </>
        )}
      </div>

      {/* 입력 대기열 표시 */}
      {inputQueue.length > 0 && (
        <div className="border-t border-white/[0.08] px-3 py-1 bg-yellow-500/10">
          <div className="flex items-center gap-2 text-xs text-yellow-400">
            <Pause className="w-3 h-3" />
            <span>대기 중인 메시지 {inputQueue.length}개</span>
          </div>
        </div>
      )}

      {/* 빠른 프롬프트 */}
      <div className="border-t border-white/[0.08] p-2">
        <div className="flex gap-1 mb-2">
          {['continue', 'improve', 'brainstorm'].map(action => (
            <Button
              key={action}
              variant="ghost"
              size="sm"
              className="text-xs h-7 px-2"
              onClick={() => handleQuickAction(action)}
              disabled={isGenerating || isTransitioning}
            >
              {t(`editor.quickActions.${action}`)}
            </Button>
          ))}
        </div>

        {/* 컨텍스트 표시 */}
        {(selectedText || activeCharacters.length > 0 || currentLocation) && (
          <div className="mb-2 p-2 bg-gray-800/30 rounded text-xs text-gray-400">
            {selectedText && (
              <div className="mb-1">
                <span className="text-purple-400">선택된 텍스트:</span> "{selectedText.slice(0, 50)}{selectedText.length > 50 ? '...' : ''}"
              </div>
            )}
            {activeCharacters.length > 0 && (
              <div className="mb-1">
                <span className="text-blue-400">활성 캐릭터:</span> {activeCharacters.map(c => c.name).join(', ')}
              </div>
            )}
            {currentLocation && (
              <div>
                <span className="text-green-400">현재 장소:</span> {currentLocation.name}
              </div>
            )}
          </div>
        )}

        {/* 입력 영역 */}
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={t("editor.askAI")}
            className="flex-1 bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500"
            disabled={!activeSessionId || isTransitioning}
          />
          <Button
            size="sm"
            onClick={sendMessage}
            disabled={!input.trim() || !activeSessionId || isTransitioning}
            className="btn-premium px-3"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}