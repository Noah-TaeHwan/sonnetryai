# IWE Left Sidebar & Multilingual Design Plan

## Executive Summary

This design plan addresses critical improvements to the IWE (Integrated Writing Environment) left sidebar based on the specification in `/docs/new_screen-4-iwe.md`, with special focus on multilingual support and user experience enhancements.

## 1. Current Issues & Gap Analysis

### 1.1 Left Sidebar Gaps
- **Missing Project Explorer**: No file tree navigation for Parts > Chapters > Scenes
- **Basic Cards**: Lack smart behaviors and context-awareness
- **No Visual Hierarchy**: Missing icons and progress indicators
- **Static Behavior**: No auto-expand/collapse based on user context

### 1.2 Multilingual Issues
- **"Traditional Mode" (전통 모드)**: Confusing translation that doesn't convey meaning
- **Missing Translations**: Many new UI elements lack Korean translations
- **No Language Toggle**: Missing keyboard shortcut for language switching
- **Inconsistent Formatting**: Date/time and number formatting not localized

## 2. Design Solutions

### 2.1 Enhanced Left Sidebar Architecture

```
┌─────────────────────────┐
│ 📁 Project Explorer     │ ← New Component
├─────────────────────────┤
│ ├─ Part I              │
│ │  ├─ Ch 1 ✓           │  Visual indicators:
│ │  ├─ Ch 2 ✓           │  • = current
│ │  └─ Ch 3 •           │  ✓ = completed
│ └─ Part II             │  ○ = incomplete
│     └─ Ch 4 ○          │
├─────────────────────────┤
│ ✍️ Writing Card         │ ← Enhanced with progress
├─────────────────────────┤
│ 📚 Story Card           │ ← Smart auto-expand
├─────────────────────────┤
│ 🤖 AI Assistant Card    │ ← Context-aware
└─────────────────────────┘
```

### 2.2 Project Explorer Component Design

```typescript
interface ProjectExplorerProps {
  project: Project;
  currentChapterId: string;
  onNavigate: (id: string) => void;
  onStructureChange: (change: StructureChange) => void;
}

interface ProjectStructure {
  parts: Part[];
  chapters: Map<string, Chapter[]>;
  scenes?: Map<string, Scene[]>;
}

// Features:
- Collapsible tree structure
- Drag & drop reordering
- Right-click context menu
- Keyboard navigation
- Visual completion indicators
```

### 2.3 Smart Card Behaviors

#### Context Detection Engine
```typescript
interface ContextEngine {
  // Character mention detection
  detectCharacterMention(text: string): Character[];
  
  // Typing speed monitoring
  calculateTypingSpeed(keystrokes: number, timeWindow: number): number;
  
  // Activity tracking
  trackUserActivity(): ActivityState;
  
  // Auto-expansion rules
  shouldExpandCard(card: CardType, context: EditorContext): boolean;
}
```

#### Behavior Rules
1. **Character Mention** → Story Card expands, highlights character
2. **30s Inactivity** → AI Assistant peeks with suggestions
3. **Rapid Typing (>40 WPM)** → All cards minimize
4. **5min Inactivity** → Cards auto-collapse
5. **Focus Mode** → Only current card visible

### 2.4 Enhanced Card Designs

#### Writing Card Improvements
```jsx
<WritingCard>
  {/* Progress Bar with visual feedback */}
  <ProgressBar 
    current={2341} 
    target={4000}
    color={getProgressColor(percentage)}
    showPercentage
  />
  
  {/* Enhanced Stats Grid */}
  <StatsGrid>
    <Stat 
      icon="📝" 
      label={t('editor.todayWords')}
      value={formatNumber(1234, locale)}
    />
    <Stat 
      icon="⏱️" 
      label={t('editor.writingTime')}
      value={formatDuration(5040, locale)}
    />
    <Stat 
      icon="🔥" 
      label={t('editor.streak')}
      value={`${days} ${t('editor.days')}`}
      highlight={days >= 7}
    />
  </StatsGrid>
</WritingCard>
```

