# 핵심화면 명세서 4: IWE (통합 글쓰기 환경)

**화면 ID**: SCREEN-004  
**화면명**: Integrated Writing Environment (IWE)  
**URL**: `/editor/:projectId`  
**우선순위**: P0 (MVP 핵심)

## 1. 화면 개요

### 1.1 목적
- 모든 창작 활동을 하나의 화면에서 끊김 없이 수행
- VSCode의 생산성을 창작 환경에 적용
- AI와 자연스럽게 협업하는 차세대 글쓰기 경험

### 1.2 핵심 가치
**"창작의 흐름을 방해하지 않는 완벽한 동반자"**

## 2. 화면 구성 (4-Panel Layout)

```
┌─────────────────────────────────────────────────────────────────┐
│ File Edit View Project AI Help    [프로젝트명] [저장됨] [설정] │
├───────────────┬─────────────────────────┬───────────────────────┤
│ Left Sidebar  │     Main Editor         │   Right Sidebar       │
│ (Explorer +   │                         │   (AI Assistant)      │
│  Cards)       │                         │                       │
│               │   Chapter 3: Journey    │   💬 AI Chat          │
│ 📁 Project    │                         │                       │
│ ├─ Part I     │   Elena stood at the    │   "이 장면에서        │
│ │  ├─ Ch 1 ✓  │   edge of the crystal   │    Elena의 감정을      │
│ │  ├─ Ch 2 ✓  │   city, watching the    │    더 깊이 있게       │
│ │  └─ Ch 3 •  │   sun set.|             │    표현하려면?"       │
│ └─ Part II    │                         │                       │
│                │   [Ghost: The weight    │   AI: Elena가 느끼는   │
│ ✍️ Writing     │   of prophecy pressed   │   내적 갈등을...      │
│ 2,341/4,000   │   heavily on her mind]  │                       │
│               │                         │   [적용] [다시 생성]   │
│ 📚 Story      │                         │                       │
│ Elena (주인공) │                         │                       │
│ Marcus (멘토)  │                         │                       │
│               │                         │                       │
│ 🤖 AI Quick   │                         │                       │
│ [계속] [개선]  │                         │                       │
├───────────────┴─────────────────────────┴───────────────────────┤
│ Status Bar: Ch 3 • 2,341 words • Line 45:12 • Traditional Mode │
└─────────────────────────────────────────────────────────────────┘
```

## 3. 상세 기능 명세

### 3.1 Main Editor (중앙 패널)

#### Editor Features
```typescript
interface EditorConfig {
  // 기본 기능
  features: {
    autoSave: true;        // 2초마다 자동 저장
    spellCheck: true;      // 맞춤법 검사
    wordWrap: true;        // 자동 줄바꿈
    lineNumbers: false;    // 소설은 줄번호 불필요
    minimap: true;         // 우측 미니맵
  };
  
  // Ghost Text
  ghostText: {
    enabled: true;
    delay: 300;            // 300ms 후 표시
    opacity: 0.5;          // 반투명도
    shortcut: 'Tab';       // 수락 단축키
  };
  
  // 서식
  formatting: {
    bold: 'Cmd+B';
    italic: 'Cmd+I';
    heading: 'Cmd+H';
    quote: 'Cmd+Q';
  };
}
```

#### Ghost Text Implementation
```jsx
function GhostText({ position, suggestion }: GhostTextProps) {
  return (
    <span 
      className="ghost-text"
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        opacity: 0.5,
        color: '#888',
        pointerEvents: 'none'
      }}
    >
      {suggestion}
    </span>
  );
}

// Ghost text generation
async function generateGhostText(context: WritingContext) {
  const response = await fetch('/api/ai/ghost-text', {
    method: 'POST',
    body: JSON.stringify({
      currentText: context.currentParagraph,
      previousText: context.previousParagraphs,
      characterContext: context.activeCharacters,
      sceneType: context.sceneType,
      model: 'claude-3-5-sonnet' // MVP에서는 고정
    })
  });
  
  return response.json();
}
```

