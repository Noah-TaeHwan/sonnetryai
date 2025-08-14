# SonnetryAI MVP 설계 문서

## 개요

SonnetryAI는 AI 기반 통합 글쓰기 환경으로, 작가들이 VSCode와 같은 생산성을 창작 활동에서 경험할 수 있도록 설계되었습니다. 이 문서는 Smart Import, Ghost Text, IWE, AI Chat Assistant, Authorship Ledger 등 핵심 기능들의 기술적 구현 방안을 상세히 다룹니다.

## 아키텍처

### 전체 시스템 아키텍처

```mermaid
graph TB
    subgraph "프론트엔드 (Remix + React)"
        A[통합 랜딩/인증] --> B[프로젝트 대시보드]
        B --> C[Smart Import 워크플로우]
        B --> D[IWE 에디터]
        
        subgraph "IWE 핵심 컴포넌트"
            D1[4패널 레이아웃]
            D2[프로젝트 탐색기]
            D3[컨텍스트 카드 시스템]
            D4[Ghost Text 엔진]
            D5[AI 채팅 어시스턴트]
            D6[저작권 원장 UI]
        end
        
        D --> D1
        D1 --> D2
        D1 --> D3
        D1 --> D4
        D1 --> D5
        D1 --> D6
    end
    
    subgraph "백엔드 서비스 (Supabase)"
        E[Row Level Security]
        F[실시간 구독]
        G[Edge Functions]
        H[PostgreSQL DB]
        I[Storage]
        
        subgraph "비즈니스 로직"
            G1[Smart Import 파이프라인]
            G2[AI 프록시 서비스]
            G3[저작권 추적 엔진]
            G4[사용량 모니터링]
        end
        
        G --> G1
        G --> G2
        G --> G3
        G --> G4
    end
    
    subgraph "외부 서비스"
        J[Claude 3.5 Sonnet API]
        K[Lemon Squeezy 결제]
        L[Vercel 배포]
        M[Redis 캐싱]
    end
    
    D4 --> G2
    D5 --> G2
    C --> G1
    G2 --> J
    G4 --> M
    B --> K
    A --> E
```

### 기술 스택 (PRD 기반)

**프론트엔드 (VSCode 스타일 UX):**
- React Router v7 (Remix) - 풀스택 React 프레임워크, SSR 지원
- TypeScript - 타입 안전성 및 개발자 경험
- Tailwind CSS + Radix UI - 디자인 시스템 (Indigo 기반 컬러 팔레트)
- Zustand - 경량 상태 관리 (IWE 복잡한 상태 처리)
- Framer Motion - 부드러운 애니메이션 (카드 확장/축소, 300ms 전환)
- React i18next - 다국어 지원 (한국어/영어, 문화적 현지화)
- React Resizable Panels - 패널 크기 조절
- Monaco Editor - 코드 에디터 기반 텍스트 편집기

**백엔드 (확장 가능한 BaaS):**
- Supabase - 통합 백엔드 서비스
  - PostgreSQL - 메인 데이터베이스 (RLS 보안)
  - Edge Functions - 서버리스 비즈니스 로직
  - Realtime - 실시간 동기화 (협업 기능 대비)
  - Storage - 파일 저장 (원고 업로드)
- Redis (Upstash) - 캐싱 및 세션 관리
- BullMQ - 백그라운드 작업 큐 (Smart Import 처리)

**AI 서비스 (MVP 단일 모델):**
- Anthropic Claude 3.5 Sonnet - 메인 AI 모델
- 커스텀 프롬프트 엔지니어링 - 한국어 창작 특화
- 토큰 사용량 최적화 - 비용 효율성 ($3-5/사용자/월 목표)

**결제 및 구독:**
- Lemon Squeezy - 간편 결제 처리
- 단일 Pro 플랜 ($10/월) - MVP 단순화

**인프라 및 모니터링:**
- Vercel - 프론트엔드 배포 (Edge Network)
- Supabase Cloud - 백엔드 인프라
- Sentry - 오류 추적 및 성능 모니터링
- Vercel Analytics - 사용자 행동 분석

## 컴포넌트 및 인터페이스

### 1. Smart Import 시스템 (핵심 차별화 기능)

#### 아키텍처 (5분 내 100페이지 처리 목표)
```typescript
interface SmartImportService {
  // 파일 업로드 및 검증
  uploadFile(file: File): Promise<UploadResult>;
  
  // 병렬 AI 분석 파이프라인
  analyzeDocument(fileUrl: string): Promise<AnalysisResult>;
  
  // 점진적 프로젝트 생성
  createProject(analysis: AnalysisResult, userId: string): Promise<Project>;
  
  // 실시간 진행률 추적
  trackProgress(jobId: string): AsyncGenerator<ProgressUpdate>;
}

interface AnalysisResult {
  // 구조 분석 (95% 정확도 목표)
  chapters: ExtractedChapter[];
  
  // 캐릭터 분석 (90% 정확도 목표)
  characters: ExtractedCharacter[];
  
  // 세계관 분석 (80% 정확도 목표)
  locations: ExtractedLocation[];
  timeline: TimelineEvent[];
  
  // 메타데이터
  metadata: DocumentMetadata;
  confidence: ConfidenceScores;
  processingTime: number;
}

interface ExtractedChapter {
  title: string;
  startPosition: number;
  endPosition: number;
  wordCount: number;
  summary: string;
  sceneType: 'action' | 'dialogue' | 'description' | 'internal';
  keyCharacters: string[];
}

interface ExtractedCharacter {
  name: string;
  aliases: string[];
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  description: string;
  traits: string[];
  firstAppearance: number;
  relationships: CharacterRelationship[];
  dialogueStyle: string;
}
```

#### 구현 세부사항 (비즈니스 계획서 기반)

