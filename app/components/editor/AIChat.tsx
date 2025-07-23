import { useState, useRef, useEffect } from "react";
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
  Trash2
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

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

interface AIChatProps {
  projectId: string;
}

export function AIChat({ projectId }: AIChatProps) {
  const { t } = useTranslation();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  
  // 대화 관리 상태
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'default',
      title: t("editor.aiChat.newConversation"),
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]);
  const [activeConversationId, setActiveConversationId] = useState('default');
  const [showConversationList, setShowConversationList] = useState(false);
  
  // 채팅 상태
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const activeConversation = conversations.find(c => c.id === activeConversationId)!;

  // 메시지 전송
  const sendMessage = async () => {
    if (!input.trim() || isGenerating) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    // 현재 대화에 메시지 추가
    updateConversation(activeConversationId, (conv) => ({
      ...conv,
      messages: [...conv.messages, userMessage],
      updatedAt: new Date()
    }));

    // 대화 제목 자동 생성 (첫 메시지일 때)
    if (activeConversation.messages.length === 0) {
      const title = input.slice(0, 30) + (input.length > 30 ? '...' : '');
      updateConversation(activeConversationId, (conv) => ({
        ...conv,
        title
      }));
    }

    setInput("");
    setIsGenerating(true);

    // Mock AI 응답
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `이것은 "${input}"에 대한 AI 응답입니다. 실제 AI 통합은 곧 구현될 예정입니다.`,
        timestamp: new Date()
      };
      
      updateConversation(activeConversationId, (conv) => ({
        ...conv,
        messages: [...conv.messages, aiMessage],
        updatedAt: new Date()
      }));
      
      setIsGenerating(false);
    }, 1000);
  };

  // 대화 업데이트
  const updateConversation = (id: string, updater: (conv: Conversation) => Conversation) => {
    setConversations(prev => 
      prev.map(conv => conv.id === id ? updater(conv) : conv)
    );
  };

  // 새 대화 시작
  const startNewConversation = () => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: t("editor.aiChat.newConversation"),
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    setConversations(prev => [newConversation, ...prev]);
    setActiveConversationId(newConversation.id);
    setShowConversationList(false);
  };

  // 대화 삭제
  const deleteConversation = (id: string) => {
    if (conversations.length === 1) return; // 최소 1개는 유지
    
    setConversations(prev => prev.filter(c => c.id !== id));
    
    // 삭제한 대화가 활성 대화였다면 첫 번째 대화로 전환
    if (id === activeConversationId) {
      const remaining = conversations.filter(c => c.id !== id);
      setActiveConversationId(remaining[0]?.id || '');
    }
  };

  // 빠른 작업
  const handleQuickAction = (action: string) => {
    const prompts: Record<string, string> = {
      continue: "이어서 작성해줘",
      improve: "이 부분을 개선해줘",
      brainstorm: "아이디어를 브레인스토밍해줘"
    };
    
    setInput(prompts[action] || '');
  };

  // 스크롤 하단으로 이동
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [activeConversation.messages]);

  return (
    <div className="h-full flex flex-col">
      {/* 채팅 헤더 */}
      <div className="border-b border-white/[0.08] p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-medium text-sm flex items-center gap-2 text-white">
            <Sparkles className="w-4 h-4 text-purple-400" />
            {t("editor.aiChatTitle")}
          </h3>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={startNewConversation}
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
                <DropdownMenuItem onClick={() => updateConversation(activeConversationId, conv => ({ ...conv, messages: [] }))}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {t("editor.aiChat.clearConversation")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => deleteConversation(activeConversationId)}
                  className="text-red-400"
                  disabled={conversations.length === 1}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t("editor.aiChat.deleteConversation")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        {/* 대화 선택기 */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-between text-xs h-7 px-2"
          onClick={() => setShowConversationList(!showConversationList)}
        >
          <span className="truncate">{activeConversation.title}</span>
          <ChevronDown className={cn(
            "w-3 h-3 transition-transform",
            showConversationList && "rotate-180"
          )} />
        </Button>
      </div>

      {/* 대화 목록 */}
      {showConversationList && (
        <div className="border-b border-white/[0.08] max-h-48 overflow-y-auto">
          {conversations.map(conv => (
            <button
              key={conv.id}
              className={cn(
                "w-full text-left px-3 py-2 hover:bg-gray-800/50 transition-colors flex items-center justify-between group",
                conv.id === activeConversationId && "bg-purple-500/10"
              )}
              onClick={() => {
                setActiveConversationId(conv.id);
                setShowConversationList(false);
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageCircle className="w-3 h-3 text-gray-400 flex-shrink-0" />
                <span className="text-sm truncate">{conv.title}</span>
                {conv.id === activeConversationId && (
                  <Check className="w-3 h-3 text-purple-400 flex-shrink-0" />
                )}
              </div>
              <span className="text-xs text-gray-500">
                {conv.messages.length}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 메시지 영역 */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 p-3">
        <div className="space-y-3">
          {activeConversation.messages.length === 0 ? (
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
            activeConversation.messages.map(message => (
              <div
                key={message.id}
                className={cn(
                  "rounded-lg p-3 text-sm",
                  message.role === 'user' 
                    ? "bg-purple-500/10 text-white ml-4" 
                    : "bg-gray-800/50 text-gray-200 mr-4"
                )}
              >
                {message.content}
              </div>
            ))
          )}
          {isGenerating && (
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{t("editor.aiThinking")}</span>
            </div>
          )}
        </div>
      </ScrollArea>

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
            >
              {t(`editor.quickActions.${action}`)}
            </Button>
          ))}
        </div>

        {/* 입력 영역 */}
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder={t("editor.askAI")}
            className="flex-1 bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500"
            disabled={isGenerating}
          />
          <Button
            size="sm"
            onClick={sendMessage}
            disabled={!input.trim() || isGenerating}
            className="btn-premium px-3"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}