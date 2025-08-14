import { useState, useRef, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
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
  Zap,
  Users,
  MapPin,
  Undo2,
  Settings,
  Search,
  FileDown,
  Tag,
  Bookmark,
  Archive,
  Wifi,
  Accessibility,
  HelpCircle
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
import { VirtualizedAIChat } from "./VirtualizedAIChat";
import { chatMemoryManager, ChatPerformanceMonitor } from "~/lib/chat-memory-manager";
import { chatSessionManager } from "~/lib/chat-session-manager";
import { useSmartActionUI } from "~/hooks/useSmartActionUI";
import { AIQualitySettings } from "./AIQualitySettings";
import { AIResponseFeedback, FeedbackSummary } from "./AIResponseFeedback";
import { AIResponseQualityManager, type ResponseQualitySettings } from "~/lib/ai-response-quality-manager";
import { ChatSearch } from "./ChatSearch";
import { ChatSessionManager } from "./ChatSessionManager";
import { ChatExportManager } from "./ChatExportManager";
import { ChatSyncStatus, ChatSyncIndicator } from "./ChatSyncStatus";
import { ChatManagementService, type ChatExportOptions } from "~/lib/chat-management-service";
import { useChatRealtimeSync } from "~/hooks/useChatRealtimeSync";
import { useAccessibility } from "~/hooks/useAccessibility";
import AccessibilitySettings from "~/components/ui/accessibility-settings";
import KeyboardShortcutsHelp from "~/components/ui/keyboard-shortcuts-help";

interface AIChatProps {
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
  onCharactersUpdated?: (characters: Character[]) => void;
  onLocationsUpdated?: (locations: Location[]) => void;
}

export function AIChat({ 
  projectId, 
  currentDocument,
  selectedText,
  activeCharacters = [],
  enabled = true,
  currentLocation,
  sceneType,
  previousText,
  onInsertText,
  onReplaceSelection,
  onCharactersUpdated,
  onLocationsUpdated
}: AIChatProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // 대화 관리 상태
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageWithActions[]>([]);
  const [showSessionList, setShowSessionList] = useState(false);
  
  // 새로운 관리 기능 상태
  const [showSearch, setShowSearch] = useState(false);
  const [showExportManager, setShowExportManager] = useState(false);
  const [showSyncStatus, setShowSyncStatus] = useState(false);
  
  // 채팅 상태
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [mode, setMode] = useState<'general' | 'writing_help' | 'brainstorming' | 'research'>('general');
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  
  // 품질 설정 상태
  const [qualitySettings, setQualitySettings] = useState<ResponseQualitySettings>(
    AIResponseQualityManager.getDefaultSettings()
  );

  // 접근성 상태
  const [showAccessibilitySettings, setShowAccessibilitySettings] = useState(false);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
  // 접근성 훅
  const { 
    settings: accessibilitySettings, 
    registerShortcut, 
    unregisterShortcut, 
    getAriaAttributes, 
    announce,
    helpVisible,
    toggleHelp
  } = useAccessibility();

  // Real-time synchronization
  const realtimeSync = useChatRealtimeSync({
    sessionId: activeSessionId || '',
    userId: user?.id || '',
    onMessageAdded: (message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
    },
    onMessageUpdated: (message) => {
      setMessages(prev => prev.map(m => m.id === message.id ? message : m));
    },
    onMessageDeleted: (messageId) => {
      setMessages(prev => prev.filter(m => m.id !== messageId));
    },
    onSessionUpdated: (session) => {
      setSessions(prev => prev.map(s => s.id === session.id ? session : s));
    },
    onUserJoined: (userId) => {
      console.log(`User ${userId} joined the chat`);
    },
    onUserLeft: (userId) => {
      console.log(`User ${userId} left the chat`);
    },
    onTypingStart: (userId) => {
      console.log(`User ${userId} started typing`);
    },
    onTypingStop: (userId) => {
      console.log(`User ${userId} stopped typing`);
    },
    onConflictResolved: (message) => {
      console.log('Conflict resolved for message:', message.id);
      // Show a toast notification about conflict resolution
    },
    enableTypingIndicator: true,
    typingDebounceMs: 1000
  });

  // Performance optimization - use virtualized chat for large message counts
  const shouldUseVirtualization = useMemo(() => {
    return messages.length > 50 || chatMemoryManager.getTotalMemoryUsage() > 30;
  }, [messages.length]);

  // Load user quality settings
  useEffect(() => {
    if (user?.id) {
      AIChatService.getQualitySettings(user.id).then(setQualitySettings);
    }
  }, [user?.id]);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  // UI 업데이트 훅 with notification support
  const { refreshCharacters, refreshLocations, processUIUpdates } = useSmartActionUI(projectId, {
    onCharactersUpdated,
    onLocationsUpdated,
    onNotification: (notification) => {
      // Handle notifications (could integrate with a toast system)
      console.log('Notification:', notification);
    }
  });

  // 스트리밍 취소 기능
  const cancelStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
      setStreamingContent("");
    }
  };

  // 메시지 전송 (내부 함수)
  const sendMessageInternal = async (messageContent: string) => {
    if (!messageContent.trim() || isGenerating || !activeSessionId || !user) return;

    setIsGenerating(true);
    setStreamingContent("");

    // AbortController 생성
    abortControllerRef.current = new AbortController();

    try {
      // Use real-time sync service to send message
      const userMessage = await realtimeSync.sendMessage(
        'user',
        messageContent
      );

      // Message will be added via real-time event, but add locally for immediate feedback
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === userMessage.id)) return prev;
        return [...prev, userMessage];
      });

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
        abortControllerRef.current,
        user.id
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
        // Use real-time sync service to send AI message
        const aiMessage = await realtimeSync.sendMessage(
          'assistant',
          fullContent,
          context,
          finalActions,
          finalMetadata
        );

        // Message will be added via real-time event, but add locally for immediate feedback
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => m.id === aiMessage.id)) return prev;
          return [...prev, aiMessage];
        });
        
        // Add to memory manager
        chatMemoryManager.addMessage(activeSessionId, aiMessage);
      }

      // Track usage
      if (finalMetadata.tokensUsed) {
        const cost = (finalMetadata.tokensUsed / 1000000) * 3; // $3 per million tokens
        await AIChatService.trackUsage(user.id, finalMetadata.tokensUsed, cost, 'ai_chat');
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
        chatMemoryManager.addMessage(activeSessionId, errorMessage);
      }
    } finally {
      setIsGenerating(false);
      setStreamingContent("");
      abortControllerRef.current = null;
    }
  };

  // 메시지 전송 (공개 함수)
  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const messageContent = input;
    setInput("");
    
    // Handle typing indicator
    realtimeSync.stopTyping();
    
    if (isGenerating) {
      // 생성 중이면 대기열에 추가
      setInputQueue(prev => [...prev, messageContent]);
    } else {
      await sendMessageInternal(messageContent);
    }
  };

  // 새 세션 시작
  const startNewSession = async () => {
    if (!user) return;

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
      setShowSessionList(false);
    } catch (error) {
      console.error('Failed to create new session:', error);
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
          loadMessages(remaining[0].id);
        } else {
          setActiveSessionId(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  // 세션 업데이트 핸들러
  const handleSessionUpdated = (updatedSession: ChatSession) => {
    setSessions(prev => prev.map(s => 
      s.id === updatedSession.id ? updatedSession : s
    ));
  };

  // 세션 삭제 핸들러
  const handleSessionDeleted = (sessionId: string) => {
    deleteSession(sessionId);
  };

  // 내보내기 요청 핸들러
  const handleExportRequested = async (sessionId: string, options: ChatExportOptions) => {
    if (!user) return;
    
    try {
      await ChatManagementService.exportChatSession(sessionId, user.id, options);
      // 내보내기 관리자를 열어서 진행 상황을 보여줌
      setShowExportManager(true);
    } catch (error) {
      console.error('Failed to start export:', error);
    }
  };

  // 검색에서 세션 선택 핸들러
  const handleSearchSessionSelect = (sessionId: string) => {
    switchSession(sessionId);
    setShowSearch(false);
  };

  // 세션 메시지 지우기
  const clearSession = async () => {
    if (!activeSessionId) return;

    try {
      await AIChatService.clearSession(activeSessionId);
      setMessages([]);
    } catch (error) {
      console.error('Failed to clear session:', error);
    }
  };

  // 입력 대기열 처리
  const processInputQueue = async () => {
    if (inputQueue.length === 0 || isGenerating) return;
    
    const nextInput = inputQueue[0];
    setInputQueue(prev => prev.slice(1));
    
    await sendMessageInternal(nextInput);
  };

  // 메시지 로드
  const loadMessages = async (sessionId: string) => {
    const startTime = performance.now();
    
    try {
      const sessionMessages = await AIChatService.getChatMessages(sessionId);
      
      // Use memory manager for large message sets
      if (sessionMessages.length > 50) {
        const loadedMessages = await chatMemoryManager.loadMessages(sessionId, sessionMessages, 1);
        setMessages(loadedMessages);
      } else {
        setMessages(sessionMessages);
      }
      
      // Record performance metrics
      const loadTime = performance.now() - startTime;
      ChatPerformanceMonitor.recordRenderTime(loadTime);
      ChatPerformanceMonitor.recordMessageCount(sessionMessages.length);
      ChatPerformanceMonitor.recordMemoryUsage(chatMemoryManager.getTotalMemoryUsage());
      
    } catch (error) {
      console.error('Failed to load messages:', error);
      setMessages([]);
    }
  };

  // 세션 전환
  const switchSession = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    setShowSessionList(false);
    await loadMessages(sessionId);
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
          if (activeSessionId && user) {
            const { SmartActionSystem } = await import('~/lib/smart-action-system');
            
            // Register UI update callback for this session
            SmartActionSystem.registerUIUpdateCallback(activeSessionId, processUIUpdates);
            
            const result = await SmartActionSystem.executeAction(
              activeSessionId,
              projectId,
              'create_character',
              action.payload,
              user.id
            );
            
            if (result.success) {
              // UI updates are handled automatically by the smart action system
              // Show success message with undo option
              const successMessage = await AIChatService.saveMessage(
                activeSessionId,
                'assistant',
                `✅ 캐릭터 ${result.data.count}개가 성공적으로 생성되었습니다: ${result.data.characters.map((c: any) => c.name).join(', ')}`,
                {},
                [{
                  type: 'undo_action',
                  label: '실행 취소',
                  description: '방금 생성한 캐릭터들을 삭제합니다',
                  payload: { actionType: 'create_character' }
                }],
                { 
                  actionResult: true, 
                  executionTime: result.data.executionTime,
                  actionId: result.data.actionId
                }
              );
              setMessages(prev => [...prev, successMessage]);
            } else {
              // Show error message
              const errorMessage = await AIChatService.saveMessage(
                activeSessionId,
                'assistant',
                `❌ 캐릭터 생성 실패: ${result.error}`,
                {},
                [],
                { actionResult: true, error: true }
              );
              setMessages(prev => [...prev, errorMessage]);
            }
          }
          break;
        
        case 'add_location':
          if (activeSessionId && user) {
            const { SmartActionSystem } = await import('~/lib/smart-action-system');
            
            // Register UI update callback for this session
            SmartActionSystem.registerUIUpdateCallback(activeSessionId, processUIUpdates);
            
            const result = await SmartActionSystem.executeAction(
              activeSessionId,
              projectId,
              'add_location',
              action.payload,
              user.id
            );
            
            if (result.success) {
              // UI updates are handled automatically by the smart action system
              // Show success message with undo option
              const successMessage = await AIChatService.saveMessage(
                activeSessionId,
                'assistant',
                `✅ 장소 ${result.data.count}개가 성공적으로 추가되었습니다: ${result.data.locations.map((l: any) => l.name).join(', ')}`,
                {},
                [{
                  type: 'undo_action',
                  label: '실행 취소',
                  description: '방금 추가한 장소들을 삭제합니다',
                  payload: { actionType: 'add_location' }
                }],
                { 
                  actionResult: true, 
                  executionTime: result.data.executionTime,
                  actionId: result.data.actionId
                }
              );
              setMessages(prev => [...prev, successMessage]);
            } else {
              // Show error message
              const errorMessage = await AIChatService.saveMessage(
                activeSessionId,
                'assistant',
                `❌ 장소 추가 실패: ${result.error}`,
                {},
                [],
                { actionResult: true, error: true }
              );
              setMessages(prev => [...prev, errorMessage]);
            }
          }
          break;

        case 'undo_action':
          if (activeSessionId && user) {
            const { SmartActionSystem } = await import('~/lib/smart-action-system');
            
            // Register UI update callback for this session
            SmartActionSystem.registerUIUpdateCallback(activeSessionId, processUIUpdates);
            
            const result = await SmartActionSystem.undoLastAction(activeSessionId, user.id);
            
            if (result.success) {
              // UI updates are handled automatically by the smart action system
              // Show undo success message
              const undoMessage = await AIChatService.saveMessage(
                activeSessionId,
                'assistant',
                `↩️ 작업이 성공적으로 취소되었습니다.`,
                {},
                [],
                { 
                  actionResult: true, 
                  undo: true,
                  undoneActionId: result.data.actionId
                }
              );
              setMessages(prev => [...prev, undoMessage]);
            } else {
              // Show undo error message
              const errorMessage = await AIChatService.saveMessage(
                activeSessionId,
                'assistant',
                `❌ 작업 취소 실패: ${result.error}`,
                {},
                [],
                { actionResult: true, error: true }
              );
              setMessages(prev => [...prev, errorMessage]);
            }
          }
          break;
      }
    } catch (error) {
      console.error('Failed to execute action:', error);
      
      // Show generic error message
      if (activeSessionId) {
        const errorMessage = await AIChatService.saveMessage(
          activeSessionId,
          'assistant',
          `❌ 작업 실행 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`,
          {},
          [],
          { actionResult: true, error: true }
        );
        setMessages(prev => [...prev, errorMessage]);
      }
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
  }, [inputQueue, isGenerating]);

  // 스크롤 하단으로 이동
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        const scrollStart = performance.now();
        scrollElement.scrollTop = scrollElement.scrollHeight;
        const scrollTime = performance.now() - scrollStart;
        ChatPerformanceMonitor.recordScrollTime(scrollTime);
      }
    }
  }, [messages, streamingContent]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      // Clear session from memory manager if needed
      if (activeSessionId) {
        const memoryUsage = chatMemoryManager.getTotalMemoryUsage();
        if (memoryUsage > 100) { // If using more than 100MB
          chatMemoryManager.clearSession(activeSessionId);
        }
        
        // Unregister smart action UI callback
        import('~/lib/smart-action-system').then(({ SmartActionSystem }) => {
          SmartActionSystem.unregisterUIUpdateCallback(activeSessionId);
        });
      }
    };
  }, [activeSessionId]);

  // 키보드 단축키 등록
  useEffect(() => {
    // 메시지 전송 (Ctrl+Enter)
    registerShortcut({
      key: 'Enter',
      ctrlKey: true,
      description: t('shortcuts.sendMessage', '메시지 전송'),
      action: () => {
        if (input.trim() && !isGenerating) {
          sendMessage();
        }
      },
      category: 'chat'
    });

    // 입력창 포커스 (Ctrl+I)
    registerShortcut({
      key: 'i',
      ctrlKey: true,
      description: t('shortcuts.focusInput', '입력창 포커스'),
      action: () => {
        inputRef.current?.focus();
        announce(t('accessibility.inputFocused', '입력창에 포커스되었습니다.'));
      },
      category: 'chat'
    });

    // 채팅 지우기 (Ctrl+Shift+C)
    registerShortcut({
      key: 'c',
      ctrlKey: true,
      shiftKey: true,
      description: t('shortcuts.clearChat', '채팅 지우기'),
      action: () => {
        if (activeSessionId && messages.length > 0) {
          clearChat();
          announce(t('accessibility.chatCleared', '채팅이 지워졌습니다.'));
        }
      },
      category: 'chat'
    });

    // 접근성 설정 (Ctrl+Alt+A)
    registerShortcut({
      key: 'a',
      ctrlKey: true,
      altKey: true,
      description: t('shortcuts.accessibilitySettings', '접근성 설정'),
      action: () => {
        setShowAccessibilitySettings(true);
        announce(t('accessibility.settingsOpened', '접근성 설정이 열렸습니다.'));
      },
      category: 'general'
    });

    // 스트리밍 취소 (Escape)
    registerShortcut({
      key: 'Escape',
      description: t('shortcuts.cancelStreaming', '응답 생성 취소'),
      action: () => {
        if (isGenerating) {
          cancelStreaming();
          announce(t('accessibility.streamingCancelled', '응답 생성이 취소되었습니다.'));
        }
      },
      category: 'chat'
    });

    return () => {
      // 컴포넌트 언마운트 시 단축키 해제
      unregisterShortcut('Enter', { ctrlKey: true });
      unregisterShortcut('i', { ctrlKey: true });
      unregisterShortcut('c', { ctrlKey: true, shiftKey: true });
      unregisterShortcut('a', { ctrlKey: true, altKey: true });
      unregisterShortcut('Escape');
    };
  }, [input, isGenerating, activeSessionId, messages.length, registerShortcut, unregisterShortcut, announce, t]);

  // Show disabled state if AI chat is disabled
  if (!enabled) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="p-4 bg-gray-800/50 rounded-full mb-4">
          <MessageCircle className="w-8 h-8 text-gray-500" />
        </div>
        <h3 className="text-lg font-medium text-gray-300 mb-2">
          {t('editor.aiChatDisabled')}
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          {t('editor.aiChatDisabledDesc')}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            // Navigate to settings
            window.location.href = '/settings';
          }}
          className="border-gray-600 text-gray-400 hover:text-white hover:border-gray-500"
        >
          <Settings className="w-4 h-4 mr-2" />
          {t('common.settings')}
        </Button>
      </div>
    );
  }

  // Use virtualized chat for better performance with large message counts
  if (shouldUseVirtualization) {
    return (
      <VirtualizedAIChat
        projectId={projectId}
        currentDocument={currentDocument}
        selectedText={selectedText}
        activeCharacters={activeCharacters}
        currentLocation={currentLocation}
        sceneType={sceneType}
        previousText={previousText}
        enabled={enabled}
        onInsertText={onInsertText}
        onReplaceSelection={onReplaceSelection}
      />
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* 채팅 헤더 */}
      <div className="border-b border-white/[0.08] p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-medium text-sm flex items-center gap-2 text-white">
            <Sparkles className="w-4 h-4 text-purple-400" />
            {t("editor.aiChatTitle")}
            {shouldUseVirtualization && (
              <Zap className="w-3 h-3 text-yellow-400" title="고성능 모드" />
            )}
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
              onClick={() => setShowSearch(true)}
              title="대화 검색"
            >
              <Search className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={() => setShowExportManager(true)}
              title="내보내기 관리"
            >
              <FileDown className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={() => setShowSyncStatus(!showSyncStatus)}
              title="동기화 상태"
            >
              <Wifi className="w-3 h-3" />
            </Button>
            <AIQualitySettings 
              onSettingsChange={setQualitySettings}
            />
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={startNewSession}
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
                <DropdownMenuItem onClick={() => setShowAccessibilitySettings(true)}>
                  <Accessibility className="w-4 h-4 mr-2" />
                  {t("accessibility.settings.title", "접근성 설정")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowKeyboardHelp(true)}>
                  <HelpCircle className="w-4 h-4 mr-2" />
                  {t("shortcuts.title", "키보드 단축키")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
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
            >
              {label}
            </Button>
          ))}
        </div>
        
        {/* 세션 선택기 */}
        {activeSession && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 justify-between text-xs h-7 px-2"
              onClick={() => setShowSessionList(!showSessionList)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate">{activeSession.title}</span>
                {activeSession.is_bookmarked && (
                  <Bookmark className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                )}
                {activeSession.is_archived && (
                  <Archive className="w-3 h-3 text-gray-400 flex-shrink-0" />
                )}
              </div>
              <ChevronDown className={cn(
                "w-3 h-3 transition-transform flex-shrink-0",
                showSessionList && "rotate-180"
              )} />
            </Button>
            
            {/* 세션 관리 버튼 */}
            {user && (
              <ChatSessionManager
                session={activeSession}
                projectId={projectId}
                userId={user.id}
                onSessionUpdated={handleSessionUpdated}
                onSessionDeleted={handleSessionDeleted}
                onExportRequested={handleExportRequested}
              />
            )}
          </div>
        )}
      </div>

      {/* 동기화 상태 */}
      {showSyncStatus && (
        <div className="border-b border-white/[0.08] p-3">
          <ChatSyncStatus
            syncState={realtimeSync}
            onForceSyncOfflineMessages={realtimeSync.forceSyncOfflineMessages}
            onClearOfflineMessages={realtimeSync.clearOfflineMessages}
          />
        </div>
      )}

      {/* 세션 목록 */}
      {showSessionList && (
        <div className="border-b border-white/[0.08] max-h-48 overflow-y-auto">
          {sessions.map(session => (
            <div key={session.id} className="border-b border-gray-800/30 last:border-b-0">
              <button
                className={cn(
                  "w-full text-left px-3 py-2 hover:bg-gray-800/50 transition-colors flex items-center justify-between group",
                  session.id === activeSessionId && "bg-purple-500/10"
                )}
                onClick={() => switchSession(session.id)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageCircle className="w-3 h-3 text-gray-400 flex-shrink-0" />
                  <span className="text-sm truncate">{session.title}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {session.is_bookmarked && (
                      <Bookmark className="w-3 h-3 text-yellow-400" />
                    )}
                    {session.is_archived && (
                      <Archive className="w-3 h-3 text-gray-400" />
                    )}
                    {session.id === activeSessionId && (
                      <Check className="w-3 h-3 text-purple-400" />
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="capitalize">{session.mode}</span>
                  {session.category && (
                    <>
                      <span>•</span>
                      <span>{session.category}</span>
                    </>
                  )}
                  {session.tags && session.tags.length > 0 && (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <Tag className="w-2 h-2" />
                        <span>{session.tags.length}</span>
                      </div>
                    </>
                  )}
                </div>
              </button>
              {session.id === activeSessionId && (
                <div className="px-3 pb-2">
                  <FeedbackSummary sessionId={session.id} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 메시지 영역 */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 p-3">
        <div className="space-y-3">
          {messages.length === 0 ? (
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
          ) : (
            messages.map((message, index) => (
              <div key={message.id} className="space-y-2">
                <div
                  className={cn(
                    "rounded-lg p-3 text-sm accessibility-font-size",
                    message.role === 'user' 
                      ? "bg-purple-500/10 text-white ml-4" 
                      : "bg-gray-800/50 text-gray-200 mr-4",
                    accessibilitySettings.highContrast && "high-contrast-message"
                  )}
                  {...getAriaAttributes(
                    'article',
                    `${message.role === 'user' ? t('accessibility.userMessage', '사용자 메시지') : t('accessibility.aiMessage', 'AI 응답')} ${index + 1}`,
                    `message-${message.id}-meta`
                  )}
                  aria-posinset={index + 1}
                  aria-setsize={messages.length}
                  tabIndex={0}
                >
                  {/* Screen reader announcement for new messages */}
                  {message.role === 'assistant' && (
                    <div className="sr-only" aria-live="polite">
                      {t('accessibility.newAiResponse', 'AI가 새로운 응답을 보냈습니다.')}
                    </div>
                  )}
                  
                  <div className="whitespace-pre-wrap" aria-label={
                    message.role === 'user' 
                      ? t('accessibility.messageContent.user', '사용자가 보낸 메시지 내용')
                      : t('accessibility.messageContent.ai', 'AI가 보낸 응답 내용')
                  }>
                    {message.content}
                  </div>
                  
                  {/* 메타데이터 표시 */}
                  {message.metadata && typeof message.metadata === 'object' && message.metadata !== null && (
                    <div 
                      id={`message-${message.id}-meta`}
                      className="text-xs text-gray-500 mt-2 flex items-center gap-2"
                      aria-label={t('accessibility.messageMetadata', '메시지 메타데이터')}
                    >
                      {(message.metadata as any).tokensUsed && (
                        <span aria-label={t('accessibility.tokensUsed', '사용된 토큰 수')}>
                          {(message.metadata as any).tokensUsed} tokens
                        </span>
                      )}
                      {(message.metadata as any).processingTime && (
                        <span aria-label={t('accessibility.processingTime', '처리 시간')}>
                          {(message.metadata as any).processingTime}ms
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 액션 버튼들 */}
                {message.role === 'assistant' && message.actions && message.actions.length > 0 && (
                  <div 
                    className="flex flex-wrap gap-1 mr-4"
                    role="toolbar"
                    aria-label={t('accessibility.messageActions', '메시지 액션')}
                  >
                    {message.actions.map((action, actionIndex) => (
                      <Button
                        key={actionIndex}
                        variant="ghost"
                        size="sm"
                        className="text-xs h-6 px-2 text-gray-400 hover:text-white"
                        onClick={() => {
                          executeAction(action);
                          announce(t('accessibility.actionExecuted', `${action.label} 액션이 실행되었습니다.`));
                        }}
                        {...getAriaAttributes(
                          'button',
                          `${action.label} - ${action.description || ''}`,
                          `action-${message.id}-${actionIndex}-help`
                        )}
                      >
                        {action.type === 'insert_text' && <Download className="w-3 h-3 mr-1" aria-hidden="true" />}
                        {action.type === 'replace_selection' && <RefreshCw className="w-3 h-3 mr-1" aria-hidden="true" />}
                        {action.type === 'regenerate' && <RotateCcw className="w-3 h-3 mr-1" aria-hidden="true" />}
                        {action.type === 'create_character' && <Users className="w-3 h-3 mr-1" aria-hidden="true" />}
                        {action.type === 'add_location' && <MapPin className="w-3 h-3 mr-1" aria-hidden="true" />}
                        {action.type === 'undo_action' && <Undo2 className="w-3 h-3 mr-1" aria-hidden="true" />}
                        {action.label}
                        
                        {/* Screen reader help text */}
                        <span id={`action-${message.id}-${actionIndex}-help`} className="sr-only">
                          {action.description || t('accessibility.actionHelp', '이 액션을 실행하려면 Enter 키를 누르세요.')}
                        </span>
                      </Button>
                    ))}
                  </div>
                )}

                {/* 피드백 버튼들 */}
                {message.role === 'assistant' && activeSessionId && (
                  <div className="flex items-center justify-end mr-4">
                    <AIResponseFeedback
                      messageId={message.id}
                      sessionId={activeSessionId}
                      onFeedbackSubmitted={(rating, feedback) => {
                        console.log('Feedback submitted:', { rating, feedback });
                      }}
                    />
                  </div>
                )}
              </div>
            ))
          )}
          
          {/* 스트리밍 중인 응답 */}
          {isGenerating && streamingContent && (
            <div className="bg-gray-800/50 text-gray-200 mr-4 rounded-lg p-3 text-sm">
              <div className="whitespace-pre-wrap">{streamingContent}</div>
              <div className="flex items-center gap-2 text-gray-400 text-xs mt-2">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>생성 중...</span>
              </div>
            </div>
          )}
          
          {/* 로딩 상태 */}
          {isGenerating && !streamingContent && (
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{t("editor.aiThinking")}</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* 입력 대기열 표시 */}
      {inputQueue.length > 0 && (
        <div className="border-t border-white/[0.08] px-3 py-1 bg-yellow-500/10">
          <div className="flex items-center gap-2 text-xs text-yellow-400">
            <Loader2 className="w-3 h-3 animate-spin" />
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
              disabled={isGenerating}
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

        {/* 타이핑 인디케이터 */}
        {realtimeSync.typingUsers.size > 0 && (
          <div className="mb-2 px-2 py-1 bg-gray-800/30 rounded-md">
            <div className="flex items-center gap-2 text-xs text-purple-400">
              <div className="flex space-x-1">
                <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" />
                <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
              <span>
                {realtimeSync.typingUsers.size === 1 
                  ? '누군가 입력 중...'
                  : `${realtimeSync.typingUsers.size}명이 입력 중...`
                }
              </span>
            </div>
          </div>
        )}

        {/* 입력 영역 */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                // Handle typing indicator
                if (e.target.value.trim()) {
                  realtimeSync.handleTyping();
                } else {
                  realtimeSync.stopTyping();
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
                  e.preventDefault();
                  sendMessage();
                } else if (e.key === 'Enter' && e.ctrlKey) {
                  e.preventDefault();
                  sendMessage();
                } else if (e.key === 'Escape') {
                  realtimeSync.stopTyping();
                  if (isGenerating) {
                    cancelStreaming();
                  }
                }
              }}
              onBlur={() => {
                realtimeSync.stopTyping();
              }}
              placeholder={t("editor.askAI")}
              className={cn(
                "bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 pr-10",
                "accessibility-font-size",
                accessibilitySettings.highContrast && "high-contrast-input"
              )}
              disabled={isGenerating || !activeSessionId}
              {...getAriaAttributes(
                'textbox',
                t('accessibility.chatInput.label', 'AI와 대화하기 위한 메시지 입력'),
                'chat-input-help'
              )}
              aria-expanded={false}
              aria-multiline={false}
              aria-describedby="chat-input-help chat-status"
            />
            
            {/* Screen reader helper text */}
            <div id="chat-input-help" className="sr-only">
              {t('accessibility.chatInput.help', 'Enter 키로 메시지 전송, Ctrl+Enter로도 전송 가능, Escape로 취소')}
            </div>
            
            {/* Status for screen readers */}
            <div id="chat-status" className="sr-only" aria-live="polite">
              {isGenerating && t('accessibility.generating', 'AI가 응답을 생성하고 있습니다...')}
              {!activeSessionId && t('accessibility.noSession', '세션이 선택되지 않았습니다.')}
            </div>
            
            {/* Connection indicator */}
            <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
              <ChatSyncIndicator syncState={realtimeSync} />
            </div>
          </div>
          
          <Button
            size="sm"
            onClick={sendMessage}
            disabled={!input.trim() || isGenerating || !activeSessionId}
            className="btn-premium px-3"
            {...getAriaAttributes(
              'button',
              t('accessibility.sendButton.label', '메시지 전송'),
              'send-button-help'
            )}
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="sr-only">
              {isGenerating 
                ? t('accessibility.sendButton.generating', '응답 생성 중...') 
                : t('accessibility.sendButton.ready', '메시지 전송')
              }
            </span>
          </Button>
          
          {/* Screen reader helper for send button */}
          <div id="send-button-help" className="sr-only">
            {t('accessibility.sendButton.help', 'Ctrl+Enter 키보드 단축키로도 전송할 수 있습니다.')}
          </div>
        </div>
      </div>

      {/* Chat Search Modal */}
      {showSearch && user && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="w-full max-w-4xl h-[80vh] bg-gray-900 rounded-lg border border-white/[0.08] overflow-hidden">
            <ChatSearch
              projectId={projectId}
              userId={user.id}
              onSessionSelect={handleSearchSessionSelect}
              onClose={() => setShowSearch(false)}
            />
          </div>
        </div>
      )}

      {/* Export Manager Modal */}
      {user && (
        <ChatExportManager
          userId={user.id}
          isOpen={showExportManager}
          onClose={() => setShowExportManager(false)}
          onExportRequested={handleExportRequested}
        />
      )}

      {/* Accessibility Settings Modal */}
      <AccessibilitySettings
        open={showAccessibilitySettings}
        onOpenChange={setShowAccessibilitySettings}
      />

      {/* Keyboard Shortcuts Help Modal */}
      <KeyboardShortcutsHelp
        open={showKeyboardHelp || helpVisible}
        onOpenChange={(open) => {
          setShowKeyboardHelp(open);
          if (!open && helpVisible) {
            toggleHelp();
          }
        }}
      />
    </div>
  );
}