**병렬 처리 파이프라인 (성능 최적화):**
```typescript
class SmartImportPipeline {
  async processDocument(fileUrl: string): Promise<AnalysisResult> {
    // 1. 문서 전처리 (청킹)
    const chunks = await this.chunkDocument(fileUrl, {
      maxChunkSize: 4000, // Claude 토큰 제한 고려
      overlapSize: 200    // 맥락 보존
    });
    
    // 2. 병렬 분석 실행
    const [
      structureAnalysis,
      characterAnalysis,
      worldbuildingAnalysis
    ] = await Promise.all([
      this.analyzeStructure(chunks),
      this.analyzeCharacters(chunks),
      this.analyzeWorldbuilding(chunks)
    ]);
    
    // 3. 결과 통합 및 검증
    return this.mergeAnalysisResults({
      structureAnalysis,
      characterAnalysis,
      worldbuildingAnalysis
    });
  }
  
  private async analyzeStructure(chunks: DocumentChunk[]): Promise<StructureAnalysis> {
    const prompt = `
    다음 소설 원고의 구조를 분석해주세요. 한국 웹소설의 특성을 고려하여:
    
    1. 챕터/화 구분 (번호, 제목, 구분선 패턴 인식)
    2. 씬 전환점 (시간, 장소, 시점 변화)
    3. 서술 유형 (대화, 액션, 묘사, 내적 독백)
    
    분석할 텍스트:
    ${chunks.map(c => c.content).join('\n---\n')}
    
    응답 형식 (JSON):
    {
      "chapters": [
        {
          "title": "챕터 제목",
          "startPosition": 0,
          "endPosition": 1000,
          "sceneBreaks": [200, 500, 800],
          "dominantType": "dialogue"
        }
      ]
    }
    `;
    
    return this.callClaudeAPI(prompt, { temperature: 0.1 });
  }
}
```

**실시간 진행률 시스템:**
```typescript
class ImportProgressTracker {
  private progressUpdates = new Map<string, ProgressState>();
  
  async trackImportJob(jobId: string): AsyncGenerator<ProgressUpdate> {
    while (true) {
      const progress = await this.getJobProgress(jobId);
      
      yield {
        jobId,
        stage: progress.currentStage,
        percentage: progress.percentage,
        message: this.getLocalizedMessage(progress.currentStage),
        estimatedTimeRemaining: progress.estimatedTimeRemaining
      };
      
      if (progress.status === 'completed' || progress.status === 'failed') {
        break;
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  private getLocalizedMessage(stage: ImportStage): string {
    const messages = {
      'uploading': '파일 업로드 중...',
      'preprocessing': '텍스트 추출 중...',
      'analyzing_structure': '챕터 구조 분석 중...',
      'analyzing_characters': '캐릭터 정보 추출 중...',
      'analyzing_worldbuilding': '세계관 설정 분석 중...',
      'creating_project': '프로젝트 생성 중...',
      'finalizing': '마무리 작업 중...'
    };
    
    return messages[stage] || '처리 중...';
  }
}
```

**오류 복구 및 부분 성공 처리:**
```typescript
class ImportErrorHandler {
  async handlePartialFailure(
    jobId: string, 
    partialResults: Partial<AnalysisResult>
  ): Promise<RecoveryPlan> {
    const missingComponents = this.identifyMissingComponents(partialResults);
    
    return {
      canProceed: this.isMinimumViable(partialResults),
      missingComponents,
      recoveryActions: [
        {
          type: 'manual_chapter_division',
          description: '챕터 구분을 수동으로 설정할 수 있습니다',
          priority: 'high'
        },
        {
          type: 'character_manual_entry',
          description: '캐릭터 정보를 직접 입력할 수 있습니다',
          priority: 'medium'
        }
      ],
      retryOptions: {
        canRetryFailed: true,
        estimatedRetryTime: '2분'
      }
    };
  }
}
```

### 2. Ghost Text 엔진 (실시간 AI 글쓰기 제안)

#### 아키텍처 (300ms 응답 목표, 30% 수락률 목표)
```typescript
interface GhostTextEngine {
  // 맥락 분석 (사용자 스타일 학습)
  analyzeContext(cursor: CursorPosition, document: Document): WritingContext;
  
  // AI 제안 생성 (다단계 캐싱)
  generateSuggestion(context: WritingContext): Promise<Suggestion>;
  
  // 스타일 프로파일링
  styleProfiler: UserStyleProfiler;
  
  // 제안 캐싱 시스템
  cacheManager: IntelligentSuggestionCache;
  
  // 학습 및 최적화
  learnFromFeedback(suggestion: Suggestion, feedback: UserFeedback): void;
}

interface WritingContext {
  // 텍스트 맥락
  previousText: string;        // 앞 500자
  currentParagraph: string;    // 현재 문단
  nextText?: string;          // 뒤 200자 (편집 중인 경우)
  
  // 스토리 맥락
  activeCharacters: Character[];
  currentLocation?: Location;
  sceneType: 'dialogue' | 'action' | 'description' | 'internal' | 'transition';
  
  // 사용자 스타일
  userStyle: WritingStyleProfile;
  
  // 세션 정보
  sessionContext: {
    recentAcceptedSuggestions: string[];
    rejectedPatterns: string[];
    typingSpeed: number;
    currentMood: 'creative' | 'focused' | 'struggling';
  };
}

interface WritingStyleProfile {
  // 문체 특성
  averageSentenceLength: number;
  vocabularyLevel: 'simple' | 'moderate' | 'complex';
  tonePreference: 'formal' | 'casual' | 'poetic';
  
  // 장르별 특성
  genreStyle: {
    dialogue: DialogueStyle;
    description: DescriptionStyle;
    action: ActionStyle;
  };
  
  // 개인적 패턴
  favoriteExpressions: string[];
  avoidedPhrases: string[];
  characterVoiceConsistency: number; // 0-1
}
```

