# SonnetryAI - 제품 요구사항 명세서 (PRD) v2.0
*최종 수정일: 2025년 1월 21일*

---

## 1. 문서 개요

### 1.1 문서 정보
- **제품명**: SonnetryAI
- **도메인**: sonnetry.ai
- **문서 버전**: 2.0
- **작성자**: Product Management Team
- **대상 독자**: 개발팀, 디자인팀, QA팀, 경영진

### 1.2 문서 목적
본 PRD는 KIRO IDE 분석과 실제 작가 워크플로우 연구를 바탕으로 SonnetryAI의 MVP 개발을 위한 상세 요구사항을 정의합니다. 특히 카드 기반 사이드바 구조와 프로그레시브 디스클로저 아키텍처를 중심으로 합니다.

### 1.3 제품 비전
"작가들이 개발자만큼 체계적이고 효율적으로 창작할 수 있도록 돕는 AI 기반 글쓰기 IDE"

---

## 2. 핵심 인사이트 및 설계 원칙

### 2.1 KIRO IDE에서 학습한 핵심 원칙
1. **Structure Before Speed**: 체계적 프로세스를 강제하면서도 사용성 유지
2. **Progressive Disclosure**: 복잡한 기능을 단계적으로 노출
3. **Context-Aware Interface**: 현재 작업에 따라 관련 도구 자동 표시
4. **Cognitive Load Reduction**: 필요한 정보만 적절한 시점에 제공

### 2.2 작가 워크플로우 핵심 발견사항
- **2단계 도구 패턴**: 초고(Scrivener) → 최종고(Word)
- **참조 정보 우선순위**: 캐릭터 정보 > 이전 씬 > 연구 자료 > 타임라인
- **웹소설 vs 전통소설**: 출간 빈도와 피드백 통합 방식의 극명한 차이
- **인터럽션 민감성**: 탭 전환이나 화면 변경을 극도로 기피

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

### 3.2 Secondary Persona: "웹소설 작가 김민수"
- **배경**: 전업 웹소설 작가, 28세
- **작업 패턴**: 일일 연재, 1,000-3,000자/일
- **현재 도구**: Word + Notion (캐릭터 관리)
- **핵심 니즈**:
  - 빠른 콘텐츠 생성과 일정 관리
  - 독자 피드백 실시간 반영
  - 멀티 플랫폼 연재 관리

---

## 4. 핵심 기능 설계

### 4.1 카드 기반 사이드바 시스템

#### 4.1.1 적응형 4섹션 구조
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

#### 4.1.2 프로그레시브 디스클로저 구현
**3단계 확장 레벨**:
- **Level 1 (280px)**: 전체 정보 + 상세 컨트롤
- **Level 2 (200px)**: 핵심 정보 + 아이콘
- **Level 3 (56px)**: 아이콘만 + 호버 툴팁

**자동 축소/확장 조건**:
```typescript
interface AdaptiveWidthConfig {
  autoCollapse: {
    onInactivity: '5분 미사용시';
    onEditorFocus: '에디터 집중 모드시';
    onSmallScreen: '화면 너비 < 1200px';
  };
  smartExpansion: {
    onCharacterMention: '캐릭터명 타이핑시 Character 카드 확장';
    onLocationWrite: '장소 묘사시 Location 카드 확장';
    onPlanning: '아웃라인 작업시 Planning 카드 확장';
  };
}
```

### 4.2 KIRO 스타일 워크플로우 시스템

#### 4.2.1 4단계 창작 워크플로우
KIRO의 Requirements → Design → Tasks를 작가용으로 변환:

```mermaid
graph LR
    A[Research Phase] --> B[Outline Phase]
    B --> C[Writing Phase]
    C --> D[Editing Phase]
    D --> E[Publishing Phase]
    
    A --> |컨텍스트 유지| C
    B --> |구조 참조| C
    C --> |일관성 체크| D
```