### 3.2 Left Sidebar (좌측 패널)

#### 3.2.1 Project Explorer
```typescript
interface ProjectExplorer {
  structure: {
    project: Project;
    parts: Part[];
    chapters: Chapter[];
    scenes?: Scene[];
  };
  
  actions: {
    navigate: (id: string) => void;
    create: (type: 'part' | 'chapter' | 'scene') => void;
    rename: (id: string, name: string) => void;
    delete: (id: string) => void;
    reorder: (id: string, newIndex: number) => void;
  };
  
  indicators: {
    current: '•';      // 현재 편집 중
    completed: '✓';    // 완료됨
    incomplete: '○';   // 미완성
  };
}
```

#### 3.2.2 Context Cards (KIRO-inspired)

**Writing Card**
```jsx
<Card title="Writing" icon="✍️" defaultExpanded>
  <div className="writing-stats">
    <Progress 
      current={2341} 
      target={4000}
      label="오늘 목표"
    />
    <div className="stats-grid">
      <Stat label="오늘" value="1,234 단어" />
      <Stat label="시간" value="1h 23m" />
      <Stat label="연속" value="🔥 7일" />
    </div>
  </div>
</Card>
```

**Story Card**
```jsx
<Card 
  title="Story" 
  icon="📚" 
  autoExpand={onCharacterMention}
>
  <Tabs>
    <TabPanel label="캐릭터">
      {activeCharacters.map(char => (
        <CharacterQuickView 
          key={char.id}
          character={char}
          lastMention={char.lastMention}
        />
      ))}
    </TabPanel>
    <TabPanel label="장소">
      <LocationInfo location={currentLocation} />
    </TabPanel>
  </Tabs>
</Card>
```

**AI Assistant Card**
```jsx
<Card title="AI Assistant" icon="🤖">
  <div className="quick-actions">
    <Button onClick={continueWriting}>계속 쓰기</Button>
    <Button onClick={improveSelection}>선택 영역 개선</Button>
    <Button onClick={generateIdeas}>아이디어 생성</Button>
  </div>
  <Button 
    variant="link" 
    onClick={openFullChat}
  >
    전체 채팅 열기 →
  </Button>
</Card>
```

### 3.3 Right Sidebar - AI Chat Assistant

#### Chat Interface
```typescript
interface AIChatAssistant {
  modes: {
    writing: {
      label: '글쓰기 도우미';
      prompts: [
        '이 장면을 더 긴장감 있게',
        '대화를 자연스럽게',
        '묘사를 풍부하게'
      ];
    };
    brainstorming: {
      label: '브레인스토밍';
      prompts: [
        '다음 장면 아이디어',
        '캐릭터 갈등 제안',
        '플롯 트위스트'
      ];
    };
    research: {
      label: '자료 조사';
      prompts: [
        '시대 배경 확인',
        '용어 검증',
        '설정 일관성 체크'
      ];
    };
  };
  
  context: {
    currentChapter: string;
    selectedText?: string;
    recentCharacters: Character[];
    sceneType: 'dialogue' | 'action' | 'description';
  };
}
```

#### Message Types
```jsx
// User message
<div className="message user">
  <p>Elena가 도서관에서 발견한 비밀을 어떻게 표현하면 좋을까?</p>
</div>

// AI response with actions
<div className="message ai">
  <p>Elena가 고대 서적을 발견하는 장면을 더 극적으로 만들어보겠습니다:</p>
  <div className="suggestion">
    <p>"먼지 쌓인 책장 사이로 희미한 빛이 새어 나왔다. 
    Elena는 떨리는 손으로..."</p>
  </div>
  <div className="actions">
    <Button size="small">에디터에 삽입</Button>
    <Button size="small" variant="ghost">다시 생성</Button>
  </div>
</div>
```