#### 성능 최적화 (비용 효율성 고려)

**다단계 캐싱 전략:**
```typescript
class IntelligentSuggestionCache {
  private localCache = new Map<string, CachedSuggestion>();
  private redisCache: Redis;
  private contextEmbeddings = new Map<string, number[]>();
  
  async getSuggestion(context: WritingContext): Promise<Suggestion | null> {
    // 1. 로컬 캐시 확인 (즉시 응답)
    const localKey = this.generateLocalKey(context);
    const localResult = this.localCache.get(localKey);
    if (localResult && !this.isExpired(localResult)) {
      return localResult.suggestion;
    }
    
    // 2. 의미적 유사도 캐시 확인
    const semanticMatch = await this.findSemanticMatch(context);
    if (semanticMatch && semanticMatch.confidence > 0.85) {
      return this.adaptSuggestion(semanticMatch.suggestion, context);
    }
    
    // 3. Redis 분산 캐시 확인
    const redisKey = this.generateRedisKey(context);
    const redisResult = await this.redisCache.get(redisKey);
    if (redisResult) {
      return JSON.parse(redisResult);
    }
    
    return null; // 캐시 미스 - AI 호출 필요
  }
  
  private async findSemanticMatch(context: WritingContext): Promise<SemanticMatch | null> {
    const contextEmbedding = await this.generateEmbedding(context.previousText);
    
    let bestMatch: SemanticMatch | null = null;
    let bestSimilarity = 0;
    
    for (const [key, embedding] of this.contextEmbeddings) {
      const similarity = this.cosineSimilarity(contextEmbedding, embedding);
      if (similarity > bestSimilarity && similarity > 0.8) {
        bestSimilarity = similarity;
        bestMatch = {
          suggestion: this.localCache.get(key)?.suggestion,
          confidence: similarity
        };
      }
    }
    
    return bestMatch;
  }
}
```

**스타일 학습 시스템:**
```typescript
class UserStyleProfiler {
  async updateProfile(userId: string, acceptedSuggestion: Suggestion, context: WritingContext) {
    const profile = await this.getProfile(userId);
    
    // 문장 길이 패턴 학습
    const sentenceLength = acceptedSuggestion.text.split(/[.!?]/).length;
    profile.averageSentenceLength = this.updateAverage(
      profile.averageSentenceLength,
      sentenceLength,
      profile.sampleCount
    );
    
    // 어휘 선택 패턴 학습
    const vocabulary = this.extractVocabulary(acceptedSuggestion.text);
    profile.favoriteExpressions = this.updateFavoriteExpressions(
      profile.favoriteExpressions,
      vocabulary
    );
    
    // 장르별 스타일 학습
    if (context.sceneType === 'dialogue') {
      profile.genreStyle.dialogue = this.updateDialogueStyle(
        profile.genreStyle.dialogue,
        acceptedSuggestion.text
      );
    }
    
    await this.saveProfile(userId, profile);
  }
  
  async generatePersonalizedPrompt(context: WritingContext, profile: WritingStyleProfile): string {
    return `
    다음 맥락에서 이어질 텍스트를 제안해주세요. 작가의 스타일을 반영하여:
    
    작가 스타일:
    - 평균 문장 길이: ${profile.averageSentenceLength}단어
    - 어조: ${profile.tonePreference}
    - 선호 표현: ${profile.favoriteExpressions.slice(0, 5).join(', ')}
    
    현재 맥락:
    - 씬 유형: ${context.sceneType}
    - 활성 캐릭터: ${context.activeCharacters.map(c => c.name).join(', ')}
    - 이전 텍스트: "${context.previousText.slice(-200)}"
    - 현재 문단: "${context.currentParagraph}"
    
    제안할 텍스트 (1-15단어, 자연스러운 연결):
    `;
  }
}
```

**실시간 성능 모니터링:**
```typescript
class GhostTextPerformanceMonitor {
  private metrics = {
    responseTime: new MovingAverage(100),
    acceptanceRate: new MovingAverage(1000),
    cacheHitRate: new MovingAverage(100),
    apiCost: new DailyCostTracker()
  };
  
  recordSuggestionRequest(startTime: number, cacheHit: boolean, cost: number) {
    const responseTime = Date.now() - startTime;
    
    this.metrics.responseTime.add(responseTime);
    this.metrics.cacheHitRate.add(cacheHit ? 1 : 0);
    this.metrics.apiCost.add(cost);
    
    // 성능 임계값 모니터링
    if (responseTime > 500) {
      this.alertSlowResponse(responseTime);
    }
    
    if (this.metrics.apiCost.getDailyTotal() > 100) { // $100/일 임계값
      this.alertHighCost();
    }
  }
  
  recordUserFeedback(accepted: boolean) {
    this.metrics.acceptanceRate.add(accepted ? 1 : 0);
    
    // 수락률이 20% 이하로 떨어지면 알림
    if (this.metrics.acceptanceRate.getAverage() < 0.2) {
      this.alertLowAcceptanceRate();
    }
  }
}
```

#### 성능 최적화

**캐싱 전략:**
- 유사한 맥락의 제안 결과 캐싱 (Redis, 1시간 TTL)
- 사용자별 스타일 프로필 캐싱
- 자주 사용되는 제안 패턴 로컬 저장

**디바운싱 및 배칭:**
```typescript
class GhostTextManager {
  private debounceTimer: NodeJS.Timeout;
  private requestQueue: Map<string, Promise<Suggestion>>;
  
  async getSuggestion(context: WritingContext): Promise<Suggestion> {
    // 300ms 디바운싱
    clearTimeout(this.debounceTimer);
    
    return new Promise((resolve) => {
      this.debounceTimer = setTimeout(async () => {
        const cacheKey = this.generateCacheKey(context);
        
        // 캐시 확인
        const cached = await this.cacheManager.get(cacheKey);
        if (cached) return resolve(cached);
        
        // 중복 요청 방지
        if (this.requestQueue.has(cacheKey)) {
          return resolve(await this.requestQueue.get(cacheKey));
        }
        
        // 새 요청 생성
        const request = this.generateFromAI(context);
        this.requestQueue.set(cacheKey, request);
        
        const result = await request;
        this.requestQueue.delete(cacheKey);
        
        resolve(result);
      }, 300);
    });
  }
}
```

