# SonnetryAI - 제품 요구사항 명세서 (PRD) v2.1
*최종 수정일: 2025년 1월 21일*

---

## 1. 문서 개요

### 1.1 문서 정보
- **제품명**: SonnetryAI
- **도메인**: sonnetry.ai
- **문서 버전**: 2.1
- **작성자**: Product Management Team
- **대상 독자**: 개발팀, 디자인팀, QA팀, 경영진

### 1.2 문서 목적
본 PRD는 KIRO IDE 분석과 실제 작가 워크플로우 연구를 바탕으로 SonnetryAI의 MVP 개발을 위한 상세 요구사항을 정의합니다. 특히 카드 기반 사이드바 구조, AI Chat Assistant, 그리고 프로그레시브 디스클로저 아키텍처를 중심으로 합니다.

### 1.3 제품 비전
"작가들이 개발자만큼 체계적이고 효율적으로 창작할 수 있도록 돕는 AI 기반 글쓰기 IDE"

### 1.4 v2.1 주요 업데이트
- ✅ AI Chat Assistant (우측 사이드바) 상세 정의
- ✅ Terminal Area (하단 패널) 구조 추가
- ✅ Status Bar 구성 요소 명세
- ✅ Command Palette 등 고급 기능 추가
- ✅ 전체 레이아웃 아키텍처 명확화

---

## 2. 핵심 인사이트 및 설계 원칙

### 2.1 KIRO IDE에서 학습한 핵심 원칙
1. **Structure Before Speed**: 체계적 프로세스를 강제하면서도 사용성 유지
2. **Progressive Disclosure**: 복잡한 기능을 단계적으로 노출
3. **Context-Aware Interface**: 현재 작업에 따라 관련 도구 자동 표시
4. **Cognitive Load Reduction**: 필요한 정보만 적절한 시점에 제공
5. **AI-Native Experience**: AI가 자연스럽게 통합된 작업 환경

### 2.2 작가 워크플로우 핵심 발견사항
- **2단계 도구 패턴**: 초고(Scrivener) → 최종고(Word)
- **참조 정보 우선순위**: 캐릭터 정보 > 이전 씬 > 연구 자료 > 타임라인
- **웹소설 vs 전통소설**: 출간 빈도와 피드백 통합 방식의 극명한 차이
- **인터럽션 민감성**: 탭 전환이나 화면 변경을 극도로 기피
- **AI 상호작용 선호**: 대화형 인터페이스를 통한 점진적 개선 선호

---

## 3. 타겟 사용자 재정의

### 3.1 Primary Persona: "전통 소설가 Sarah"
- **배경**: 프리랜스 판타지 소설가, 32세
- **작업 패턴**: 장편 소설, 6-12개월 집필 기간
- **현재 도구**: Scrivener (초고) → Word (최종고)
- **핵심 니즈**: 
  - 복잡한 세계관과 다중 POV 관리
  - 장기 프로젝트의 일관성 유지
  - 깊이 있는 캐릭터 개발
  - AI와의 대화를 통한 아이디어 발전

### 3.2 Secondary Persona: "웹소설 작가 김민수"
- **배경**: 전업 웹소설 작가, 28세
- **작업 패턴**: 일일 연재, 1,000-3,000자/일
- **현재 도구**: Word + Notion (캐릭터 관리)
- **핵심 니즈**:
  - 빠른 콘텐츠 생성과 일정 관리
  - 독자 피드백 실시간 반영
  - 멀티 플랫폼 연재 관리
  - 신속한 AI 제안과 즉각 적용

---

## 4. 핵심 레이아웃 아키텍처

### 4.1 전체 레이아웃 구조

```
┌─ Header Bar (48px) ───────────────────────────────────────────────────┐
│ Logo | File | Edit | View | Project | AI | Window | Help    [User][⚙] │
├─ Toolbar (32px) ──────────────────────────────────────────────────────┤
│ [⌘K] [💾] [↶] [↷] | Bold Italic Underline | H1 H2 H3 | [🎨] [📊]   │
├─ Left Sidebar ──────┬─ Editor Area ──────────┬─ Right Sidebar ────────┤
│ (56-280px adaptive) │                        │ (0-400px toggle)      │
│                     │                        │                        │
│ Card 1: Writing     │   Main Editor          │ AI Chat Assistant      │
│ ─────────────────   │   • Ghost Text         │ ───────────────        │
│                     │   • Rich Formatting    │ • Conversation View    │
│ Card 2: Story       │   • Distraction-free   │ • Context Display      │
│ Elements            │   • Split View         │ • Quick Actions        │
│ ─────────────────   │   • Minimap           │                        │
│                     │                        │                        │
│ Card 3: Planning    │                        │                        │
│ ─────────────────   │                        │                        │
│                     │                        │                        │
│ Card 4: Research    │                        │                        │
│                     │                        │                        │
├─────────────────────┴────────────────────────┴────────────────────────┤
│ Terminal Area (0-300px collapsible)                                   │
│ [Problems] [Output] [Timeline] [Word Count] [Publishing] [Console]     │
├────────────────────────────────────────────────────────────────────────┤
│ Status Bar (24px): Chapter 3 • 1,234 words • 23m • Traditional • ⚡   │
└────────────────────────────────────────────────────────────────────────┘
```