### 3.4 Status Bar (하단)

```typescript
interface StatusBar {
  items: [
    { type: 'chapter', value: 'Chapter 3' },
    { type: 'wordCount', value: '2,341 words' },
    { type: 'position', value: 'Line 45:12' },
    { type: 'mode', value: 'Traditional' },
    { type: 'sync', value: 'Saved' }
  ];
  
  clickable: {
    chapter: () => showChapterList();
    wordCount: () => showStatistics();
    mode: () => toggleMode();
  };
}
```

## 4. Context-Aware Behaviors

### 4.1 Auto-expansion Logic
```typescript
class ContextEngine {
  // 캐릭터 이름 감지시 Story 카드 확장
  onCharacterMention(name: string) {
    if (this.characters.includes(name)) {
      this.expandCard('story');
      this.highlightCharacter(name);
      this.updateAIContext({ 
        mentionedCharacter: name 
      });
    }
  }
  
  // 30초 동안 타이핑 없으면 AI 카드 살짝 확장
  onWritingPause(duration: number) {
    if (duration > 30000) {
      this.peekCard('ai-assistant');
      this.showQuickSuggestions();
    }
  }
  
  // 빠른 타이핑 중에는 모든 카드 최소화
  onRapidTyping(wpm: number) {
    if (wpm > 40) {
      this.minimizeAllCards();
      this.enterFocusMode();
    }
  }
}
```

### 4.2 Smart Collapse
```typescript
interface SmartCollapseRules {
  inactivity: {
    threshold: 5 * 60 * 1000; // 5분
    action: 'collapse';
  };
  
  screenSize: {
    breakpoint: 1200;
    action: 'icon-only';
  };
  
  userPreference: {
    focusMode: boolean;
    defaultExpanded: string[];
  };
}
```

## 5. Authorship Ledger Integration

### 5.1 Text Segment Tracking
```typescript
interface TextSegment {
  id: string;
  content: string;
  author: 'human' | 'ai_assisted' | 'ai_generated';
  timestamp: Date;
  documentId: string;
  position: {
    start: number;
    end: number;
  };
}

// DOM marking
<span 
  data-author="ai_assisted" 
  data-segment-id="seg_123"
  className="text-segment"
>
  The weight of prophecy pressed heavily on her mind.
</span>
```

### 5.2 Visual Indicators (Phase 2)
```css
/* Subtle underline for AI-assisted text */
.text-segment[data-author="ai_assisted"] {
  border-bottom: 1px dotted rgba(99, 102, 241, 0.3);
}

/* Hover to see attribution */
.text-segment[data-author="ai_assisted"]:hover::after {
  content: "AI 도움";
  position: absolute;
  font-size: 12px;
  color: #6366F1;
}
```

## 6. Keyboard Shortcuts

```typescript
const shortcuts = {
  // Navigation
  'Cmd/Ctrl+P': 'Quick file open',
  'Cmd/Ctrl+Shift+E': 'Toggle explorer',
  'Cmd/Ctrl+B': 'Toggle sidebar',
  
  // Editing
  'Tab': 'Accept ghost text',
  'Escape': 'Dismiss ghost text',
  'Cmd/Ctrl+/': 'Toggle AI chat',
  'Cmd/Ctrl+Enter': 'Send to AI',
  
  // Cards
  'Cmd/Ctrl+1': 'Focus writing card',
  'Cmd/Ctrl+2': 'Focus story card',
  'Cmd/Ctrl+3': 'Focus AI card',
  
  // Editor
  'Cmd/Ctrl+S': 'Save (manual)',
  'Cmd/Ctrl+Z': 'Undo',
  'Cmd/Ctrl+Shift+Z': 'Redo',
  'Cmd/Ctrl+F': 'Find',
  'Cmd/Ctrl+H': 'Find and replace',
  
  // Language
  'Cmd/Ctrl+Shift+L': 'Toggle language (EN/KO)'
};
```