### 3. 통합 글쓰기 환경 (IWE) - VSCode 스타일 생산성

#### 레이아웃 시스템 (4패널 적응형 인터페이스)
```typescript
interface IWELayout {
  panels: {
    left: AdaptiveLeftSidebar;    // 300-500px, 크기 조절 가능
    center: TabBasedEditor;       // 최소 600px
    right: AIChatAssistant;       // 250-400px, 숨김/표시 가능
    bottom: IntelligentStatusBar; // 24px 고정
  };
  
  state: {
    focusMode: boolean;
    focusModeStartTime?: Date;
    panelSizes: PanelSizes;
    cardStates: Map<string, CardState>;
    userActivity: ActivityState;
  };
  
  contextEngine: ContextAwarenessEngine;
  layoutPersistence: LayoutPersistenceManager;
}

interface ContextAwarenessEngine {
  // 실시간 활동 모니터링
  monitorUserActivity(): ActivityMetrics;
  
  // 스마트 카드 관리
  smartCardManager: SmartCardManager;
  
  // 맥락 감지 엔진
  detectWritingContext(text: string, cursor: number): WritingContext;
  
  // 자동 UI 적응
  adaptUIToContext(context: WritingContext, activity: ActivityMetrics): void;
}

interface ActivityMetrics {
  typingSpeed: number;        // WPM
  pauseDuration: number;      // ms
  lastActivity: Date;
  sessionDuration: number;    // ms
  focusLevel: 'high' | 'medium' | 'low';
}
```

#### 스마트 카드 시스템 (컨텍스트 인식)

**카드 자동 확장 로직:**
```typescript
class SmartCardManager {
  private cardTriggers = new Map<string, CardTrigger[]>();
  private cardStates = new Map<string, CardState>();
  
  constructor() {
    this.setupDefaultTriggers();
  }
  
  private setupDefaultTriggers() {
    // 스토리 카드 트리거
    this.cardTriggers.set('story-card', [
      {
        type: 'character_mention',
        condition: (context) => this.detectCharacterMention(context.recentText),
        action: 'expand',
        priority: 'high',
        duration: 30000 // 30초 후 자동 축소
      },
      {
        type: 'location_change',
        condition: (context) => this.detectLocationChange(context),
        action: 'peek',
        priority: 'medium'
      }
    ]);
    
    // AI 어시스턴트 카드 트리거
    this.cardTriggers.set('ai-assistant-card', [
      {
        type: 'writing_pause',
        condition: (context) => context.pauseDuration > 30000,
        action: 'peek',
        priority: 'low'
      },
      {
        type: 'repeated_deletion',
        condition: (context) => context.deletionCount > 3,
        action: 'expand',
        priority: 'high'
      }
    ]);
    
    // 글쓰기 카드 트리거
    this.cardTriggers.set('writing-card', [
      {
        type: 'milestone_reached',
        condition: (context) => context.wordCount % 1000 === 0,
        action: 'celebrate',
        priority: 'medium'
      }
    ]);
  }
  
  async updateCardStates(context: WritingContext, activity: ActivityMetrics) {
    // 빠른 타이핑 시 모든 카드 최소화
    if (activity.typingSpeed > 40) {
      this.minimizeAllCards();
      return;
    }
    
    // 각 카드별 트리거 확인
    for (const [cardId, triggers] of this.cardTriggers) {
      for (const trigger of triggers) {
        if (trigger.condition({ ...context, ...activity })) {
          await this.executeCardAction(cardId, trigger.action);
          
          // 자동 복원 타이머 설정
          if (trigger.duration) {
            setTimeout(() => {
              this.restoreCardState(cardId);
            }, trigger.duration);
          }
        }
      }
    }
  }
  
  private async executeCardAction(cardId: string, action: CardAction) {
    const currentState = this.cardStates.get(cardId) || 'collapsed';
    
    switch (action) {
      case 'expand':
        if (currentState !== 'expanded') {
          await this.animateCardTransition(cardId, 'expanded');
          this.cardStates.set(cardId, 'expanded');
        }
        break;
        
      case 'peek':
        if (currentState === 'collapsed') {
          await this.animateCardTransition(cardId, 'peek');
          this.cardStates.set(cardId, 'peek');
        }
        break;
        
      case 'celebrate':
        await this.showCelebrationAnimation(cardId);
        break;
    }
  }
}
```