**각 단계별 도구 활성화**:
- **Research**: Web Clipper, Reference Manager, Brainstorming Tools
- **Outline**: Plot Structure, Chapter Planner, Character Arcs
- **Writing**: Ghost Text, AI Assistant, Quick Reference
- **Editing**: Consistency Checker, Style Analyzer, Version Compare
- **Publishing**: Format Export, Platform Integration, Distribution Tools

#### 4.2.2 스마트 컨텍스트 전환
```typescript
interface ContextualDisplay {
  currentPhase: 'research' | 'outline' | 'writing' | 'editing';
  activeTools: Tool[];
  suggestedNext: Action[];
  backgroundTasks: Task[];
}

// 예시: 글쓰기 단계에서 캐릭터명 입력시
onCharacterMention(characterName: string) {
  // Story Elements 카드 자동 확장
  expandCard('story-elements');
  // 해당 캐릭터 정보 하이라이트
  highlightCharacter(characterName);
  // 관련 정보 빠른 접근 제공
  showQuickInfo({
    character: getCharacterProfile(characterName),
    relationships: getRelatedCharacters(characterName),
    lastAppearance: getLastMention(characterName)
  });
}
```

### 4.3 향상된 Ghost Text 시스템

#### 4.3.1 다단계 제안 시스템
기존 단순 문장 완성에서 **구조적 제안**으로 확장:

```typescript
interface EnhancedGhostText {
  levels: {
    sentence: string;        // 기본: 다음 문장
    paragraph: string;       // 확장: 문단 완성
    scene: string;          // 고급: 씬 전개
    transition: string;     // 전문: 장면 전환
  };
  context: {
    characterVoice: boolean; // 캐릭터 말투 일관성
    plotConsistency: boolean; // 플롯 연속성
    paceMatching: boolean;   // 페이싱 매칭
  };
  triggers: {
    dialogueTag: '"';        // 대화 입력시
    actionScene: '[액션]';    // 액션 씬 표시시
    description: '[묘사]';   // 묘사 영역 표시시
  };
}
```

#### 4.3.2 컨텍스트 인식 제안
```typescript
// 캐릭터 대화 중 감지
if (isDialogue(currentLine)) {
  const character = getCurrentSpeaker();
  ghostText = generateDialogue({
    character: character.profile,
    mood: scene.mood,
    relationships: character.relationships,
    previousDialogue: getRecentDialogue(character.name)
  });
}

// 액션 씬 감지
if (isActionScene(currentChapter)) {
  ghostText = generateAction({
    pacing: 'fast',
    tensionLevel: getCurrentTension(),
    charactersPresent: getActiveCharacters()
  });
}
```

### 4.4 차별화된 사용자 모드

#### 4.4.1 Traditional Novel Mode
**특징**: 깊이 있는 기획과 수정에 최적화
```typescript
interface TraditionalMode {
  features: {
    deepCharacterDevelopment: true;
    plotStructureTools: true;
    worldBuildingCanvas: true;
    multiPOVManagement: true;
    versionControl: 'advanced';
  };
  sidebar: {
    defaultExpanded: ['planning', 'story-elements'];
    autoCollapse: false;
    quickActions: ['outline-view', 'character-sheet', 'timeline'];
  };
  writingAssistance: {
    ghostTextStyle: 'literary';
    suggestionFrequency: 'conservative';
    consistencyChecking: 'strict';
  };
}
```

#### 4.4.2 Web Novel Mode
**특징**: 빠른 생산과 연재 관리에 최적화
```typescript
interface WebNovelMode {
  features: {
    dailyQuotaTracking: true;
    readerEngagementTools: true;
    multiPlatformPublishing: true;
    chapterHookOptimizer: true;
    serialization: 'optimized';
  };
  sidebar: {
    defaultExpanded: ['writing', 'research'];
    autoCollapse: true;
    quickActions: ['word-count', 'publish-schedule', 'reader-stats'];
  };
  writingAssistance: {
    ghostTextStyle: 'engaging';
    suggestionFrequency: 'frequent';
    hookGeneration: true;
  };
}
```