## 7. Technical Implementation

### 7.1 State Management
```typescript
// Zustand store for IWE
interface IWEStore {
  // User & Subscription
  user: {
    id: string;
    email: string;
    subscription: {
      status: 'active' | 'trial' | 'expired';
      endsAt: Date;
    };
    preferences: {
      language: 'en' | 'ko';
      theme: 'light' | 'dark';
    };
  };
  
  // Layout
  layout: {
    leftSidebarWidth: number;
    rightSidebarVisible: boolean;
    activeCards: string[];
    focusMode: boolean;
  };
  
  // Editor
  editor: {
    content: string;
    selection: Selection;
    ghostText: GhostText | null;
    isDirty: boolean;
  };
  
  // Context
  context: {
    currentChapter: string;
    activeCharacters: Character[];
    currentLocation: Location;
    sceneType: SceneType;
  };
  
  // AI
  ai: {
    chatHistory: Message[];
    isGenerating: boolean;
    lastSuggestion: Suggestion;
    dailyUsage: {
      ghostTextCount: number;
      chatMessageCount: number;
      limit: number; // Based on subscription
    };
  };
}
```

### 7.2 Performance Optimization
```typescript
// Debounced auto-save
const debouncedSave = useMemo(
  () => debounce(saveContent, 2000),
  []
);

// Virtual scrolling for large documents
const VirtualEditor = ({ content, height }) => {
  const rowVirtualizer = useVirtual({
    size: paragraphs.length,
    parentRef,
    estimateSize: useCallback(() => 80, []),
    overscan: 5
  });
  
  return (
    <div ref={parentRef} style={{ height }}>
      {rowVirtualizer.virtualItems.map(virtualRow => (
        <Paragraph 
          key={virtualRow.index}
          content={paragraphs[virtualRow.index]}
          style={{
            position: 'absolute',
            top: virtualRow.start,
            height: virtualRow.size
          }}
        />
      ))}
    </div>
  );
};
```

## 8. Analytics & Metrics

```typescript
// Writing behavior tracking
trackEvent('writing_session', {
  duration: sessionDuration,
  words_written: wordsWritten,
  ghost_text_accepts: ghostTextAccepts,
  ai_interactions: aiInteractions,
  cards_used: cardsInteracted
});

// Feature usage
trackEvent('ghost_text_interaction', {
  action: 'accept' | 'reject',
  suggestion_length: suggestion.length,
  context_type: sceneType
});

// Performance metrics
trackEvent('editor_performance', {
  load_time: loadTime,
  first_input_delay: fid,
  largest_contentful_paint: lcp
});
```

## 9. 개발 체크리스트

### Frontend Developer
- [ ] 4-panel layout system
- [ ] Editor with ghost text
- [ ] Collapsible sidebar cards
- [ ] AI chat interface
- [ ] Keyboard shortcut system
- [ ] Auto-save implementation
- [ ] Context detection engine

### Backend Developer
- [ ] Document save/load API
- [ ] Ghost text generation endpoint
- [ ] AI chat integration
- [ ] Real-time sync (Phase 2)
- [ ] Text segment tracking

### AI/ML Engineer
- [ ] Ghost text prompt optimization
- [ ] Context-aware suggestions
- [ ] Character voice consistency
- [ ] Scene type detection

### Designer
- [ ] Editor typography and spacing
- [ ] Card designs (3 states)
- [ ] AI chat message styles
- [ ] Focus mode design
- [ ] Mobile/tablet layouts

### QA Engineer
- [ ] Cross-browser compatibility
- [ ] Performance with large docs
- [ ] Keyboard shortcut testing
- [ ] Auto-save reliability
- [ ] AI response quality

### Product Manager
- [ ] User journey validation
- [ ] Feature prioritization
- [ ] Success metrics tracking
- [ ] User feedback collection