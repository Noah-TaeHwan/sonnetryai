# IWE Editor Page Implementation Plan

## Executive Summary

This document outlines the comprehensive implementation plan for SonnetryAI's Integrated Writing Environment (IWE) - the core editor page that will revolutionize how writers create content with AI assistance.

**Timeline**: 4-6 weeks for MVP implementation
**Complexity**: High (due to real-time features and AI integration)
**Priority**: P0 - This is the core product feature

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Header/Toolbar                           │
├───────────────┬─────────────────────────┬───────────────────────┤
│               │                         │                       │
│  Left Panel   │     Main Editor         │   Right Panel         │
│               │                         │                       │
│  - Explorer   │   - Monaco/CodeMirror   │   - AI Chat           │
│  - Cards      │   - Ghost Text Layer    │   - Context View      │
│    - Writing  │   - Authorship Tracking │   - Suggestions       │
│    - Story    │   - Auto-save           │                       │
│    - AI Quick │                         │                       │
│               │                         │                       │
├───────────────┴─────────────────────────┴───────────────────────┤
│                         Status Bar                               │
└─────────────────────────────────────────────────────────────────┘
```

## Phase 1: Foundation (Week 1-2)

### 1.1 Route Setup & Basic Layout
```typescript
// app/routes/editor.$projectId.tsx
export function meta() {
  return [
    { title: "Editor - SonnetryAI" },
    { name: "description", content: "Write with AI assistance" }
  ];
}

export async function loader({ params }: Route.LoaderArgs) {
  // Load project and documents
  const project = await getProject(params.projectId);
  const documents = await getDocuments(params.projectId);
  return { project, documents };
}
```

### 1.2 Layout System Implementation

#### Components to Create:
1. **EditorLayout** - Main 4-panel container with resizable panels
2. **LeftSidebar** - Collapsible sidebar with cards
3. **EditorCore** - Main text editor component
4. **RightSidebar** - AI chat interface
5. **StatusBar** - Bottom status information

#### Key Libraries:
- **react-resizable-panels** - For resizable panel layout
- **@monaco-editor/react** or **@codemirror/react** - For the main editor
- **framer-motion** - For smooth animations
- **zustand** - For state management

### 1.3 State Management Structure
```typescript
interface IWEStore {
  // Layout state
  layout: {
    leftPanelWidth: number;
    rightPanelVisible: boolean;
    activeCards: string[];
    focusMode: boolean;
  };
  
  // Editor state
  editor: {
    content: string;
    selection: Selection;
    isDirty: boolean;
    lastSaved: Date;
  };
  
  // Project context
  context: {
    project: Project;
    currentDocument: Document;
    characters: Character[];
    locations: Location[];
  };
  
  // AI state
  ai: {
    ghostTextVisible: boolean;
    ghostTextContent: string;
    chatHistory: Message[];
    isGenerating: boolean;
  };
}
```

## Phase 2: Core Editor Features (Week 2-3)

### 2.1 Text Editor Implementation

#### Editor Configuration:
```typescript
const editorOptions = {
  theme: 'sonnetry-dark',
  fontSize: 16,
  fontFamily: 'iA Writer Mono',
  lineHeight: 28,
  wordWrap: 'on',
  lineNumbers: false,
  minimap: { enabled: true },
  scrollBeyondLastLine: false,
  padding: { top: 40, bottom: 40 }
};
```

### 2.2 Auto-save System
- Debounced save every 2 seconds
- Visual indicator in status bar
- Conflict resolution for concurrent edits
- Offline support with sync queue

### 2.3 Left Sidebar Cards

#### Writing Stats Card
```typescript
interface WritingCard {
  todayWords: number;
  targetWords: number;
  writingTime: number;
  streak: number;
  
  // Real-time updates
  updateWordCount: (count: number) => void;
  trackWritingTime: () => void;
}
```

#### Story Context Card
```typescript
interface StoryCard {
  activeCharacters: Character[];
  currentLocation: Location;
  sceneType: 'dialogue' | 'action' | 'description';
  