### 4.2 레이아웃 상태 관리

```typescript
interface LayoutState {
  leftSidebar: {
    width: 56 | 200 | 280;
    visibility: 'visible' | 'hidden';
    pinnedCards: string[];
    expandedCard?: string;
  };
  rightSidebar: {
    visible: boolean;
    width: number; // 300-400px
    mode: 'chat' | 'context' | 'suggestions';
  };
  editor: {
    splitView: boolean;
    minimap: boolean;
    zenMode: boolean;
  };
  terminal: {
    height: number; // 0-300px
    activeTab: string;
    collapsed: boolean;
  };
}
```

---

## 5. 좌측 사이드바 - 카드 시스템 (기존 내용 유지)

### 5.1 카드 기반 사이드바 시스템

#### 5.1.1 적응형 4섹션 구조
기존 계층적 트리 구조 대신 **독립된 카드 영역**으로 구성

```
┌─ Writing ────────────────────────────────┐
│ 📝 Chapter 2: The Journey (현재 작업)    │
│ 📊 Progress: 1,247 / 2,000 words        │
│ ⏰ Last saved: 2 min ago                │
└─────────────────────────────────────────┘

┌─ Story Elements ─────────────────────────┐
│ 🎭 Characters (3)  🏰 Locations (5)     │
│ 📜 Items (2)       🔗 Relationships     │
└─────────────────────────────────────────┘

┌─ Planning ──────────────────────────────┐
│ 📋 Outline        📅 Timeline           │
│ 🎯 Plot Points    ✅ Goals             │
└─────────────────────────────────────────┘

┌─ Research & Notes ──────────────────────┐
│ 🔍 Web Clips      📚 References         │
│ 💡 Ideas          🔗 External Links     │
└─────────────────────────────────────────┘
```

#### 5.1.2 프로그레시브 디스클로저 구현
**3단계 확장 레벨**:
- **Level 1 (280px)**: 전체 정보 + 상세 컨트롤
- **Level 2 (200px)**: 핵심 정보 + 아이콘
- **Level 3 (56px)**: 아이콘만 + 호버 툴팁

---

## 6. 우측 사이드바 - AI Chat Assistant (신규)

### 6.1 AI Chat Assistant 개요

#### 6.1.1 기본 목적
- Cursor, Windsurf, Kiro의 AI 채팅 경험을 창작에 최적화
- 컨텍스트 인식 대화형 AI 어시스턴트
- Ghost Text의 확장된 대화형 인터페이스

#### 6.1.2 주요 기능
```typescript
interface AIChatAssistant {
  modes: {
    writing: WritingAssistantMode;
    research: ResearchAssistantMode;
    planning: PlanningAssistantMode;
    editing: EditingAssistantMode;
  };
  
  features: {
    contextAwareness: MultiLayerContext;
    conversationHistory: Message[];
    quickActions: Action[];
    suggestionPanel: SuggestionItem[];
  };
  
  layout: {
    defaultWidth: 300;
    maxWidth: 400;
    minWidth: 280;
    collapsible: true;
    position: 'right';
  };
}
```

### 6.2 AI Chat 인터페이스 구조

#### 6.2.1 헤더 영역
```
┌─ 🤖 AI Assistant ─────────────────── [−][⚙] ┐
│ Context: Chapter 3, Elena's journey          │
│ Mode: [Writing] [Research] [Planning] [Edit] │
└──────────────────────────────────────────────┘
```

#### 6.2.2 대화 영역
```typescript
interface ConversationView {
  messages: {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    actions?: QuickAction[];
    codeBlocks?: CodeBlock[];
    suggestions?: Suggestion[];
  }[];
  
  features: {
    markdown: true;
    codeHighlighting: true;
    inlineActions: true;
    copyButton: true;
  };
}
```