---

## 5. 사용자 인터페이스 설계

### 5.1 카드 기반 사이드바 상세 설계

#### 5.1.1 Writing 카드
```typescript
interface WritingCard {
  header: {
    icon: '📝';
    title: 'Writing';
    status: CurrentStatus;
  };
  content: {
    currentDocument: {
      title: string;
      progress: ProgressBar;
      wordCount: number;
      lastSaved: timestamp;
    };
    recentDocuments: Document[];
    quickActions: {
      newChapter: () => void;
      continueLastWork: () => void;
      wordCountGoal: () => void;
    };
  };
  expandedContent: {
    allDocuments: Document[];
    writingStatistics: Stats;
    sessionTracker: SessionInfo;
  };
}
```

#### 5.1.2 Story Elements 카드
```typescript
interface StoryElementsCard {
  header: {
    icon: '🎭';
    title: 'Story Elements';
    counts: {
      characters: number;
      locations: number;
      items: number;
    };
  };
  content: {
    quickAccess: {
      mainCharacters: Character[];
      currentLocation: Location;
      recentlyUsed: Element[];
    };
    visualConnections: RelationshipMap;
  };
  expandedContent: {
    fullCharacterDatabase: Character[];
    worldMap: InteractiveMap;
    timelineView: Timeline;
    relationshipGraph: Graph;
  };
}
```

### 5.2 스마트 레이아웃 시스템

#### 5.2.1 동적 레이아웃 조정
```css
.sidebar-layout {
  /* 기본 3단계 너비 */
  --width-expanded: 280px;
  --width-compressed: 200px;
  --width-collapsed: 56px;
  
  /* 컨텍스트별 자동 조정 */
  &.context-character {
    --primary-card: 'story-elements';
    --secondary-card: 'planning';
  }
  
  &.context-plotting {
    --primary-card: 'planning';
    --secondary-card: 'writing';
  }
  
  &.context-research {
    --primary-card: 'research';
    --secondary-card: 'story-elements';
  }
}

.card {
  /* 카드별 개별 확장/축소 */
  &.primary { min-height: 300px; }
  &.secondary { min-height: 200px; }
  &.tertiary { min-height: 100px; }
  &.collapsed { height: 48px; }
}
```

#### 5.2.2 인터랙션 패턴
```typescript
interface CardInteractions {
  expansion: {
    hover: 'preview-content';
    click: 'toggle-expanded';
    doubleClick: 'maximize-card';
    rightClick: 'context-menu';
  };
  dragDrop: {
    reorderCards: boolean;
    dragToEditor: boolean;
    dropFromExternal: boolean;
  };
  keyboard: {
    'Cmd+1': 'focus-writing-card';
    'Cmd+2': 'focus-story-elements-card';
    'Cmd+3': 'focus-planning-card';
    'Cmd+4': 'focus-research-card';
    'Cmd+B': 'toggle-sidebar';
  };
}
```

---

## 6. AI 기능 고도화

### 6.1 컨텍스트 인식 AI 시스템

#### 6.1.1 다층 컨텍스트 모델
```typescript
interface ContextLayers {
  immediate: {
    currentSentence: string;
    currentParagraph: string;
    cursorPosition: Position;
  };
  local: {
    currentScene: Scene;
    activeCharacters: Character[];
    sceneType: 'dialogue' | 'action' | 'description' | 'transition';
  };
  document: {
    chapterSummary: string;
    characterArcs: CharacterArc[];
    plotPoints: PlotPoint[];
  };
  project: {
    genre: Genre;
    writingStyle: Style;
    worldRules: Rule[];
    characterRelationships: Relationship[];
  };
}
```

#### 6.1.2 Phase-Aware AI 어시스턴트
각 창작 단계별로 특화된 AI 동작:

**Research Phase AI**:
```typescript
const researchAssistant = {
  functions: [
    'webSearch',           // 자동 웹 검색
    'factChecking',        // 팩트 체킹
    'sourceManagement',    // 출처 관리
    'topicExpansion'       // 주제 확장 제안
  ],
  prompts: {
    suggestion: "이 주제에 대해 더 조사해볼 만한 관련 영역은...",
    verification: "이 정보의 정확성을 확인해드릴까요?",
    organization: "수집한 자료를 어떻게 정리하시겠습니까?"
  }
};
```

**Writing Phase AI**:
```typescript
const writingAssistant = {
  functions: [
    'ghostText',           // 문장 자동완성
    'sceneExpansion',      // 씬 확장 제안
    'dialoguePolish',      // 대화 다듬기
    'transitionSuggestion' // 장면 전환 제안
  ],
  prompts: {
    momentum: "이 씬을 더 역동적으로 만들려면...",
    character: "이 캐릭터의 반응이 자연스럽게 느껴지지 않네요.",
    pacing: "여기서 속도를 조절해보는 것은 어떨까요?"
  }
};
```

### 6.2 개인화 학습 시스템

#### 6.2.1 작가별 스타일 학습
```typescript
interface WriterProfile {
  writingStyle: {
    averageSentenceLength: number;
    vocabularyLevel: 'simple' | 'intermediate' | 'complex';
    preferredPOV: 'first' | 'third-limited' | 'third-omniscient';
    dialogueStyle: 'formal' | 'casual' | 'distinctive';
  };
  preferences: {
    ghostTextFrequency: number;
    suggestionTypes: string[];
    autoCorrections: boolean;
  };
  patterns: {
    productiveHours: TimeRange[];
    averageSessionLength: number;
    wordCountGoals: number;
  };
}
```

#### 6.2.2 적응형 제안 시스템
```typescript
class AdaptiveSuggestionEngine {
  adjustToWriter(writerProfile: WriterProfile) {
    // 작가 스타일에 맞춰 제안 조정
    if (writerProfile.writingStyle.vocabularyLevel === 'complex') {
      this.suggestionStyle = 'literary';
      this.vocabularyRange = 'expanded';
    }
    
    // 선호도에 따른 빈도 조절
    this.suggestionFrequency = writerProfile.preferences.ghostTextFrequency;
    
    // 거절 패턴 학습
    this.learnFromRejections(writerProfile.rejectionPatterns);
  }
  
  contextualSuggestion(context: WritingContext): Suggestion {
    // 현재 컨텍스트 + 개인 스타일 조합
    return this.generateSuggestion({
      context: context,
      style: this.writerProfile.writingStyle,
      recentAcceptedSuggestions: this.recentHistory
    });
  }
}
```

---

## 7. 기술 아키텍처

### 7.1 프론트엔드 아키텍처

#### 7.1.1 카드 기반 컴포넌트 구조
```typescript
// 카드 시스템 기본 구조
interface CardSystem {
  cards: {
    writing: WritingCard;
    storyElements: StoryElementsCard;
    planning: PlanningCard;
    research: ResearchCard;
  };
  layout: {
    arrangement: 'vertical' | 'horizontal';
    spacing: number;
    expandedCard?: string;
  };
  state: {
    visibility: Record<string, boolean>;
    expansion: Record<string, 'collapsed' | 'compact' | 'expanded'>;
    order: string[];
  };
}

// 카드 컴포넌트 기본 구조
abstract class BaseCard {
  abstract header: CardHeader;
  abstract content: CardContent;
  abstract expandedContent?: CardContent;
  
  expand(): void;
  collapse(): void;
  toggleExpansion(): void;
  updateContent(data: any): void;
}
```