**프로젝트 탐색기 (VSCode 스타일):**
```typescript
interface ProjectExplorer {
  // 계층적 구조 표시
  structure: ProjectStructure;
  
  // 파일 트리 상태
  expandedNodes: Set<string>;
  selectedNode: string | null;
  
  // 빠른 탐색
  quickSearch: QuickSearchProvider;
  
  // 컨텍스트 메뉴
  contextMenu: ContextMenuProvider;
}

class ProjectStructure {
  async renderTree(project: Project): Promise<TreeNode[]> {
    return [
      {
        id: 'project-root',
        label: project.title,
        type: 'project',
        children: [
          {
            id: 'documents',
            label: '📁 문서',
            type: 'folder',
            children: await this.buildDocumentTree(project.documents)
          },
          {
            id: 'characters',
            label: '👥 캐릭터',
            type: 'folder',
            children: project.characters.map(char => ({
              id: `char-${char.id}`,
              label: `${char.name} (${char.role})`,
              type: 'character',
              metadata: { mentions: char.mentionCount }
            }))
          },
          {
            id: 'locations',
            label: '🌍 장소',
            type: 'folder',
            children: project.locations.map(loc => ({
              id: `loc-${loc.id}`,
              label: loc.name,
              type: 'location'
            }))
          }
        ]
      }
    ];
  }
  
  private async buildDocumentTree(documents: Document[]): Promise<TreeNode[]> {
    const tree: TreeNode[] = [];
    const documentMap = new Map<string, Document>();
    
    // 문서를 맵으로 구성
    documents.forEach(doc => documentMap.set(doc.id, doc));
    
    // 루트 문서들부터 시작
    const rootDocs = documents.filter(doc => !doc.parentId);
    
    for (const doc of rootDocs) {
      tree.push(await this.buildDocumentNode(doc, documentMap));
    }
    
    return tree;
  }
  
  private async buildDocumentNode(doc: Document, docMap: Map<string, Document>): Promise<TreeNode> {
    const children = Array.from(docMap.values())
      .filter(child => child.parentId === doc.id)
      .map(child => this.buildDocumentNode(child, docMap));
    
    return {
      id: doc.id,
      label: doc.title,
      type: doc.documentType,
      metadata: {
        wordCount: doc.wordCount,
        lastModified: doc.updatedAt,
        isActive: doc.id === this.getCurrentDocumentId()
      },
      children: await Promise.all(children)
    };
  }
}
```

**집중 모드 시스템:**
```typescript
class FocusModeManager {
  private focusSession: FocusSession | null = null;
  private distractionBlocker: DistractionBlocker;
  
  async enterFocusMode(): Promise<void> {
    this.focusSession = {
      startTime: new Date(),
      initialWordCount: this.getCurrentWordCount(),
      distractions: 0,
      breaks: []
    };
    
    // UI 최소화
    await this.minimizeAllPanels();
    
    // 알림 차단
    this.distractionBlocker.blockNotifications();
    
    // 집중 타이머 시작
    this.startFocusTimer();
    
    // 통계 추적 시작
    this.startFocusTracking();
  }
  
  async exitFocusMode(): Promise<FocusSessionSummary> {
    if (!this.focusSession) return null;
    
    const endTime = new Date();
    const duration = endTime.getTime() - this.focusSession.startTime.getTime();
    const wordsWritten = this.getCurrentWordCount() - this.focusSession.initialWordCount;
    
    const summary: FocusSessionSummary = {
      duration,
      wordsWritten,
      averageWPM: (wordsWritten / (duration / 60000)),
      distractionCount: this.focusSession.distractions,
      breakCount: this.focusSession.breaks.length,
      productivity: this.calculateProductivityScore(this.focusSession)
    };
    
    // UI 복원
    await this.restoreAllPanels();
    
    // 알림 복원
    this.distractionBlocker.restoreNotifications();
    
    // 세션 저장
    await this.saveFocusSession(summary);
    
    this.focusSession = null;
    
    return summary;
  }
  
  private calculateProductivityScore(session: FocusSession): number {
    const baseScore = 100;
    const distractionPenalty = session.distractions * 5;
    const breakBonus = Math.min(session.breaks.length * 2, 10); // 적절한 휴식은 보너스
    
    return Math.max(0, baseScore - distractionPenalty + breakBonus);
  }
}
```

#### 사이드바 카드 시스템

**카드 상태 관리:**
```typescript
type CardState = 'collapsed' | 'peek' | 'expanded';

interface SmartCard {
  id: string;
  title: string;
  state: CardState;
  autoExpand: boolean;
  triggers: CardTrigger[];
  content: React.ComponentType;
}

interface CardTrigger {
  type: 'character_mention' | 'typing_pause' | 'scene_change';
  condition: (context: EditorContext) => boolean;
  action: 'expand' | 'peek' | 'collapse';
}
```

**애니메이션 시스템:**
```typescript
const cardVariants = {
  collapsed: {
    height: 48,
    opacity: 0.7,
    transition: { type: "spring", stiffness: 300, damping: 30 }
  },
  peek: {
    height: 120,
    opacity: 0.9,
    transition: { type: "spring", stiffness: 300, damping: 30 }
  },
  expanded: {
    height: "auto",
    opacity: 1,
    transition: { type: "spring", stiffness: 300, damping: 30 }
  }
};
```

### 4. AI 채팅 어시스턴트 (맥락 인식 창작 파트너)

#### 대화 관리 시스템 (프로젝트 맥락 통합)
```typescript
interface AIChatSystem {
  // 세션 관리 (프로젝트별 지속성)
  sessionManager: ProjectAwareChatSessionManager;
  
  // 맥락 제공자 (실시간 프로젝트 상태)
  contextProvider: DeepProjectContextProvider;
  
  // 모드별 응답 생성
  responseGenerator: MultiModalAIResponseGenerator;
  
  // 액션 실행 시스템
  actionHandler: SmartActionHandler;
  
  // 사용량 추적 (구독 제한)
  usageTracker: AIUsageTracker;
}

interface EnhancedChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  
  // 맥락 정보
  context: {
    currentDocument: string;
    selectedText?: string;
    activeCharacters: Character[];
    sceneType: SceneType;
    userIntent: 'writing_help' | 'brainstorming' | 'research' | 'editing';
  };
  
  // 실행 가능한 액션들
  actions: SmartChatAction[];
  
  // 메타데이터
  metadata: {
    processingTime: number;
    tokensUsed: number;
    confidence: number;
  };
}

interface SmartChatAction {
  type: 'insert_text' | 'replace_selection' | 'create_character' | 'add_location' | 'regenerate';
  label: string;
  description: string;
  payload: any;
  insertPosition?: 'cursor' | 'paragraph_end' | 'new_paragraph';
  handler: (payload: any) => Promise<void>;
}
```