#### 6.2.3 컨텍스트 표시 패널
```
┌─ Current Context ────────────────────────────┐
│ 📄 Document: Chapter 3 (60% complete)        │
│ 👥 Active Characters: Elena, Marcus          │
│ 📍 Current Location: Ancient Library         │
│ 🎭 Scene Type: Discovery/Mystery             │
│ 📊 Pacing: Building tension (3/5)           │
│ 🎯 Next Plot Point: Elena finds the book    │
└──────────────────────────────────────────────┘
```

#### 6.2.4 빠른 액션 버튼
```
[💡 Brainstorm] [✍️ Rewrite] [🔍 Research] [📝 Expand]
[🎭 Character] [📍 Setting] [💭 Dialogue] [🎬 Scene]
```

### 6.3 모드별 특화 기능

#### 6.3.1 Writing Mode
```typescript
interface WritingMode {
  features: [
    'continueWriting',      // 이어쓰기
    'expandDescription',    // 묘사 확장
    'improveDialogue',      // 대화 개선
    'suggestTransition',    // 장면 전환
    'checkConsistency',     // 일관성 체크
    'adjustPacing'          // 페이싱 조절
  ];
  
  prompts: {
    starter: "이 장면을 어떻게 발전시킬까요?";
    description: "더 생생한 묘사를 추가해보세요.";
    dialogue: "캐릭터의 목소리를 더 뚜렷하게 만들어봅시다.";
  };
}
```

#### 6.3.2 Research Mode
```typescript
interface ResearchMode {
  features: [
    'webSearch',           // 웹 검색
    'factCheck',           // 사실 확인
    'historicalContext',   // 역사적 맥락
    'culturalDetails',     // 문화적 세부사항
    'scientificAccuracy',  // 과학적 정확성
    'saveToNotes'          // 노트에 저장
  ];
  
  sources: {
    display: 'inline' | 'footnote';
    verification: boolean;
    citations: Citation[];
  };
}
```

#### 6.3.3 Planning Mode
```typescript
interface PlanningMode {
  features: [
    'plotStructure',       // 플롯 구조 분석
    'characterArcs',       // 캐릭터 아크
    'sceneOutline',        // 씬 개요
    'conflictMapping',     // 갈등 구조
    'themeExploration',    // 주제 탐구
    'timelineGeneration'   // 타임라인 생성
  ];
  
  visualizations: {
    storyArc: boolean;
    characterJourney: boolean;
    plotPoints: boolean;
  };
}
```

### 6.4 AI 응답 포맷

#### 6.4.1 구조화된 응답
```typescript
interface AIResponse {
  mainContent: string;
  
  // 선택적 요소들
  codeBlocks?: {
    label: string;
    content: string;
    language: 'prose' | 'dialogue' | 'outline';
    actions: ['apply', 'modify', 'dismiss'];
  }[];
  
  suggestions?: {
    type: 'alternative' | 'improvement' | 'expansion';
    content: string;
    confidence: number;
  }[];
  
  quickActions?: {
    label: string;
    action: () => void;
    icon: string;
  }[];
  
  references?: {
    type: 'character' | 'location' | 'event' | 'external';
    name: string;
    link: string;
  }[];
}
```

---

## 7. 하단 패널 - Terminal Area (신규)

### 7.1 Terminal Area 개요

#### 7.1.1 목적
- IDE의 터미널/출력 영역을 작가 워크플로우에 맞게 재해석
- 실시간 피드백, 진행 상황, 문제 추적 제공
- 비간섭적 정보 표시 (필요시에만 확장)

#### 7.1.2 구조
```typescript
interface TerminalArea {
  tabs: {
    problems: ProblemsTab;
    output: OutputTab;
    timeline: TimelineTab;
    wordCount: WordCountTab;
    publishing: PublishingTab;
    console: ConsoleTab;
  };
  
  layout: {
    defaultHeight: 200;
    minHeight: 100;
    maxHeight: 400;
    collapsible: true;
    position: 'bottom';
  };
  
  behavior: {
    autoShow: 'onProblem' | 'onActivity' | 'manual';
    defaultTab: 'wordCount';
    persistState: true;
  };
}
```

### 7.2 탭별 상세 기능

#### 7.2.1 Problems 탭
```typescript
interface ProblemsTab {
  categories: {
    consistency: {
      icon: '⚠️';
      issues: ConsistencyIssue[];
      severity: 'error' | 'warning' | 'info';
    };
    style: {
      icon: '✍️';
      issues: StyleIssue[];
    };
    grammar: {
      icon: '📝';
      issues: GrammarIssue[];
    };
  };
  
  features: {
    filtering: boolean;
    quickFix: boolean;
    ignoreList: string[];
    autoDetect: boolean;
  };
}

// 예시 문제 표시
"⚠️ Character age inconsistency: Elena is 28 in Ch1 but 25 in Ch3"
"✍️ Repeated phrase: 'suddenly' used 5 times in last 500 words"
"📝 Grammar: Missing comma before coordinating conjunction"
```

