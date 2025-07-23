# IWE Component Architecture

## Component Hierarchy

```
EditorPage ($projectId)
├── EditorLayout
│   ├── EditorHeader
│   │   ├── ProjectTitle
│   │   ├── SaveIndicator
│   │   └── EditorActions
│   ├── EditorPanels
│   │   ├── LeftPanel (Resizable)
│   │   │   ├── ProjectExplorer
│   │   │   │   ├── DocumentTree
│   │   │   │   └── DocumentActions
│   │   │   └── ContextCards
│   │   │       ├── WritingCard
│   │   │       ├── StoryCard
│   │   │       └── AIQuickCard
│   │   ├── CenterPanel
│   │   │   ├── EditorToolbar
│   │   │   ├── TextEditor
│   │   │   │   ├── EditorContent
│   │   │   │   ├── GhostTextLayer
│   │   │   │   └── SelectionLayer
│   │   │   └── EditorMinimap
│   │   └── RightPanel (Collapsible)
│   │       ├── AIChatHeader
│   │       ├── ChatMessages
│   │       ├── ChatInput
│   │       └── QuickPrompts
│   └── StatusBar
│       ├── DocumentInfo
│       ├── WordCount
│       ├── CursorPosition
│       └── EditorMode
└── EditorProviders
    ├── EditorStateProvider
    ├── AIContextProvider
    └── KeyboardShortcutProvider
```

## Core Components Specification

### 1. EditorLayout Component

```typescript
// app/components/editor/EditorLayout.tsx
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";

interface EditorLayoutProps {
  children: React.ReactNode;
  defaultLayout?: number[];
}

export function EditorLayout({ children, defaultLayout = [20, 60, 20] }: EditorLayoutProps) {
  const [layout, setLayout] = useState(defaultLayout);
  
  return (
    <div className="h-screen flex flex-col bg-gray-950">
      <EditorHeader />
      
      <PanelGroup
        direction="horizontal"
        className="flex-1"
        onLayout={setLayout}
      >
        <Panel
          defaultSize={layout[0]}
          minSize={15}
          maxSize={30}
          className="bg-gray-900"
        >
          <LeftPanel />
        </Panel>
        
        <PanelResizeHandle className="w-1 bg-gray-800 hover:bg-purple-500/50 transition-colors" />
        
        <Panel defaultSize={layout[1]} minSize={50}>
          <CenterPanel />
        </Panel>
        
        <PanelResizeHandle className="w-1 bg-gray-800 hover:bg-purple-500/50 transition-colors" />
        
        <Panel
          defaultSize={layout[2]}
          minSize={20}
          maxSize={40}
          collapsible
          className="bg-gray-900"
        >
          <RightPanel />
        </Panel>
      </PanelGroup>
      
      <StatusBar />
    </div>
  );
}
```

### 2. Text Editor Component

```typescript
// app/components/editor/TextEditor.tsx
import { EditorView, basicSetup } from "@codemirror/basic-setup";
import { EditorState } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import { oneDark } from "@codemirror/theme-one-dark";

interface TextEditorProps {
  initialContent: string;
  onChange: (content: string) => void;
  onSelectionChange: (selection: Selection) => void;
}

export function TextEditor({ 
  initialContent, 
  onChange, 
  onSelectionChange 
}: TextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView>();
  const { ghostText, acceptGhostText } = useGhostText();
  
  useEffect(() => {
    if (!editorRef.current) return;
    
    const startState = EditorState.create({
      doc: initialContent,
      extensions: [
        basicSetup,
        markdown(),
        oneDark,
        EditorView.theme({
          "&": {
            fontSize: "16px",
            fontFamily: "'iA Writer Mono', monospace"
          },
          ".cm-content": {
            padding: "40px",
            lineHeight: "1.8"
          },
          ".cm-line": {
            padding: "0 0 0 0"
          }
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
          if (update.selectionSet) {
            onSelectionChange(update.state.selection);
          }
        }),
        // Custom ghost text extension
        ghostTextExtension(ghostText)
      ]
    });
    
    const view = new EditorView({
      state: startState,
      parent: editorRef.current
    });
    
    viewRef.current = view;
    
    return () => view.destroy();
  }, []);
  
  return (
    <div className="relative h-full">
      <div ref={editorRef} className="h-full" />
      {ghostText && (
        <GhostTextOverlay
          text={ghostText.text}
          position={ghostText.position}
          onAccept={acceptGhostText}
        />
      )}
    </div>
  );
}
```

### 3. Ghost Text System