#### 모드별 특화 시스템

**글쓰기 지원 모드:**
```typescript
class WritingAssistantMode {
  private quickPrompts = [
    {
      label: '이 장면을 더 긴장감 있게',
      prompt: (context) => `
        다음 장면을 더 긴장감 있고 몰입도 높게 다시 써주세요:
        
        현재 텍스트: "${context.selectedText}"
        
        캐릭터 맥락: ${context.activeCharacters.map(c => `${c.name}(${c.role})`).join(', ')}
        씬 유형: ${context.sceneType}
        
        개선 방향:
        - 감각적 묘사 강화
        - 내적 긴장감 표현
        - 리듬감 있는 문장 구성
      `
    },
    {
      label: '대화를 자연스럽게',
      prompt: (context) => `
        다음 대화를 더 자연스럽고 캐릭터의 개성이 드러나도록 개선해주세요:
        
        현재 대화: "${context.selectedText}"
        
        캐릭터 정보:
        ${context.activeCharacters.map(c => `
        - ${c.name}: ${c.description}
          말투 특징: ${c.dialogueStyle}
        `).join('\n')}
        
        개선 포인트:
        - 캐릭터별 말투 차별화
        - 자연스러운 대화 흐름
        - 감정과 의도가 드러나는 표현
      `
    }
  ];
  
  async processWritingRequest(message: string, context: ChatContext): Promise<ChatResponse> {
    // 사용자 의도 분석
    const intent = await this.analyzeUserIntent(message);
    
    // 맥락 기반 프롬프트 생성
    const enhancedPrompt = await this.buildContextualPrompt(message, context, intent);
    
    // AI 응답 생성
    const response = await this.generateAIResponse(enhancedPrompt);
    
    // 실행 가능한 액션 생성
    const actions = this.generateActions(response, context);
    
    return {
      content: response.text,
      actions,
      suggestions: this.generateFollowUpSuggestions(intent, context)
    };
  }
  
  private async buildContextualPrompt(
    userMessage: string, 
    context: ChatContext, 
    intent: UserIntent
  ): Promise<string> {
    const basePrompt = `
    당신은 전문 소설 편집자이자 창작 멘토입니다. 작가의 요청에 맞춰 구체적이고 실용적인 도움을 제공해주세요.
    
    현재 프로젝트 정보:
    - 장르: ${context.project.genre}
    - 현재 챕터: ${context.currentChapter.title}
    - 진행률: ${context.project.wordCount}/${context.project.targetWordCount}단어
    
    활성 캐릭터:
    ${context.activeCharacters.map(c => `
    - ${c.name} (${c.role}): ${c.description}
      특징: ${c.traits.join(', ')}
      관계: ${Object.entries(c.relationships).map(([name, rel]) => `${name}과 ${rel}`).join(', ')}
    `).join('\n')}
    
    현재 씬 맥락:
    - 유형: ${context.sceneType}
    - 장소: ${context.currentLocation?.name || '미지정'}
    - 이전 텍스트: "${context.previousText.slice(-300)}"
    ${context.selectedText ? `- 선택된 텍스트: "${context.selectedText}"` : ''}
    
    작가의 요청: ${userMessage}
    
    응답 가이드라인:
    - 구체적이고 실행 가능한 조언 제공
    - 캐릭터 일관성 유지
    - 장르 특성 반영
    - 한국어 창작 특성 고려
    `;
    
    return basePrompt;
  }
}
```

**브레인스토밍 모드:**
```typescript
class BrainstormingMode {
  private creativityTechniques = [
    'what_if_scenarios',
    'character_motivation_deep_dive',
    'plot_twist_generation',
    'world_building_expansion',
    'conflict_escalation'
  ];
  
  async generateIdeas(topic: string, context: ChatContext): Promise<BrainstormingResult> {
    const technique = this.selectBestTechnique(topic, context);
    
    switch (technique) {
      case 'what_if_scenarios':
        return this.generateWhatIfScenarios(topic, context);
      
      case 'character_motivation_deep_dive':
        return this.exploreCharacterMotivations(context.activeCharacters);
      
      case 'plot_twist_generation':
        return this.generatePlotTwists(context);
      
      default:
        return this.generateGeneralIdeas(topic, context);
    }
  }
  
  private async generateWhatIfScenarios(topic: string, context: ChatContext): Promise<BrainstormingResult> {
    const prompt = `
    "${topic}"에 대한 창의적인 "만약에..." 시나리오를 5개 생성해주세요.
    
    현재 스토리 상황:
    - 주인공: ${context.activeCharacters.find(c => c.role === 'protagonist')?.name}
    - 현재 갈등: ${context.currentConflict}
    - 세계관: ${context.project.worldbuilding}
    
    각 시나리오는:
    1. 흥미로운 전개 가능성
    2. 캐릭터 성장 기회
    3. 독자의 예상을 뒤엎는 요소
    를 포함해야 합니다.
    
    형식:
    1. 만약에 [상황]이라면...
       - 즉시 결과: [...]
       - 장기적 영향: [...]
       - 캐릭터 반응: [...]
    `;
    
    const response = await this.callAI(prompt);
    
    return {
      type: 'what_if_scenarios',
      ideas: this.parseWhatIfScenarios(response),
      actions: [
        {
          type: 'create_scene_outline',
          label: '씬 개요 작성',
          handler: (scenario) => this.createSceneOutline(scenario)
        }
      ]
    };
  }
}
```