#### 7.1.2 상태 관리 구조
```typescript
// Zustand 기반 상태 관리
interface AppState {
  // 사이드바 상태
  sidebar: {
    width: number;
    isCollapsed: boolean;
    activeCards: string[];
    cardStates: Record<string, CardState>;
  };
  
  // 에디터 상태
  editor: {
    currentDocument: string;
    cursorPosition: Position;
    selectionRange?: Range;
    ghostTextVisible: boolean;
    currentPhase: CreationPhase;
  };
  
  // 프로젝트 상태
  project: {
    metadata: ProjectMetadata;
    documents: Document[];
    characters: Character[];
    worldBuilding: WorldElement[];
    outline: OutlineNode[];
  };
  
  // AI 상태
  ai: {
    currentSuggestion?: Suggestion;
    conversationHistory: Message[];
    contextLayers: ContextLayers;
    learningProfile: WriterProfile;
  };
}
```

### 7.2 AI 서비스 아키텍처

#### 7.2.1 다중 AI 모델 통합
```typescript
interface AIServiceLayer {
  primary: {
    provider: 'OpenAI';
    model: 'gpt-4-turbo';
    usage: 'ghostText, general chat';
  };
  secondary: {
    provider: 'Anthropic';
    model: 'claude-3.5-sonnet';
    usage: 'consistency checking, analysis';
  };
  specialized: {
    embedding: 'OpenAI text-embedding-3';
    classification: 'local fine-tuned model';
    style: 'custom literature model';
  };
}

class AIOrchestrator {
  routeRequest(request: AIRequest): Promise<AIResponse> {
    switch (request.type) {
      case 'ghost-text':
        return this.primary.complete(request);
      case 'consistency-check':
        return this.secondary.analyze(request);
      case 'style-analysis':
        return this.specialized.style.evaluate(request);
    }
  }
}
```

#### 7.2.2 컨텍스트 압축 시스템
```typescript
class ContextCompressor {
  compress(context: FullContext): CompressedContext {
    return {
      essential: this.extractEssentials(context),
      recent: this.getRecentActivity(context, 500),
      relevant: this.findRelevantElements(context),
      compressed: this.semanticCompression(context)
    };
  }
  
  // 토큰 최적화를 위한 지능적 압축
  semanticCompression(context: any): string {
    // 중요도 기반 정보 압축
    // 반복 내용 제거
    // 핵심 키워드 추출
  }
}
```

---

## 8. 개발 로드맵 및 우선순위

### 8.1 Phase 1: 카드 기반 MVP (4주)

#### Week 1-2: 기본 카드 시스템
```typescript
// 개발 우선순위
const phase1Tasks = [
  {
    task: 'Card Layout System',
    priority: 'P0',
    components: ['BaseCard', 'CardContainer', 'AdaptiveLayout'],
    acceptance: '4개 카드 기본 표시 + 확장/축소'
  },
  {
    task: 'Writing Card',
    priority: 'P0',
    features: ['현재 문서 표시', '진행률', '빠른 액세스'],
    acceptance: '문서 전환 + 워드카운트 표시'
  },
  {
    task: 'Basic Ghost Text',
    priority: 'P0',
    features: ['문장 완성', 'Tab 수락', '기본 컨텍스트'],
    acceptance: '500ms 후 제안 + Tab 적용'
  }
];
```

#### Week 3-4: 컨텍스트 인식
```typescript
const phase1bTasks = [
  {
    task: 'Context Detection',
    priority: 'P1',
    features: ['캐릭터명 감지', '장면 타입 분류', '스마트 확장'],
    acceptance: '캐릭터 입력시 Story Elements 카드 자동 확장'
  },
  {
    task: 'Story Elements Card',
    priority: 'P1',
    features: ['캐릭터 목록', '빠른 참조', '관계 표시'],
    acceptance: '캐릭터 프로필 CRUD + 빠른 검색'
  }
];
```

### 8.2 Phase 2: 지능형 기능 (4주)