#### 7.2.2 Output 탭
```typescript
interface OutputTab {
  streams: {
    ai: AIActivityLog[];
    system: SystemMessage[];
    user: UserAction[];
  };
  
  features: {
    filtering: 'all' | 'ai' | 'system' | 'errors';
    timestamp: boolean;
    verbosity: 'minimal' | 'normal' | 'verbose';
    export: boolean;
  };
}

// 예시 출력
"[14:23:15] AI: Generated 3 alternative opening sentences"
"[14:23:47] System: Auto-save completed"
"[14:24:02] AI: Research query 'medieval library architecture' - 5 results"
```

#### 7.2.3 Timeline 탭 (시각적)
```typescript
interface TimelineTab {
  view: 'chapter' | 'scene' | 'event';
  
  visualization: {
    type: 'linear' | 'parallel' | 'nested';
    zoom: number; // 1-10
    filters: string[];
  };
  
  features: {
    dragAndDrop: boolean;
    multipleTimelines: boolean;
    characterTracking: boolean;
    eventMarkers: boolean;
  };
}

// 시각적 표현
Chapter 1 ●━━━━━━━━━━━━━━━● Day 1-3    [Elena, Marcus]
Chapter 2 ●━━━━━━━━━━━━━━━● Day 3-5    [Elena, Guard]
Chapter 3 ●━━━━━━━○━━━━━━━● Day 5-7    [Elena, Marcus, Keeper]
            └─ 현재 위치 (60%)
```

#### 7.2.4 Word Count 탭
```typescript
interface WordCountTab {
  metrics: {
    session: {
      words: number;
      time: Duration;
      wpm: number;
      goal: number;
    };
    daily: DailyMetrics;
    weekly: WeeklyMetrics;
    project: ProjectMetrics;
  };
  
  visualizations: {
    progressBar: boolean;
    sparkline: boolean;
    heatmap: boolean;
    comparison: boolean;
  };
  
  features: {
    goals: GoalSetting;
    reminders: Notification[];
    export: 'csv' | 'json';
    sharing: boolean;
  };
}
```

#### 7.2.5 Publishing 탭
```typescript
interface PublishingTab {
  platforms: {
    name: string;
    status: 'draft' | 'scheduled' | 'published';
    lastUpdate: Date;
    metrics?: {
      views: number;
      likes: number;
      comments: number;
    };
  }[];
  
  features: {
    multiPlatform: boolean;
    scheduling: boolean;
    versionTracking: boolean;
    readerFeedback: boolean;
  };
}
```

#### 7.2.6 Console 탭 (개발자 모드)
```typescript
interface ConsoleTab {
  purpose: '고급 사용자를 위한 시스템 로그';
  
  logs: {
    level: 'debug' | 'info' | 'warn' | 'error';
    timestamp: Date;
    source: string;
    message: string;
    data?: any;
  }[];
  
  features: {
    filtering: boolean;
    search: boolean;
    export: boolean;
    clear: boolean;
  };
}
```

---

## 8. Status Bar 구성 (신규)

### 8.1 Status Bar 개요

#### 8.1.1 목적
- 최소한의 공간에서 핵심 정보 상시 표시
- 클릭 가능한 인터랙티브 요소
- 현재 상태의 한눈 파악

#### 8.1.2 구성 요소
```typescript
interface StatusBar {
  sections: {
    left: [
      DocumentInfo,      // 현재 문서
      WordCount,         // 단어 수
      SessionTime        // 작업 시간
    ];
    center: [
      WritingMode,       // Traditional/Web Novel
      Language          // 작성 언어
    ];
    right: [
      AIStatus,          // AI 상태
      SyncStatus,        // 동기화 상태
      Notifications      // 알림 개수
    ];
  };
  
  height: 24; // px
  
  interactions: {
    click: (item: StatusBarItem) => void;
    hover: (item: StatusBarItem) => Tooltip;
    rightClick: (item: StatusBarItem) => ContextMenu;
  };
}
```

### 8.2 상세 구성 요소

#### 8.2.1 좌측 영역
```
[📄 Chapter 3] [📝 1,234 words] [⏱️ 23m 45s]
   │              │                │
   │              │                └─ 세션 시간 (클릭: 통계)
   │              └─ 현재 단어 수 (클릭: 목표 설정)
   └─ 현재 문서 (클릭: 빠른 전환)
```