**연구 모드:**
```typescript
class ResearchMode {
  private knowledgeDomains = [
    'historical_accuracy',
    'cultural_context',
    'technical_details',
    'character_psychology',
    'world_building_consistency'
  ];
  
  async conductResearch(query: string, context: ChatContext): Promise<ResearchResult> {
    const domain = this.identifyResearchDomain(query);
    
    // 프로젝트 내 일관성 체크
    const consistencyCheck = await this.checkInternalConsistency(query, context);
    
    // 외부 지식 기반 연구
    const externalResearch = await this.performExternalResearch(query, domain);
    
    // 창작 적용 가이드
    const applicationGuide = this.generateApplicationGuide(
      query, 
      consistencyCheck, 
      externalResearch, 
      context
    );
    
    return {
      query,
      domain,
      consistencyCheck,
      externalResearch,
      applicationGuide,
      actions: [
        {
          type: 'update_world_building',
          label: '세계관 설정 업데이트',
          handler: (info) => this.updateWorldBuilding(info, context.project)
        },
        {
          type: 'create_reference_note',
          label: '참고 자료 저장',
          handler: (info) => this.createReferenceNote(info, context.project)
        }
      ]
    };
  }
  
  private async checkInternalConsistency(query: string, context: ChatContext): Promise<ConsistencyReport> {
    // 기존 설정과의 일관성 체크
    const relatedElements = await this.findRelatedElements(query, context.project);
    
    const conflicts = [];
    const confirmations = [];
    
    for (const element of relatedElements) {
      const consistency = await this.checkElementConsistency(query, element);
      if (consistency.isConflict) {
        conflicts.push(consistency);
      } else {
        confirmations.push(consistency);
      }
    }
    
    return {
      conflicts,
      confirmations,
      recommendations: this.generateConsistencyRecommendations(conflicts)
    };
  }
}
```

#### 맥락 인식 시스템

**프로젝트 맥락 제공:**
```typescript
class ProjectContextProvider {
  async getContext(projectId: string): Promise<ProjectContext> {
    return {
      characters: await this.getCharacters(projectId),
      currentChapter: await this.getCurrentChapter(projectId),
      recentText: await this.getRecentText(projectId, 1000),
      plotPoints: await this.getPlotPoints(projectId),
      userPreferences: await this.getUserPreferences(projectId)
    };
  }
  
  async getRelevantContext(query: string, projectContext: ProjectContext): Promise<RelevantContext> {
    // 벡터 유사도 검색으로 관련 맥락 추출
    const embeddings = await this.generateEmbeddings(query);
    const relevantChunks = await this.searchSimilarContent(embeddings, projectContext);
    
    return {
      relevantCharacters: this.filterRelevantCharacters(query, projectContext.characters),
      relevantPlotPoints: this.filterRelevantPlotPoints(query, projectContext.plotPoints),
      relevantText: relevantChunks
    };
  }
}
```

### 5. 저작권 원장 (Authorship Ledger)

#### 데이터 모델
```typescript
interface TextSegment {
  id: string;
  documentId: string;
  startPosition: number;
  endPosition: number;
  content: string;
  authorType: 'human' | 'ai_assisted' | 'ai_generated';
  metadata: AuthorshipMetadata;
  createdAt: Date;
}

interface AuthorshipMetadata {
  // AI 지원 메타데이터
  aiModel?: string;
  prompt?: string;
  confidence?: number;
  
  // 인간 작성 메타데이터
  typingSpeed?: number;
  editCount?: number;
  
  // 공통 메타데이터
  sessionId: string;
  userAgent: string;
}
```

#### 실시간 추적 시스템

**DOM 레벨 추적:**
```typescript
class AuthorshipTracker {
  private observer: MutationObserver;
  private segmentMap: Map<Node, TextSegment>;
  
  startTracking(editorElement: HTMLElement) {
    this.observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          this.handleNodeChanges(mutation);
        } else if (mutation.type === 'characterData') {
          this.handleTextChanges(mutation);
        }
      });
    });
    
    this.observer.observe(editorElement, {
      childList: true,
      subtree: true,
      characterData: true,
      characterDataOldValue: true
    });
  }
  
  markText(element: HTMLElement, authorType: AuthorType, metadata: AuthorshipMetadata) {
    element.setAttribute('data-author', authorType);
    element.setAttribute('data-segment-id', this.generateSegmentId());
    
    // 시각적 표시
    this.applyVisualMarking(element, authorType);
    
    // 데이터베이스 저장
    this.saveSegment({
      element,
      authorType,
      metadata,
      content: element.textContent
    });
  }
}
```

## 데이터 모델

### 데이터베이스 스키마

```sql
-- 사용자 및 인증 (Supabase Auth 사용)
-- auth.users 테이블 자동 생성

-- 프로젝트
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  genre TEXT,
  project_type TEXT DEFAULT 'novel',
  description TEXT,
  target_word_count INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- 문서 (챕터/씬)
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES documents(id),
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  order_index INTEGER NOT NULL,
  document_type TEXT CHECK (document_type IN ('part', 'chapter', 'scene')),
  word_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 캐릭터
CREATE TABLE characters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT,
  description TEXT,
  traits JSONB DEFAULT '[]',
  relationships JSONB DEFAULT '{}',
  first_appearance_doc_id UUID REFERENCES documents(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 장소
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  location_type TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 텍스트 세그먼트 (저작권 추적)
CREATE TABLE text_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  start_position INTEGER NOT NULL,
  end_position INTEGER NOT NULL,
  content TEXT NOT NULL,
  author_type TEXT CHECK (author_type IN ('human', 'ai_assisted', 'ai_generated')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

-- AI 채팅 기록
CREATE TABLE chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  messages JSONB DEFAULT '[]',
  context JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Smart Import 작업
CREATE TABLE import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  progress INTEGER DEFAULT 0,
  result JSONB,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- 사용자 설정
CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  language TEXT DEFAULT 'ko',
  theme TEXT DEFAULT 'dark',
  editor_settings JSONB DEFAULT '{}',
  ai_settings JSONB DEFAULT '{}',
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 인덱스 및 성능 최적화

```sql
-- 성능 최적화 인덱스
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_documents_project_id ON documents(project_id);
CREATE INDEX idx_documents_parent_id ON documents(parent_id);
CREATE INDEX idx_text_segments_document_id ON text_segments(document_id);
CREATE INDEX idx_characters_project_id ON characters(project_id);
CREATE INDEX idx_chat_sessions_project_id ON chat_sessions(project_id);