#### Story Card Enhancements
```jsx
<StoryCard autoExpand={onCharacterMention}>
  <Tabs defaultTab="characters">
    <TabList>
      <Tab value="characters">{t('editor.characters')}</Tab>
      <Tab value="locations">{t('editor.locations')}</Tab>
      <Tab value="timeline">{t('editor.timeline')}</Tab>
    </TabList>
    
    <TabPanel value="characters">
      {activeCharacters.map(char => (
        <CharacterCard
          key={char.id}
          character={char}
          isActive={isRecentlyMentioned(char)}
          lastMention={char.lastMentionTime}
        />
      ))}
    </TabPanel>
  </Tabs>
</StoryCard>
```

### 2.5 Multilingual Improvements

#### Mode Translations Fix
```typescript
// Before (confusing):
"traditionalMode": "전통 모드"  // "Traditional Mode" - unclear

// After (clear options):
"modes": {
  "normal": "일반 모드",        // Normal Mode
  "aiAssisted": "AI 지원 모드", // AI-Assisted Mode
  "focus": "집중 모드",         // Focus Mode
  "aiOff": "AI 미사용"         // AI Off
}
```

#### Enhanced i18n Structure
```json
// Korean (ko)
{
  "editor": {
    "modes": {
      "normal": "일반 모드",
      "aiAssisted": "AI 지원 모드",
      "focus": "집중 모드",
      "description": {
        "normal": "기본 편집기 기능만 사용",
        "aiAssisted": "AI가 글쓰기를 도와드립니다",
        "focus": "방해 요소 없이 글쓰기에 집중"
      }
    },
    "project": {
      "explorer": "프로젝트 탐색기",
      "part": "부",
      "chapter": "장",
      "scene": "씬",
      "newChapter": "새 챕터",
      "rename": "이름 변경",
      "delete": "삭제"
    },
    "stats": {
      "todayWords": "오늘 작성",
      "totalWords": "전체 단어",
      "writingTime": "작성 시간",
      "averageSpeed": "평균 속도",
      "wordsPerMinute": "분당 {{count}}단어"
    }
  }
}

// English (en)
{
  "editor": {
    "modes": {
      "normal": "Normal Mode",
      "aiAssisted": "AI-Assisted Mode", 
      "focus": "Focus Mode",
      "description": {
        "normal": "Basic editor features only",
        "aiAssisted": "AI helps with your writing",
        "focus": "Distraction-free writing"
      }
    }
  }
}
```

#### Language Toggle Implementation
```typescript
// Keyboard shortcut handler
useEffect(() => {
  const handleKeyboard = (e: KeyboardEvent) => {
    // Cmd/Ctrl + Shift + L for language toggle
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'L') {
      e.preventDefault();
      toggleLanguage();
    }
  };
  
  window.addEventListener('keydown', handleKeyboard);
  return () => window.removeEventListener('keydown', handleKeyboard);
}, []);

// Language toggle with animation
const toggleLanguage = () => {
  const newLang = i18n.language === 'ko' ? 'en' : 'ko';
  i18n.changeLanguage(newLang);
  
  // Show toast notification
  toast({
    title: t('settings.languageChanged'),
    description: t('settings.nowUsing', { language: t(`languages.${newLang}`) })
  });
};
```

### 2.6 Accessibility & UX Enhancements

#### Keyboard Navigation
```typescript
const keyboardShortcuts = {
  // Project Explorer
  'Alt+E': 'Focus project explorer',
  'Enter': 'Open selected chapter',
  'Space': 'Expand/collapse folder',
  
  // Cards
  'Ctrl+1': 'Focus writing card',
  'Ctrl+2': 'Focus story card',
  'Ctrl+3': 'Focus AI card',
  'Escape': 'Collapse all cards',
  
  // Language
  'Ctrl+Shift+L': 'Toggle language (EN ↔ KO)'
};
```