```typescript
// app/components/editor/GhostText.tsx
interface GhostTextState {
  text: string;
  position: { line: number; ch: number };
  isVisible: boolean;
  isLoading: boolean;
}

export function useGhostText() {
  const [ghostText, setGhostText] = useState<GhostTextState | null>(null);
  const { content, selection } = useEditorStore();
  const generateTimeoutRef = useRef<NodeJS.Timeout>();
  
  // Debounced generation
  const generateGhostText = useMemo(
    () => debounce(async (context: WritingContext) => {
      setGhostText(prev => ({ ...prev, isLoading: true }));
      
      try {
        const suggestion = await fetchGhostText(context);
        setGhostText({
          text: suggestion,
          position: context.cursorPosition,
          isVisible: true,
          isLoading: false
        });
      } catch (error) {
        console.error('Ghost text generation failed:', error);
        setGhostText(null);
      }
    }, 300),
    []
  );
  
  // Trigger generation on pause
  useEffect(() => {
    if (generateTimeoutRef.current) {
      clearTimeout(generateTimeoutRef.current);
    }
    
    generateTimeoutRef.current = setTimeout(() => {
      const context = buildWritingContext(content, selection);
      generateGhostText(context);
    }, 500);
    
    return () => {
      if (generateTimeoutRef.current) {
        clearTimeout(generateTimeoutRef.current);
      }
    };
  }, [content, selection]);
  
  const acceptGhostText = () => {
    if (!ghostText) return;
    
    // Insert ghost text at position
    const newContent = insertTextAtPosition(
      content,
      ghostText.text,
      ghostText.position
    );
    
    // Update editor
    updateContent(newContent);
    
    // Track acceptance
    trackEvent('ghost_text_accepted', {
      length: ghostText.text.length,
      position: ghostText.position
    });
    
    // Clear ghost text
    setGhostText(null);
  };
  
  return { ghostText, acceptGhostText };
}
```

### 4. Context Cards System

```typescript
// app/components/editor/cards/WritingCard.tsx
interface WritingCardProps {
  isExpanded: boolean;
  onToggle: () => void;
}

export function WritingCard({ isExpanded, onToggle }: WritingCardProps) {
  const { t } = useTranslation();
  const { wordCount, targetWords, writingTime, streak } = useWritingStats();
  
  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <PenTool className="w-4 h-4 text-purple-400" />
          <span className="font-medium text-sm">
            {t('editor.cards.writing')}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-gray-400 transition-transform",
            isExpanded && "rotate-180"
          )}
        />
      </CardHeader>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="p-3 pt-0">
              {/* Word count progress */}
              <div className="mb-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{t('editor.todayProgress')}</span>
                  <span>{wordCount.toLocaleString()} / {targetWords.toLocaleString()}</span>
                </div>
                <Progress
                  value={(wordCount / targetWords) * 100}
                  className="h-2"
                />
              </div>
              
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500">{t('editor.writingTime')}</div>
                  <div className="text-white font-medium">
                    {formatDuration(writingTime)}
                  </div>
                </div>
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500">{t('editor.streak')}</div>
                  <div className="text-white font-medium flex items-center gap-1">
                    <Flame className="w-3 h-3 text-orange-400" />
                    {streak} {t('editor.days')}
                  </div>
                </div>
              </div>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
```

### 5. AI Chat Interface

```typescript
// app/components/editor/AIChat.tsx
interface AIChatProps {
  projectId: string;
  documentId: string;
}

export function AIChat({ projectId, documentId }: AIChatProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const { selectedText, currentContext } = useEditorContext();
  
  const sendMessage = async () => {
    if (!input.trim() || isGenerating) return;
    
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsGenerating(true);
    
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          context: {
            projectId,
            documentId,
            selectedText,
            ...currentContext
          },
          history: messages.slice(-10) // Last 10 messages
        })
      });
      
      if (!response.ok) throw new Error('AI request failed');
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let aiMessage = '';
      
      // Stream response
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        aiMessage += chunk;
        
        // Update UI with streaming text
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          
          if (lastMessage?.role === 'assistant') {
            lastMessage.content = aiMessage;
          } else {
            newMessages.push({
              id: generateId(),
              role: 'assistant',
              content: aiMessage,
              timestamp: new Date()
            });
          }
          
          return newMessages;
        });
      }
    } catch (error) {
      console.error('AI chat error:', error);
      // Show error message
    } finally {
      setIsGenerating(false);
    }
  };
  
  return (
    <div className="h-full flex flex-col">
      {/* Chat header */}
      <div className="border-b border-gray-800 p-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            {t('editor.aiAssistant')}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2"
            onClick={() => setMessages([])}
          >
            <RotateCcw className="w-3 h-3" />
          </Button>
        </div>
      </div>
      
      {/* Messages */}
      <ScrollArea className="flex-1 p-3">
        <div className="space-y-3">
          {messages.map(message => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isGenerating && (
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span className="text-xs">{t('editor.aiThinking')}</span>
            </div>
          )}
        </div>
      </ScrollArea>
      
      {/* Quick prompts */}
      <div className="border-t border-gray-800 p-2">
        <div className="flex gap-1 mb-2">
          {['continue', 'improve', 'brainstorm'].map(action => (
            <Button
              key={action}
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => handleQuickAction(action)}
            >
              {t(`editor.quickActions.${action}`)}
            </Button>
          ))}
        </div>
        
        {/* Input */}
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder={t('editor.askAI')}
            className="flex-1 bg-gray-800/50 border-gray-700"
            disabled={isGenerating}
          />
          <Button
            size="sm"
            onClick={sendMessage}
            disabled={!input.trim() || isGenerating}
            className="btn-premium"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
```