-- 전문 검색 인덱스
CREATE INDEX idx_documents_content_fts ON documents USING gin(to_tsvector('korean', content));
CREATE INDEX idx_characters_search ON characters USING gin(to_tsvector('korean', name || ' ' || COALESCE(description, '')));
```

## 오류 처리

### 오류 분류 및 처리 전략

```typescript
enum ErrorType {
  NETWORK_ERROR = 'network_error',
  AI_SERVICE_ERROR = 'ai_service_error',
  VALIDATION_ERROR = 'validation_error',
  PERMISSION_ERROR = 'permission_error',
  STORAGE_ERROR = 'storage_error'
}

interface ErrorHandler {
  handleError(error: AppError): ErrorResponse;
  recoverFromError(error: AppError): Promise<boolean>;
  reportError(error: AppError): void;
}

class SmartErrorHandler implements ErrorHandler {
  handleError(error: AppError): ErrorResponse {
    switch (error.type) {
      case ErrorType.NETWORK_ERROR:
        return this.handleNetworkError(error);
      case ErrorType.AI_SERVICE_ERROR:
        return this.handleAIServiceError(error);
      case ErrorType.VALIDATION_ERROR:
        return this.handleValidationError(error);
      default:
        return this.handleGenericError(error);
    }
  }
  
  private handleNetworkError(error: AppError): ErrorResponse {
    return {
      message: '네트워크 연결을 확인해주세요.',
      action: 'retry',
      fallback: 'offline_mode'
    };
  }
  
  private handleAIServiceError(error: AppError): ErrorResponse {
    return {
      message: 'AI 서비스가 일시적으로 사용할 수 없습니다.',
      action: 'retry_later',
      fallback: 'basic_editor'
    };
  }
}
```

### 오프라인 지원

```typescript
class OfflineManager {
  private serviceWorker: ServiceWorker;
  private localDB: IDBDatabase;
  
  async enableOfflineMode() {
    // 서비스 워커 등록
    await this.registerServiceWorker();
    
    // 로컬 데이터베이스 초기화
    await this.initLocalDB();
    
    // 중요 데이터 동기화
    await this.syncCriticalData();
  }
  
  async syncWhenOnline() {
    if (navigator.onLine) {
      const pendingChanges = await this.getPendingChanges();
      for (const change of pendingChanges) {
        await this.syncChange(change);
      }
    }
  }
}
```

## 테스트 전략

### 테스트 피라미드

**단위 테스트 (70%)**
- 유틸리티 함수
- 비즈니스 로직
- 컴포넌트 단위 테스트

**통합 테스트 (20%)**
- API 엔드포인트
- 데이터베이스 연동
- AI 서비스 통합

**E2E 테스트 (10%)**
- 핵심 사용자 플로우
- 크로스 브라우저 테스트

### 테스트 도구 및 설정

```typescript
// Jest + Testing Library 설정
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

describe('GhostTextEngine', () => {
  it('should generate suggestion within 300ms', async () => {
    const engine = new GhostTextEngine();
    const context = createMockContext();
    
    const startTime = Date.now();
    const suggestion = await engine.generateSuggestion(context);
    const endTime = Date.now();
    
    expect(endTime - startTime).toBeLessThan(300);
    expect(suggestion).toBeDefined();
  });
  
  it('should cache similar suggestions', async () => {
    const engine = new GhostTextEngine();
    const context = createMockContext();
    
    // 첫 번째 요청
    await engine.generateSuggestion(context);
    
    // 두 번째 요청 (캐시에서 가져와야 함)
    const spy = vi.spyOn(engine, 'callAIService');
    await engine.generateSuggestion(context);
    
    expect(spy).not.toHaveBeenCalled();
  });
});
```

### 성능 테스트

```typescript
// 성능 벤치마크
describe('Performance Tests', () => {
  it('should handle large documents efficiently', async () => {
    const largeDocument = generateLargeDocument(10000); // 10,000 문단
    const editor = new DocumentEditor();
    
    const startTime = performance.now();
    await editor.loadDocument(largeDocument);
    const loadTime = performance.now() - startTime;
    
    expect(loadTime).toBeLessThan(2000); // 2초 이내
  });
  
  it('should maintain 60fps during scrolling', async () => {
    const editor = new DocumentEditor();
    const frameRates: number[] = [];
    
    // 스크롤 성능 측정
    const measureFrameRate = () => {
      let lastTime = performance.now();
      const measure = () => {
        const currentTime = performance.now();
        const fps = 1000 / (currentTime - lastTime);
        frameRates.push(fps);
        lastTime = currentTime;
        
        if (frameRates.length < 60) {
          requestAnimationFrame(measure);
        }
      };
      requestAnimationFrame(measure);
    };
    
    measureFrameRate();
    
    // 스크롤 시뮬레이션
    for (let i = 0; i < 100; i++) {
      editor.scrollBy(0, 100);
      await new Promise(resolve => setTimeout(resolve, 16)); // 60fps
    }
    
    const averageFPS = frameRates.reduce((a, b) => a + b) / frameRates.length;
    expect(averageFPS).toBeGreaterThan(55); // 55fps 이상
  });
});
```

이 설계 문서는 SonnetryAI MVP의 핵심 기능들을 구현하기 위한 상세한 기술적 접근 방법을 제시합니다. 각 컴포넌트는 확장 가능하고 유지보수가 용이하도록 설계되었으며, 성능과 사용자 경험을 최우선으로 고려했습니다.