#### Animation System
```typescript
// Smooth card transitions
const cardVariants = {
  collapsed: {
    height: 48,
    transition: { type: "spring", stiffness: 300, damping: 30 }
  },
  expanded: {
    height: "auto",
    transition: { type: "spring", stiffness: 300, damping: 30 }
  },
  peek: {
    height: 120,
    transition: { type: "spring", stiffness: 300, damping: 30 }
  }
};
```

## 3. Implementation Phases

### Phase 1: Immediate Fixes (Week 1)
1. **Fix Mode Translations**
   - Update translation files with clearer mode names
   - Add mode descriptions for tooltip help
   
2. **Add Project Explorer**
   - Basic tree structure component
   - Navigation functionality
   - Visual indicators

3. **Enhance Existing Cards**
   - Add proper icons and typography
   - Implement progress bars
   - Basic expand/collapse

### Phase 2: Smart Behaviors (Week 2)
1. **Context Detection Engine**
   - Character mention detection
   - Typing speed monitoring
   - Activity tracking

2. **Auto-expansion Rules**
   - Implement behavior triggers
   - Smooth animations
   - User preference storage

3. **Enhanced i18n**
   - Complete all translations
   - Add language toggle
   - Format numbers/dates by locale

### Phase 3: Advanced Features (Week 3)
1. **Drag & Drop**
   - Chapter reordering
   - Scene management
   
2. **Keyboard Shortcuts**
   - Complete shortcut system
   - Customizable bindings
   
3. **Performance Optimization**
   - Virtual scrolling for long projects
   - Lazy loading for card content
   - Debounced context detection

## 4. Technical Specifications

### State Management (Zustand)
```typescript
interface SidebarState {
  // Project structure
  projectStructure: ProjectStructure;
  currentChapterId: string;
  
  // Card states
  cardStates: {
    writing: CardState;
    story: CardState;
    ai: CardState;
  };
  
  // User preferences
  preferences: {
    defaultExpanded: string[];
    autoCollapseEnabled: boolean;
    languageToggleEnabled: boolean;
  };
  
  // Context
  editorContext: {
    recentCharacters: Character[];
    typingSpeed: number;
    lastActivity: Date;
  };
  
  // Actions
  actions: {
    expandCard: (cardId: string) => void;
    collapseCard: (cardId: string) => void;
    navigateToChapter: (chapterId: string) => void;
    updateTypingSpeed: (wpm: number) => void;
  };
}
```

### Performance Metrics
- Card animation: <16ms per frame
- Context detection: <50ms response time
- Language toggle: <100ms complete switch
- Project tree render: <200ms for 100 chapters

## 5. Success Metrics

### User Experience
- **Task Completion Rate**: >90% for chapter navigation
- **Card Interaction**: >70% users utilize smart behaviors
- **Language Toggle Usage**: >30% of multilingual users

### Technical Performance
- **Animation FPS**: Consistent 60fps
- **Memory Usage**: <50MB for sidebar components
- **Load Time**: <500ms initial render

### Engagement
- **Auto-expand Accuracy**: >80% helpful expansions
- **Focus Mode Usage**: >40% during writing sessions
- **Character Card Views**: >5 per session average

## 6. Future Enhancements

### AI Integration
- Predictive card expansion based on writing patterns
- Smart chapter suggestions
- Context-aware quick actions

### Collaboration Features
- Real-time presence indicators
- Shared project exploration
- Comment threads on chapters

### Advanced Organization
- Custom folder structures
- Tag-based navigation
- Timeline visualization

## Conclusion

This design plan transforms the IWE left sidebar from a basic panel into an intelligent, context-aware writing companion. By focusing on user needs, multilingual support, and smart behaviors, we create a truly integrated writing environment that adapts to each writer's workflow.