## State Management Architecture

### 1. Editor Store (Zustand)

```typescript
// app/stores/editorStore.ts
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

interface EditorState {
  // Document state
  document: {
    id: string;
    content: string;
    isDirty: boolean;
    lastSaved: Date | null;
    version: number;
  };
  
  // Selection state
  selection: {
    start: number;
    end: number;
    text: string;
  };
  
  // Layout state
  layout: {
    leftPanelWidth: number;
    rightPanelVisible: boolean;
    focusMode: boolean;
    activeCards: Set<string>;
  };
  
  // Writing stats
  stats: {
    sessionWords: number;
    totalWords: number;
    writingTime: number;
    lastActivity: Date;
  };
  
  // Actions
  updateContent: (content: string) => void;
  updateSelection: (selection: Selection) => void;
  toggleCard: (cardId: string) => void;
  toggleFocusMode: () => void;
  saveDocument: () => Promise<void>;
}

export const useEditorStore = create<EditorState>()(
  subscribeWithSelector(
    immer((set, get) => ({
      // Initial state
      document: {
        id: '',
        content: '',
        isDirty: false,
        lastSaved: null,
        version: 0
      },
      
      selection: {
        start: 0,
        end: 0,
        text: ''
      },
      
      layout: {
        leftPanelWidth: 250,
        rightPanelVisible: true,
        focusMode: false,
        activeCards: new Set(['writing', 'story'])
      },
      
      stats: {
        sessionWords: 0,
        totalWords: 0,
        writingTime: 0,
        lastActivity: new Date()
      },
      
      // Actions
      updateContent: (content) => set((state) => {
        state.document.content = content;
        state.document.isDirty = true;
        
        // Update word count
        const wordCount = content.split(/\s+/).filter(Boolean).length;
        const wordDiff = wordCount - state.stats.totalWords;
        
        if (wordDiff > 0) {
          state.stats.sessionWords += wordDiff;
        }
        state.stats.totalWords = wordCount;
        state.stats.lastActivity = new Date();
      }),
      
      updateSelection: (selection) => set((state) => {
        state.selection = selection;
      }),
      
      toggleCard: (cardId) => set((state) => {
        if (state.layout.activeCards.has(cardId)) {
          state.layout.activeCards.delete(cardId);
        } else {
          state.layout.activeCards.add(cardId);
        }
      }),
      
      toggleFocusMode: () => set((state) => {
        state.layout.focusMode = !state.layout.focusMode;
        
        // In focus mode, hide all panels
        if (state.layout.focusMode) {
          state.layout.rightPanelVisible = false;
          state.layout.activeCards.clear();
        } else {
          state.layout.rightPanelVisible = true;
          state.layout.activeCards = new Set(['writing', 'story']);
        }
      }),
      
      saveDocument: async () => {
        const { document } = get();
        
        try {
          const response = await fetch(`/api/documents/${document.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: document.content,
              version: document.version
            })
          });
          
          if (!response.ok) throw new Error('Save failed');
          
          const { version } = await response.json();
          
          set((state) => {
            state.document.isDirty = false;
            state.document.lastSaved = new Date();
            state.document.version = version;
          });
        } catch (error) {
          console.error('Save error:', error);
          throw error;
        }
      }
    }))
  )
);
```

### 2. AI Context Store

```typescript
// app/stores/aiContextStore.ts
interface AIContextState {
  // Current context
  context: {
    project: Project;
    characters: Character[];
    locations: Location[];
    currentScene: Scene | null;
    recentMentions: string[];
  };
  