#### 8.2.2 중앙 영역
```
[🎭 Traditional Mode] [🔤 English (US)]
        │                    │
        │                    └─ 언어 설정 (클릭: 언어 변경)
        └─ 작성 모드 (클릭: 모드 전환)
```

#### 8.2.3 우측 영역
```
[⚡ AI: Active] [☁️ Saved] [🔔 3]
      │             │         │
      │             │         └─ 알림 (클릭: 알림 패널)
      │             └─ 저장 상태 (클릭: 버전 기록)
      └─ AI 상태 (클릭: AI 설정)
```

---

## 9. 고급 기능 (신규 추가)

### 9.1 Command Palette (Cmd+K)

#### 9.1.1 개요
VSCode 스타일의 명령 팔레트로 모든 기능에 빠른 접근

```typescript
interface CommandPalette {
  trigger: 'Cmd+K' | 'Ctrl+K';
  
  categories: {
    file: FileCommands[];
    edit: EditCommands[];
    view: ViewCommands[];
    ai: AICommands[];
    project: ProjectCommands[];
    writing: WritingCommands[];
  };
  
  features: {
    fuzzySearch: boolean;
    recentCommands: Command[];
    customShortcuts: Map<string, Command>;
    contextualSuggestions: boolean;
  };
}

// 명령 예시
"> New Chapter"
"> Find Character: Elena"
"> AI: Improve This Paragraph"
"> Change to Web Novel Mode"
"> Export to Markdown"
"> Show Timeline"
```

### 9.2 Split View

#### 9.2.1 분할 모드
```typescript
interface SplitView {
  modes: {
    vertical: '좌우 분할';
    horizontal: '상하 분할';
    grid: '2x2 그리드';
  };
  
  use_cases: [
    '챕터 비교',
    '아웃라인과 본문 동시 보기',
    '이전 챕터 참조하며 작성',
    '번역 작업'
  ];
  
  features: {
    syncScroll: boolean;
    independentState: boolean;
    dragResize: boolean;
  };
}
```

### 9.3 Minimap

#### 9.3.1 에디터 미니맵
```typescript
interface Minimap {
  position: 'right';
  width: 120; // px
  
  features: {
    textPreview: boolean;
    sectionMarkers: boolean;
    searchHighlight: boolean;
    clickNavigation: boolean;
  };
  
  markers: {
    chapters: '파란색 라인';
    scenes: '회색 라인';
    comments: '노란색 점';
    problems: '빨간색 점';
  };
}
```

### 9.4 Version Control UI

#### 9.4.1 버전 관리 인터페이스
```typescript
interface VersionControl {
  features: {
    autoSave: AutoSaveConfig;
    manualCheckpoints: Checkpoint[];
    comparison: DiffView;
    restore: RestoreFunction;
  };
  
  ui: {
    timeline: '우측 패널 또는 별도 탭';
    diffView: '변경사항 하이라이트';
    annotations: '누가, 언제 변경했는지';
  };
  
  triggers: {
    beforeMajorChange: boolean;
    chapterComplete: boolean;
    dailyBackup: boolean;
  };
}
```

### 9.5 Focus Mode (Zen Mode)

#### 9.5.1 집중 모드
```typescript
interface FocusMode {
  trigger: 'Cmd+Shift+F' | 'F11';
  
  hides: [
    'all sidebars',
    'terminal area',
    'status bar (optional)',
    'toolbar'
  ];
  
  keeps: [
    'editor',
    'ghost text',
    'word count (floating)',
    'save indicator'
  ];
  
  customization: {
    backgroundColor: Color;
    fontIncrease: number;
    typewriterMode: boolean;
    ambientSounds: boolean;
  };
}
```

---

## 10. AI 기능 고도화 (기존 + 확장)

### 10.1 통합 AI 시스템

#### 10.1.1 AI 컴포넌트 관계
```typescript
interface IntegratedAISystem {
  components: {
    ghostText: GhostTextEngine;
    chatAssistant: AIChatAssistant;
    contextEngine: ContextAnalyzer;
    learningSystem: PersonalizationEngine;
  };
  
  coordination: {
    sharedContext: MultiLayerContext;
    unifiedHistory: ConversationHistory;
    consistentSuggestions: boolean;
    crossReference: boolean;
  };
}
```