  // Auto-expand on mention
  onCharacterMention: (name: string) => void;
  onLocationChange: (location: string) => void;
}
```

## Phase 3: AI Integration (Week 3-4)

### 3.1 Ghost Text Implementation

#### Architecture:
```typescript
class GhostTextEngine {
  private debounceTimer: NodeJS.Timeout;
  private cache: Map<string, string>;
  
  async generateSuggestion(context: WritingContext) {
    // Check cache first
    const cacheKey = this.getCacheKey(context);
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }
    
    // Call AI with optimized prompt
    const suggestion = await this.callAI(context);
    
    // Cache for performance
    this.cache.set(cacheKey, suggestion);
    
    return suggestion;
  }
  
  private getCacheKey(context: WritingContext): string {
    return `${context.lastParagraph}-${context.sceneType}`;
  }
}
```

#### Performance Optimization:
1. **Predictive Loading**: Start generating when user pauses typing
2. **Smart Caching**: Cache suggestions based on context
3. **Progressive Enhancement**: Show partial results as they arrive
4. **Token Optimization**: Minimize context sent to AI

### 3.2 AI Chat Assistant

#### Features:
1. **Context-Aware Responses**: Include current scene, characters
2. **Quick Actions**: One-click apply suggestions to editor
3. **Mode Selection**: Writing help, brainstorming, research
4. **History Management**: Persist chat across sessions

### 3.3 API Integration
```typescript
// app/lib/ai/ghost-text.server.ts
export async function generateGhostText({
  currentText,
  previousText,
  characters,
  sceneType
}: GhostTextParams) {
  const prompt = buildContextualPrompt({
    currentText,
    previousText,
    characters,
    sceneType
  });
  
  const response = await anthropic.complete({
    model: 'claude-3-5-sonnet',
    prompt,
    max_tokens: 100,
    temperature: 0.7
  });
  
  return response.text;
}
```

## Phase 4: Advanced Features (Week 4-5)

### 4.1 Authorship Ledger

#### DOM-Level Tracking:
```typescript
interface TextSegment {
  id: string;
  content: string;
  author: 'human' | 'ai_assisted' | 'ai_generated';
  timestamp: Date;
  position: { start: number; end: number };
}

// React component wrapper
function TrackedText({ segment }: { segment: TextSegment }) {
  return (
    <span
      data-author={segment.author}
      data-segment-id={segment.id}
      className={cn(
        'tracked-segment',
        segment.author === 'ai_assisted' && 'ai-assisted'
      )}
    >
      {segment.content}
    </span>
  );
}
```

### 4.2 Context-Aware Behaviors

#### Smart Card Expansion:
```typescript
class ContextEngine {
  detectCharacterMention(text: string): string[] {
    const characters = this.context.characters.map(c => c.name);
    return characters.filter(name => text.includes(name));
  }
  
  onTextChange(newText: string) {
    const mentions = this.detectCharacterMention(newText);
    if (mentions.length > 0) {
      this.expandCard('story');
      this.highlightCharacters(mentions);
    }
  }
  
  onInactivity(duration: number) {
    if (duration > 30000) {
      this.showAISuggestions();
    }
  }
}
```

### 4.3 Performance Optimization

#### Virtual Scrolling for Large Documents:
```typescript
import { VirtualList } from '@tanstack/react-virtual';

function VirtualEditor({ content }: { content: string }) {
  const paragraphs = content.split('\n\n');
  
  return (
    <VirtualList
      height={600}
      itemCount={paragraphs.length}
      itemSize={80}
      overscan={5}
    >
      {({ index, style }) => (
        <div style={style}>
          <Paragraph content={paragraphs[index]} />
        </div>
      )}
    </VirtualList>
  );
}
```

## Phase 5: Polish & Testing (Week 5-6)

### 5.1 UI/UX Polish
- Smooth animations for all interactions
- Loading states for AI operations
- Error handling and recovery
- Keyboard shortcuts implementation
- Mobile/tablet responsive design

### 5.2 Testing Strategy
1. **Unit Tests**: Core logic and utilities
2. **Integration Tests**: AI API integration
3. **E2E Tests**: Critical user flows
4. **Performance Tests**: Load testing with large documents
5. **Accessibility Tests**: Screen reader compatibility

### 5.3 Analytics & Monitoring
```typescript
// Track key metrics
trackEvent('ghost_text_interaction', {
  action: 'accept' | 'reject',
  suggestionLength: suggestion.length,
  contextType: sceneType,
  responseTime: endTime - startTime
});