#### Week 5-6: AI 고도화
```typescript
const phase2Tasks = [
  {
    task: 'Multi-level Ghost Text',
    priority: 'P0',
    features: ['문장/문단/씬 레벨', '컨텍스트 인식', '스타일 매칭'],
    acceptance: '3단계 제안 + 개인화 학습'
  },
  {
    task: 'Planning Card',
    priority: 'P1',
    features: ['아웃라인 뷰', '플롯 포인트', '진행률 추적'],
    acceptance: '드래그앤드롭 아웃라인 + 진행률 시각화'
  }
];
```

#### Week 7-8: 고급 워크플로우
```typescript
const phase2bTasks = [
  {
    task: 'Phase-Aware Interface',
    priority: 'P1',
    features: ['4단계 워크플로우', '도구 자동 전환', '진행 가이드'],
    acceptance: 'Research→Outline→Writing→Editing 자동 전환'
  },
  {
    task: 'Research Card',
    priority: 'P2',
    features: ['웹 클리핑', '참고 자료', '아이디어 노트'],
    acceptance: '외부 링크 저장 + 빠른 참조'
  }
];
```

### 8.3 Phase 3: 차별화 기능 (4주)

#### Week 9-10: 사용자 모드
```typescript
const phase3Tasks = [
  {
    task: 'Traditional vs Web Novel Mode',
    priority: 'P1',
    features: ['모드별 UI 최적화', '기능 세트 차별화', '워크플로우 조정'],
    acceptance: '모드 전환 + 각 모드별 최적화된 인터페이스'
  },
  {
    task: 'Advanced AI Context',
    priority: 'P1',
    features: ['다층 컨텍스트', '개인화 학습', '스타일 적응'],
    acceptance: '사용자별 맞춤 제안 + 스타일 학습'
  }
];
```

#### Week 11-12: 완성도
```typescript
const phase3bTasks = [
  {
    task: 'Performance Optimization',
    priority: 'P0',
    features: ['카드 가상화', '지연 로딩', '메모리 최적화'],
    acceptance: '1000+ 문서 프로젝트 원활 동작'
  },
  {
    task: 'User Experience Polish',
    priority: 'P1',
    features: ['애니메이션', '마이크로인터랙션', '접근성'],
    acceptance: '부드러운 전환 + 키보드 내비게이션'
  }
];
```

---

## 9. 성공 지표 및 검증 방법

### 9.1 카드 시스템 성공 지표

#### 9.1.1 사용성 지표
```typescript
interface UsabilityMetrics {
  cardInteraction: {
    expansionRate: number;           // 카드 확장 빈도
    averageTimeInCard: number;       // 카드별 평균 체류 시간
    cardSwitchingFrequency: number;  // 카드 간 전환 빈도
  };
  
  contextualEffectiveness: {
    autoExpansionAccuracy: number;   // 자동 확장의 정확도
    manualOverrideRate: number;      // 수동 조작 빈도
    contextMissRate: number;         // 컨텍스트 인식 실패율
  };
  
  cognitiveLoad: {
    taskCompletionTime: number;      // 작업 완료 시간
    errorRate: number;               // 사용자 실수 빈도
    learnability: number;            // 학습 곡선
  };
}
```

#### 9.1.2 A/B 테스트 계획
```typescript
const abTests = {
  cardLayout: {
    variantA: '전통적 트리 구조',
    variantB: '카드 기반 구조',
    metrics: ['작업 완료 시간', '사용자 만족도', '기능 발견율'],
    duration: '2주',
    sampleSize: 200
  },
  
  autoExpansion: {
    variantA: '수동 확장만',
    variantB: '스마트 자동 확장',
    metrics: ['카드 사용 빈도', '컨텍스트 정확도', '방해 정도'],
    duration: '3주',
    sampleSize: 150
  }
};
```

### 9.2 AI 기능 성능 지표