#### 10.1.2 Ghost Text와 Chat Assistant 연동
```typescript
class AICoordinator {
  onGhostTextRejection(suggestion: GhostText) {
    // Ghost Text 거절시 Chat Assistant에서 대안 제시
    this.chatAssistant.showAlternatives({
      original: suggestion,
      context: this.currentContext,
      reason: this.inferRejectionReason()
    });
  }
  
  onChatSuggestionApply(content: string) {
    // Chat 제안 적용시 Ghost Text 학습
    this.ghostText.learn({
      accepted: content,
      context: this.currentContext,
      source: 'chat'
    });
  }
}
```

### 10.2 컨텍스트 인식 AI 시스템 (확장)

#### 10.2.1 다층 컨텍스트 모델
```typescript
interface ContextLayers {
  immediate: {
    currentSentence: string;
    currentParagraph: string;
    cursorPosition: Position;
    recentEdits: Edit[];
  };
  local: {
    currentScene: Scene;
    activeCharacters: Character[];
    sceneType: SceneType;
    emotionalTone: Tone;
  };
  document: {
    chapterSummary: string;
    characterArcs: CharacterArc[];
    plotPoints: PlotPoint[];
    writingStyle: StyleAnalysis;
  };
  project: {
    genre: Genre;
    targetAudience: Audience;
    worldRules: Rule[];
    characterRelationships: Relationship[];
    themes: Theme[];
  };
  user: {
    writingPatterns: Pattern[];
    preferences: Preferences;
    schedule: WritingSchedule;
    goals: Goal[];
  };
}
```

---

## 11. 기술 아키텍처 (업데이트)

### 11.1 프론트엔드 아키텍처

#### 11.1.1 컴포넌트 계층 구조
```typescript
interface AppArchitecture {
  layout: {
    app: AppContainer;
    header: HeaderBar;
    toolbar: Toolbar;
    sidebars: {
      left: CardSystemContainer;
      right: AIChatContainer;
    };
    editor: EditorContainer;
    terminal: TerminalContainer;
    statusBar: StatusBarContainer;
  };
  
  state: {
    global: GlobalStateManager;
    layout: LayoutStateManager;
    editor: EditorStateManager;
    ai: AIStateManager;
    project: ProjectStateManager;
  };
  
  services: {
    ai: AIService;
    sync: SyncService;
    export: ExportService;
    analytics: AnalyticsService;
  };
}
```

#### 11.1.2 상태 관리 구조 (확장)
```typescript
interface AppState {
  // 레이아웃 상태
  layout: {
    leftSidebar: SidebarState;
    rightSidebar: SidebarState;
    terminal: TerminalState;
    splitView: SplitViewState;
    focusMode: boolean;
  };
  
  // 사이드바 상태
  sidebar: {
    width: number;
    isCollapsed: boolean;
    activeCards: string[];
    cardStates: Record<string, CardState>;
  };
  
  // AI Chat 상태
  aiChat: {
    visible: boolean;
    mode: AIMode;
    conversation: Message[];
    context: ContextLayers;
    suggestions: Suggestion[];
  };
  
  // Terminal 상태
  terminal: {
    visible: boolean;
    height: number;
    activeTab: string;
    tabStates: Record<string, TabState>;
  };
  
  // 에디터 상태
  editor: {
    currentDocument: string;
    cursorPosition: Position;
    selectionRange?: Range;
    ghostTextVisible: boolean;
    currentPhase: CreationPhase;
    splitViews: SplitViewConfig[];
  };
  
  // 프로젝트 상태
  project: {
    metadata: ProjectMetadata;
    documents: Document[];
    characters: Character[];
    worldBuilding: WorldElement[];
    outline: OutlineNode[];
    versions: Version[];
  };
  
  // AI 상태
  ai: {
    currentSuggestion?: Suggestion;
    conversationHistory: Message[];
    contextLayers: ContextLayers;
    learningProfile: WriterProfile;
    activeMode: AIMode;
  };
}
```

### 11.2 AI 서비스 아키텍처 (확장)

#### 11.2.1 다중 AI 모델 통합
```typescript
interface AIServiceLayer {
  primary: {
    provider: 'OpenAI';
    model: 'gpt-4-turbo';
    usage: 'ghostText, chat, general';
    fallback: 'gpt-3.5-turbo';
  };
  secondary: {
    provider: 'Anthropic';
    model: 'claude-3.5-sonnet';
    usage: 'deep analysis, consistency checking';
    fallback: 'claude-3-haiku';
  };
  specialized: {
    embedding: 'OpenAI text-embedding-3';
    classification: 'local fine-tuned model';
    style: 'custom literature model';
    grammar: 'LanguageTool API';
  };
  local: {
    caching: 'Redis';
    vectorDB: 'Pinecone';
    analytics: 'PostHog';
  };
}
```