trackEvent('writing_session', {
  duration: sessionDuration,
  wordsWritten: wordCount,
  aiInteractions: aiCount,
  features_used: ['ghost_text', 'ai_chat']
});
```

## Technical Decisions

### Editor Choice: Monaco vs CodeMirror
**Recommendation**: CodeMirror 6
- Better performance with large documents
- More flexible for custom features
- Smaller bundle size
- Better mobile support

### State Management: Zustand vs Redux
**Recommendation**: Zustand
- Simpler API
- Better TypeScript support
- Smaller bundle size
- Easier integration with React Router

### AI Response Optimization
1. **Streaming Responses**: Use SSE for real-time updates
2. **Request Batching**: Combine multiple AI requests
3. **Smart Caching**: Cache based on context similarity
4. **Fallback Strategies**: Local models for offline mode

## Risk Mitigation

### Performance Risks
- **Large Documents**: Implement virtual scrolling
- **AI Latency**: Aggressive caching and predictive loading
- **Memory Usage**: Cleanup old segments and cache

### User Experience Risks
- **Learning Curve**: Progressive disclosure of features
- **AI Overreliance**: Clear human/AI attribution
- **Distraction**: Focus mode and customizable UI

## Success Metrics

### Technical Metrics
- Ghost Text latency < 300ms (p95)
- Auto-save reliability > 99.9%
- Page load time < 2s
- Memory usage < 200MB

### Product Metrics
- Ghost Text acceptance rate > 30%
- Daily active usage > 60 minutes
- Feature adoption rate > 80%
- User satisfaction score > 4.5/5

## Implementation Checklist

### Week 1-2: Foundation
- [ ] Create editor route and basic layout
- [ ] Implement resizable panel system
- [ ] Set up state management with Zustand
- [ ] Create basic editor with syntax highlighting
- [ ] Implement auto-save functionality

### Week 2-3: Core Features
- [ ] Build left sidebar card system
- [ ] Implement project explorer
- [ ] Create writing stats tracking
- [ ] Add story context cards
- [ ] Build status bar component

### Week 3-4: AI Integration
- [ ] Implement Ghost Text engine
- [ ] Create AI chat interface
- [ ] Build context detection system
- [ ] Add suggestion caching
- [ ] Implement quick actions

### Week 4-5: Advanced Features
- [ ] Add Authorship Ledger tracking
- [ ] Implement smart card behaviors
- [ ] Add keyboard shortcuts
- [ ] Create focus mode
- [ ] Build performance optimizations

### Week 5-6: Polish & Launch
- [ ] Add loading states and error handling
- [ ] Implement analytics tracking
- [ ] Create onboarding flow
- [ ] Add accessibility features
- [ ] Conduct thorough testing

## Next Steps

1. **Immediate Actions**:
   - Set up editor route in routes.ts
   - Install required dependencies (CodeMirror, Zustand, etc.)
   - Create basic layout components

2. **Design Decisions**:
   - Finalize color scheme for editor
   - Design Ghost Text visual presentation
   - Create loading and error states

3. **Technical Spikes**:
   - Test CodeMirror performance with 100k+ word documents
   - Prototype Ghost Text latency optimization
   - Evaluate WebSocket vs SSE for real-time features

## Conclusion

The IWE editor is the heart of SonnetryAI. This implementation plan provides a structured approach to building a world-class writing environment that seamlessly integrates AI assistance while maintaining excellent performance and user experience.

The phased approach allows us to deliver value incrementally while building toward the full vision of an AI-powered writing environment that feels magical to use.