#### 9.2.1 Ghost Text 품질
```typescript
interface GhostTextMetrics {
  accuracy: {
    acceptanceRate: number;          // 제안 수락률 (목표: >30%)
    partialAcceptanceRate: number;   // 부분 수락률
    contextRelevance: number;        // 컨텍스트 관련성 점수
  };
  
  performance: {
    responseTime: number;            // 응답 시간 (목표: <300ms)
    throughput: number;              // 시간당 처리량
    cacheHitRate: number;           // 캐시 적중률
  };
  
  personalization: {
    styleMatchAccuracy: number;      // 스타일 매칭 정확도
    learningEffectiveness: number;   // 학습 효과
    adaptationSpeed: number;         // 적응 속도
  };
}
```

### 9.3 비즈니스 목표 달성도

#### 9.3.1 사용자 참여도
- **Daily Active Users**: 목표 40% (DAU/MAU)
- **Session Duration**: 목표 45분+ (기존 도구 대비 2배)
- **Feature Adoption**: 새 기능 도입 후 1주일 내 50% 사용
- **User Retention**: 월 이탈률 <10%

#### 9.3.2 제품 차별화 효과
- **Ghost Text Efficiency**: 기존 대비 3-5배 빠른 글쓰기
- **Context Switch Reduction**: 참조 정보 접근 시간 80% 단축
- **Project Management**: 복잡한 프로젝트 관리 시간 50% 단축
- **Learning Curve**: 신규 사용자 온보딩 시간 <30분

---

## 10. 위험 요소 및 대응 방안

### 10.1 UX 복잡성 위험

**위험**: 카드 시스템이 오히려 복잡성을 증가시킬 가능성
- **대응**: 
  - 단계적 기능 노출 (Progressive Disclosure)
  - 초보자/전문가 모드 제공
  - 사용자 테스트 기반 지속적 개선

**위험**: 자동 확장이 사용자 의도와 불일치
- **대응**:
  - 학습 알고리즘으로 개인화
  - 쉬운 수동 오버라이드 제공
  - 사용 패턴 분석 기반 조정

### 10.2 기술적 복잡성 위험

**위험**: 다층 컨텍스트 처리로 인한 성능 저하
- **대응**:
  - 지능적 컨텍스트 압축
  - 우선순위 기반 처리
  - 캐싱 및 예측 로딩

**위험**: AI 모델 통합 복잡성
- **대응**:
  - 단일 모델로 시작 후 점진적 확장
  - Fallback 메커니즘 구축
  - 모델별 역할 명확히 구분

---

## 11. 결론

### 11.1 핵심 혁신 요소
1. **카드 기반 적응형 사이드바**: 컨텍스트에 따라 자동 조정되는 지능형 인터페이스
2. **단계별 창작 워크플로우**: KIRO의 구조적 접근을 창작에 적용
3. **다층 컨텍스트 AI**: 개인화된 학습과 적응형 제안 시스템
4. **인지 부하 최적화**: 필요한 정보만 적절한 시점에 제공

### 11.2 차별화 가치
- **기존 도구들의 한계 극복**: Scrivener의 복잡성 + Word의 단순함을 동시 해결
- **개발자 도구 수준의 효율성**: IDE의 체계성을 창작 영역에 적용
- **진정한 AI 네이티브 경험**: AI가 자연스럽게 통합된 창작 환경

### 11.3 시장 포지셔닝
SonnetryAI는 "작가를 위한 VSCode"로 포지셔닝하여, 기존 도구들이 제공하지 못하는 체계적이고 지능적인 창작 환경을 제공합니다. 특히 KIRO에서 학습한 구조적 접근과 실제 작가들의 워크플로우 연구 결과를 결합하여, 창작의 효율성과 품질을 동시에 향상시키는 독특한 가치를 제공합니다.

---

**이 PRD는 실제 사용자 연구와 기술적 혁신을 바탕으로 작성되었으며, 지속적인 사용자 피드백을 통해 개선될 예정입니다.**