---

## 12. 개발 로드맵 및 우선순위 (업데이트)

### 12.1 Phase 1: 핵심 레이아웃 + 카드 시스템 (4주)

#### Week 1-2: 레이아웃 기반
```typescript
const phase1Tasks = [
  {
    task: 'Complete Layout Architecture',
    priority: 'P0',
    components: ['Header', 'Sidebars', 'Editor', 'Terminal', 'StatusBar'],
    acceptance: '전체 레이아웃 반응형 동작'
  },
  {
    task: 'Card Layout System',
    priority: 'P0',
    components: ['BaseCard', 'CardContainer', 'AdaptiveLayout'],
    acceptance: '4개 카드 기본 표시 + 확장/축소'
  },
  {
    task: 'Basic Editor + Ghost Text',
    priority: 'P0',
    features: ['Rich text editing', 'Ghost text suggestions', 'Auto-save'],
    acceptance: '기본 에디터 + Ghost Text Tab 적용'
  }
];
```

#### Week 3-4: AI Chat 기초
```typescript
const phase1bTasks = [
  {
    task: 'AI Chat Assistant UI',
    priority: 'P0',
    features: ['Chat interface', 'Context display', 'Mode switching'],
    acceptance: '기본 대화 + 컨텍스트 표시'
  },
  {
    task: 'Terminal Area',
    priority: 'P1',
    features: ['Tab system', 'Word count', 'Problems'],
    acceptance: '탭 전환 + 기본 정보 표시'
  },
  {
    task: 'Status Bar',
    priority: 'P1',
    features: ['Info display', 'Interactive elements'],
    acceptance: '클릭 가능한 상태 정보'
  }
];
```

### 12.2 Phase 2: AI 고도화 + 고급 기능 (4주)

#### Week 5-6: AI 통합
```typescript
const phase2Tasks = [
  {
    task: 'AI Mode Integration',
    priority: 'P0',
    features: ['Writing/Research/Planning modes', 'Context awareness'],
    acceptance: '모드별 특화 기능 + 컨텍스트 연동'
  },
  {
    task: 'Command Palette',
    priority: 'P1',
    features: ['Fuzzy search', 'All commands', 'Shortcuts'],
    acceptance: 'Cmd+K로 모든 기능 접근'
  },
  {
    task: 'Advanced Terminal Features',
    priority: 'P1',
    features: ['Timeline viz', 'Publishing', 'Output logs'],
    acceptance: '모든 탭 완성'
  }
];
```

#### Week 7-8: 고급 에디터 기능
```typescript
const phase2bTasks = [
  {
    task: 'Split View',
    priority: 'P1',
    features: ['Vertical/Horizontal split', 'Sync scroll'],
    acceptance: '다중 문서 동시 편집'
  },
  {
    task: 'Version Control UI',
    priority: 'P2',
    features: ['Timeline', 'Diff view', 'Restore'],
    acceptance: '버전 비교 및 복원'
  },
  {
    task: 'Focus Mode',
    priority: 'P2',
    features: ['Distraction-free', 'Customization'],
    acceptance: '집중 모드 전환'
  }
];
```

### 12.3 Phase 3: 차별화 + 완성도 (4주)

#### Week 9-10: 사용자 모드 + 개인화
```typescript
const phase3Tasks = [
  {
    task: 'Traditional vs Web Novel Mode',
    priority: 'P1',
    features: ['Mode-specific UI', 'Workflow optimization'],
    acceptance: '모드별 최적화 완성'
  },
  {
    task: 'AI Personalization',
    priority: 'P1',
    features: ['Learning system', 'Style adaptation'],
    acceptance: '개인화된 제안'
  },
  {
    task: 'Minimap',
    priority: 'P2',
    features: ['Document overview', 'Navigation'],
    acceptance: '미니맵 네비게이션'
  }
];
```

#### Week 11-12: 최적화 + 마무리
```typescript
const phase3bTasks = [
  {
    task: 'Performance Optimization',
    priority: 'P0',
    features: ['Large document handling', 'AI response time'],
    acceptance: '대용량 프로젝트 원활 동작'
  },
  {
    task: 'Polish & Animations',
    priority: 'P1',
    features: ['Smooth transitions', 'Micro-interactions'],
    acceptance: '부드러운 UX'
  },
  {
    task: 'Onboarding & Help',
    priority: 'P1',
    features: ['Interactive tutorial', 'Help system'],
    acceptance: '초보자 친화적'
  }
];
```