  // Ghost text state
  ghostText: {
    enabled: boolean;
    suggestion: string | null;
    position: Position | null;
    isLoading: boolean;
    cache: Map<string, string>;
  };
  
  // Chat state
  chat: {
    messages: Message[];
    isGenerating: boolean;
    mode: 'writing' | 'brainstorming' | 'research';
  };
  
  // Authorship tracking
  authorship: {
    segments: TextSegment[];
    currentSegment: TextSegment | null;
  };
  
  // Actions
  updateContext: (context: Partial<AIContext>) => void;
  generateGhostText: (context: WritingContext) => Promise<void>;
  acceptGhostText: () => void;
  rejectGhostText: () => void;
  trackTextSegment: (segment: TextSegment) => void;
}

export const useAIContextStore = create<AIContextState>()(
  immer((set, get) => ({
    // Implementation details...
  }))
);
```

## Performance Optimization Strategies

### 1. Virtual Scrolling for Large Documents

```typescript
// app/components/editor/VirtualEditor.tsx
import { VirtuosoEditor } from '@virtuoso/react';

export function VirtualEditor({ content, onChange }: VirtualEditorProps) {
  const paragraphs = useMemo(
    () => content.split('\n\n').map((text, index) => ({
      id: `p-${index}`,
      text,
      index
    })),
    [content]
  );
  
  return (
    <Virtuoso
      data={paragraphs}
      itemContent={(index, paragraph) => (
        <EditableParagraph
          key={paragraph.id}
          paragraph={paragraph}
          onChange={(newText) => handleParagraphChange(index, newText)}
        />
      )}
      overscan={200}
      increaseViewportBy={{ top: 400, bottom: 400 }}
    />
  );
}
```

### 2. Debounced Auto-save

```typescript
// app/hooks/useAutoSave.ts
export function useAutoSave(
  content: string,
  saveFunction: () => Promise<void>,
  delay = 2000
) {
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  
  useEffect(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      
      try {
        await saveFunction();
        setSaveStatus('saved');
      } catch (error) {
        setSaveStatus('error');
        console.error('Auto-save failed:', error);
      }
    }, delay);
    
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [content, saveFunction, delay]);
  
  return saveStatus;
}
```

### 3. AI Response Caching

```typescript
// app/lib/ai/cache.ts
class AIResponseCache {
  private cache: Map<string, { response: string; timestamp: number }>;
  private maxAge = 5 * 60 * 1000; // 5 minutes
  
  constructor() {
    this.cache = new Map();
  }
  
  getCacheKey(context: WritingContext): string {
    // Create a deterministic key from context
    return `${context.previousText.slice(-100)}-${context.sceneType}-${context.characters.join(',')}`;
  }
  
  get(context: WritingContext): string | null {
    const key = this.getCacheKey(context);
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    
    // Check if cache is still valid
    if (Date.now() - cached.timestamp > this.maxAge) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.response;
  }
  
  set(context: WritingContext, response: string): void {
    const key = this.getCacheKey(context);
    this.cache.set(key, {
      response,
      timestamp: Date.now()
    });
    
    // Limit cache size
    if (this.cache.size > 100) {
      const oldestKey = Array.from(this.cache.entries())
        .sort(([, a], [, b]) => a.timestamp - b.timestamp)[0][0];
      this.cache.delete(oldestKey);
    }
  }
}

export const aiCache = new AIResponseCache();
```

## Implementation Timeline

### Week 1: Foundation
1. **Day 1-2**: Set up route, basic layout with panels
2. **Day 3-4**: Implement CodeMirror editor with basic features
3. **Day 5**: Create state management structure

### Week 2: Core Features
1. **Day 1-2**: Build sidebar cards (Writing, Story, AI)
2. **Day 3-4**: Implement auto-save and document persistence
3. **Day 5**: Add project explorer and navigation

### Week 3: AI Integration
1. **Day 1-2**: Ghost Text implementation with API
2. **Day 3-4**: AI Chat interface and streaming
3. **Day 5**: Context detection and smart behaviors

### Week 4: Advanced Features
1. **Day 1-2**: Authorship Ledger tracking
2. **Day 3-4**: Performance optimizations
3. **Day 5**: Polish and testing

## Conclusion

This component architecture provides a solid foundation for building the IWE editor. The modular structure allows for incremental development while maintaining code quality and performance. Each component is designed with reusability and testability in mind, ensuring a maintainable codebase as the product grows.