---

## 13. 성공 지표 및 검증 방법 (업데이트)

### 13.1 AI Chat Assistant 성공 지표

#### 13.1.1 사용성 지표
```typescript
interface AIChatMetrics {
  engagement: {
    messagesPerSession: number;      // 목표: 10+
    chatUtilizationRate: number;     // 목표: 80%
    modesSwitchingRate: number;      // 모드 전환 빈도
  };
  
  effectiveness: {
    suggestionAcceptanceRate: number; // 목표: 40%
    taskCompletionRate: number;       // 목표: 70%
    contextAccuracy: number;          // 목표: 85%
  };
  
  satisfaction: {
    helpfulnessScore: number;         // 1-5 scale, 목표: 4.2+
    responseRelevance: number;        // 목표: 90%
    nps: number;                      // 목표: 50+
  };
}
```

### 13.2 Terminal Area 성공 지표

#### 13.2.1 활용도 지표
```typescript
interface TerminalMetrics {
  usage: {
    tabActivationRate: Record<string, number>;
    averageSessionTime: number;
    problemResolutionRate: number;
  };
  
  effectiveness: {
    problemDetectionAccuracy: number;  // 목표: 95%
    wordCountGoalAchievement: number; // 목표: 70%
    publishingSuccessRate: number;    // 목표: 98%
  };
}
```

### 13.3 전체 레이아웃 효과성

#### 13.3.1 레이아웃 지표
```typescript
interface LayoutMetrics {
  efficiency: {
    taskCompletionTime: number;       // 기존 대비 -30%
    contextSwitchingTime: number;     // 목표: <2초
    featureDiscoverability: number;   // 목표: 90%
  };
  
  customization: {
    layoutCustomizationRate: number;  // 사용자 설정 변경
    preferredConfiguration: Config[]; // 선호 레이아웃 패턴
    modeUtilization: Record<string, number>;
  };
}
```

---

## 14. 위험 요소 및 대응 방안 (업데이트)

### 14.1 AI Chat 복잡성

**위험**: AI Chat과 Ghost Text의 중복/혼란
- **대응**: 
  - 명확한 역할 구분 (즉각 제안 vs 대화형 도움)
  - 통합된 AI 컨텍스트 관리
  - 사용자 교육 콘텐츠

**위험**: 과도한 AI 의존성
- **대응**:
  - AI 사용 통계 대시보드
  - 창의성 지표 추적
  - "AI-free" 작성 모드 제공

### 14.2 레이아웃 복잡성

**위험**: 너무 많은 패널로 인한 산만함
- **대응**:
  - 프로그레시브 디스클로저 철저히 적용
  - 컨텍스트 기반 자동 숨김
  - 사용자별 기본 레이아웃 저장

**위험**: 작은 화면에서의 사용성
- **대응**:
  - 반응형 디자인 우선순위
  - 모바일 전용 간소화 뷰
  - 핵심 기능 우선 표시

### 14.3 성능 위험

**위험**: 다중 AI 요청으로 인한 지연
- **대응**:
  - 요청 큐잉 및 우선순위 관리
  - 로컬 캐싱 적극 활용
  - 점진적 응답 스트리밍

---

## 15. 결론

### 15.1 핵심 혁신 요소 (v2.1)
1. **통합 레이아웃 아키텍처**: Header + Sidebars + Editor + Terminal + Status Bar
2. **AI Chat Assistant**: Cursor/Kiro 스타일의 대화형 AI 통합
3. **Terminal Area**: 작가 워크플로우에 최적화된 정보 패널
4. **고급 IDE 기능**: Command Palette, Split View, Version Control
5. **완전한 AI 통합**: Ghost Text + Chat + Context의 유기적 연동

### 15.2 차별화 가치 (강화)
- **개발자 도구의 장점을 창작에 적용**: IDE의 생산성을 작가에게
- **AI-Native 설계**: AI가 부가기능이 아닌 핵심 워크플로우
- **적응형 인터페이스**: 작가의 현재 작업에 맞춰 자동 최적화
- **전문가 수준 도구**: 초보자도 쉽게, 전문가는 더 강력하게

### 15.3 구현 우선순위
1. **핵심 레이아웃 구조** (Week 1-2)
2. **카드 시스템 + 기본 AI Chat** (Week 3-4)
3. **Terminal Area + 고급 AI** (Week 5-6)
4. **차별화 기능 + 최적화** (Week 7-12)

---

**이 PRD v2.1은 사용자 피드백과 최신 AI 도구 트렌드를 반영하여 지속적으로 업데이트됩니다.**