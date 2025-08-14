# SonnetryAI 기본 환경 구축 및 외부 서비스 연결 설계 문서

## 개요

이 문서는 SonnetryAI의 단계적 구축을 위한 설계 방안을 다룹니다. 외부 API 의존성을 최소화하면서도 완전한 사용자 경험을 제공하고, 이후 실제 서비스들을 점진적으로 연결할 수 있는 확장 가능한 아키텍처를 설계합니다.

## 아키텍처

### 전체 시스템 아키텍처

```mermaid
graph TB
    subgraph "프론트엔드 (React + TypeScript)"
        A[기본 에디터 환경] --> B[목업 AI 시스템]
        A --> C[로컬 데이터 관리]
        B --> D[점진적 기능 활성화]
        C --> D
        
        subgraph "핵심 컴포넌트"
            E[VSCode 스타일 레이아웃]
            F[텍스트 에디터]
            G[프로젝트 관리]
            H[목업 AI 서비스]
            I[서비스 연결 관리자]
        end
        
        A --> E
        E --> F
        E --> G
        B --> H
        D --> I
    end
    
    subgraph "데이터 레이어"
        J[로컬 스토리지]
        K[IndexedDB]
        L[메모리 캐시]
        
        subgraph "목업 데이터"
            M[샘플 프로젝트]
            N[AI 응답 패턴]
            O[Ghost Text 제안]
        end
        
        C --> J
        C --> K
        H --> M
        H --> N
        H --> O
    end
    
    subgraph "외부 서비스 (점진적 연결)"
        P[Supabase - Level 1]
        Q[Anthropic API - Level 2]
        R[Google OAuth - Level 3]
        S[Vercel + Sentry - Level 4]
    end
    
    I -.-> P
    I -.-> Q
    I -.-> R
    I -.-> S
```

### 레벨별 아키텍처 진화

**Level 0: 기본 환경 (목업 모드)**
```typescript
interface Level0Architecture {
  storage: LocalStorageManager;
  ai: MockAIService;
  auth: MockAuthService;
  editor: BasicTextEditor;
  ui: VSCodeStyleLayout;
}
```

**Level 1: Supabase 연결**
```typescript
interface Level1Architecture extends Level0Architecture {
  storage: SupabaseStorageManager;
  auth: SupabaseAuthService;
  realtime: SupabaseRealtimeSync;
}
```

**Level 2: AI 기능 활성화**
```typescript
interface Level2Architecture extends Level1Architecture {
  ai: AnthropicAIService;
  ghostText: RealGhostTextEngine;
  chat: RealAIChatService;
}
```

## 컴포넌트 및 인터페이스

### 1. 기본 에디터 환경

#### VSCode 스타일 레이아웃 시스템
```typescript
interface EditorLayout {
  panels: {
    leftSidebar: ResizablePanel;
    mainEditor: TabBasedEditor;
    rightPanel: CollapsiblePanel;
    statusBar: StatusBar;
  };
  
  state: {
    panelSizes: PanelSizes;
    activeTab: string;
    sidebarCollapsed: boolean;
    rightPanelVisible: boolean;
  };
  
  persistence: LayoutPersistence;
}

interface ResizablePanel {
  minWidth: number;
  maxWidth: number;
  defaultWidth: number;
  onResize: (width: number) => void;
  persistKey: string;
}

class VSCodeStyleLayout implements EditorLayout {
  private panelSizes: PanelSizes = {
    leftSidebar: 350,
    rightPanel: 300
  };
  
  constructor() {
    this.loadPersistedLayout();
    this.setupResizeHandlers();
  }
  
  private setupResizeHandlers() {
    // 패널 크기 조절 핸들러
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        this.handlePanelResize(entry);
      }
    });
    
    // 키보드 단축키 설정
    this.setupKeyboardShortcuts();
  }
  
  private setupKeyboardShortcuts() {
    const shortcuts = {
      'Ctrl+B': () => this.toggleLeftSidebar(),
      'Ctrl+J': () => this.toggleRightPanel(),
      'Ctrl+`': () => this.focusEditor(),
      'Ctrl+1': () => this.focusLeftSidebar(),
      'Ctrl+2': () => this.focusEditor(),
      'Ctrl+3': () => this.focusRightPanel()
    };
    
    Object.entries(shortcuts).forEach(([key, handler]) => {
      this.registerShortcut(key, handler);
    });
  }
}
```

#### 텍스트 에디터 시스템
```typescript
interface TextEditor {
  content: string;
  cursor: CursorPosition;
  selection: TextSelection;
  
  // 기본 편집 기능
  insert: (text: string, position?: number) => void;
  delete: (start: number, end: number) => void;
  undo: () => void;
  redo: () => void;
  
  // 자동 저장
  autoSave: AutoSaveManager;
  
  // 이벤트 핸들러
  onChange: (content: string) => void;
  onCursorMove: (position: CursorPosition) => void;
  onSelectionChange: (selection: TextSelection) => void;
}

class BasicTextEditor implements TextEditor {
  private content: string = '';
  private history: EditHistory = new EditHistory();
  private autoSaveManager: AutoSaveManager;
  
  constructor(initialContent: string = '') {
    this.content = initialContent;
    this.autoSaveManager = new AutoSaveManager(this);
    this.setupEventListeners();
  }
  
  insert(text: string, position?: number): void {
    const pos = position ?? this.cursor.position;
    const newContent = this.content.slice(0, pos) + text + this.content.slice(pos);
    
    this.history.push({
      type: 'insert',
      position: pos,
      text: text,
      previousContent: this.content
    });
    
    this.content = newContent;
    this.cursor.position = pos + text.length;
    this.onChange(this.content);
  }
  
  private setupEventListeners(): void {
    // 키보드 이벤트 처리
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'z':
            e.preventDefault();
            e.shiftKey ? this.redo() : this.undo();
            break;
          case 's':
            e.preventDefault();
            this.autoSaveManager.forceSave();
            break;
        }
      }
    });
  }
}

class AutoSaveManager {
  private saveTimer: NodeJS.Timeout | null = null;
  private lastSavedContent: string = '';
  private saveInterval: number = 2000; // 2초
  
  constructor(private editor: TextEditor) {
    this.setupAutoSave();
  }
  
  private setupAutoSave(): void {
    this.editor.onChange = (content: string) => {
      this.debouncedSave(content);
    };
  }
  
  private debouncedSave(content: string): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }
    
    this.saveTimer = setTimeout(() => {
      if (content !== this.lastSavedContent) {
        this.save(content);
      }
    }, this.saveInterval);
  }
  
  private async save(content: string): Promise<void> {
    try {
      await this.persistContent(content);
      this.lastSavedContent = content;
      this.updateSaveStatus('saved');
    } catch (error) {
      this.updateSaveStatus('error');
      console.error('Auto-save failed:', error);
    }
  }
}
```

### 2. 목업 AI 시스템

#### 목업 서비스 아키텍처
```typescript
interface MockAIService {
  ghostText: MockGhostTextService;
  chat: MockChatService;
  smartImport: MockSmartImportService;
  
  // 목업 데이터 관리
  mockData: MockDataManager;
  
  // 실제 서비스로 전환
  upgrade: (realService: RealAIService) => void;
}

class MockGhostTextService {
  private suggestions: Map<string, string[]> = new Map();
  private responseDelay: number = 300; // 실제 API 응답 시간 시뮬레이션
  
  constructor() {
    this.loadMockSuggestions();
  }
  
  async generateSuggestion(context: WritingContext): Promise<GhostTextSuggestion> {
    // 실제 API 지연 시뮬레이션
    await this.simulateDelay();
    
    const contextKey = this.generateContextKey(context);
    const suggestions = this.suggestions.get(contextKey) || this.getDefaultSuggestions();
    
    const suggestion = this.selectBestSuggestion(suggestions, context);
    
    return {
      text: suggestion,
      confidence: 0.8, // 목업 신뢰도
      source: 'mock',
      metadata: {
        processingTime: this.responseDelay,
        contextMatches: suggestions.length
      }
    };
  }
  
  private loadMockSuggestions(): void {
    // 장르별, 상황별 목업 제안들
    this.suggestions.set('dialogue_start', [
      '"그런데 말이야,"',
      '"잠깐만, 뭔가 이상해."',
      '"정말 그렇게 생각해?"',
      '"아니, 그게 아니라..."'
    ]);
    
    this.suggestions.set('action_scene', [
      '그 순간 문이 열렸다.',
      '갑자기 뒤에서 소리가 났다.',
      '심장이 빠르게 뛰기 시작했다.',
      '모든 것이 순식간에 일어났다.'
    ]);
    
    this.suggestions.set('description', [
      '햇살이 창문을 통해 스며들었다.',
      '공기 중에는 묘한 긴장감이 흘렀다.',
      '그곳은 생각보다 조용했다.',
      '시간이 멈춘 것 같았다.'
    ]);
  }
  
  private generateContextKey(context: WritingContext): string {
    // 간단한 컨텍스트 분류 로직
    const lastSentence = context.previousText.split('.').pop()?.trim() || '';
    
    if (lastSentence.includes('"') || lastSentence.includes('말했다')) {
      return 'dialogue_start';
    }
    
    if (lastSentence.includes('달렸다') || lastSentence.includes('뛰었다')) {
      return 'action_scene';
    }
    
    return 'description';
  }
  
  private async simulateDelay(): Promise<void> {
    return new Promise(resolve => {
      setTimeout(resolve, this.responseDelay);
    });
  }
}

class MockChatService {
  private responsePatterns: Map<string, ChatResponsePattern[]> = new Map();
  private conversationHistory: ChatMessage[] = [];
  
  constructor() {
    this.loadResponsePatterns();
  }
  
  async sendMessage(message: string, mode: ChatMode): Promise<ChatResponse> {
    await this.simulateTypingDelay(message.length);
    
    const pattern = this.findBestPattern(message, mode);
    const response = this.generateResponse(pattern, message);
    
    // 대화 히스토리 업데이트
    this.conversationHistory.push(
      { role: 'user', content: message, timestamp: new Date() },
      { role: 'assistant', content: response.content, timestamp: new Date() }
    );
    
    return response;
  }
  
  private loadResponsePatterns(): void {
    // 글쓰기 지원 모드 패턴
    this.responsePatterns.set('writing_help', [
      {
        keywords: ['개선', '더 좋게', '수정'],
        template: '선택하신 텍스트를 다음과 같이 개선해보는 것은 어떨까요?\n\n{improved_text}\n\n주요 개선 포인트:\n- 더 생생한 묘사\n- 감정 표현 강화\n- 리듬감 있는 문장 구성',
        actions: ['insert_text', 'replace_selection']
      },
      {
        keywords: ['계속', '이어서', '다음'],
        template: '현재 흐름을 이어서 다음과 같이 계속 써보시는 것은 어떨까요?\n\n{continuation}\n\n이 방향으로 스토리를 전개하면 독자의 관심을 더 끌 수 있을 것 같습니다.',
        actions: ['insert_text']
      }
    ]);
    
    // 브레인스토밍 모드 패턴
    this.responsePatterns.set('brainstorming', [
      {
        keywords: ['아이디어', '생각', '제안'],
        template: '흥미로운 아이디어들을 몇 가지 제안해드릴게요:\n\n1. {idea_1}\n2. {idea_2}\n3. {idea_3}\n\n이 중에서 어떤 방향이 가장 매력적으로 느껴지시나요?',
        actions: ['create_outline']
      }
    ]);
  }
  
  private async simulateTypingDelay(messageLength: number): Promise<void> {
    // 실제 AI가 타이핑하는 것처럼 지연 시뮬레이션
    const baseDelay = 1000;
    const charDelay = messageLength * 20; // 글자당 20ms
    const totalDelay = Math.min(baseDelay + charDelay, 5000); // 최대 5초
    
    return new Promise(resolve => setTimeout(resolve, totalDelay));
  }
}
```

### 3. 로컬 데이터 관리

#### 스토리지 추상화 레이어
```typescript
interface StorageManager {
  // 프로젝트 관리
  saveProject: (project: Project) => Promise<void>;
  loadProject: (id: string) => Promise<Project>;
  listProjects: () => Promise<ProjectSummary[]>;
  deleteProject: (id: string) => Promise<void>;
  
  // 문서 관리
  saveDocument: (document: Document) => Promise<void>;
  loadDocument: (id: string) => Promise<Document>;
  
  // 설정 관리
  saveSettings: (settings: UserSettings) => Promise<void>;
  loadSettings: () => Promise<UserSettings>;
  
  // 백업 및 복원
  exportData: () => Promise<ExportData>;
  importData: (data: ExportData) => Promise<void>;
}

class LocalStorageManager implements StorageManager {
  private readonly PREFIX = 'sonnetryai_';
  private cache: Map<string, any> = new Map();
  
  async saveProject(project: Project): Promise<void> {
    const key = `${this.PREFIX}project_${project.id}`;
    const data = {
      ...project,
      updatedAt: new Date().toISOString(),
      version: '1.0'
    };
    
    localStorage.setItem(key, JSON.stringify(data));
    this.cache.set(key, data);
    
    // 프로젝트 목록 업데이트
    await this.updateProjectList(project);
  }
  
  async loadProject(id: string): Promise<Project> {
    const key = `${this.PREFIX}project_${id}`;
    
    // 캐시 확인
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }
    
    // 로컬 스토리지에서 로드
    const data = localStorage.getItem(key);
    if (!data) {
      throw new Error(`Project not found: ${id}`);
    }
    
    const project = JSON.parse(data);
    this.cache.set(key, project);
    
    return project;
  }
  
  async listProjects(): Promise<ProjectSummary[]> {
    const listKey = `${this.PREFIX}project_list`;
    const listData = localStorage.getItem(listKey);
    
    if (!listData) {
      return [];
    }
    
    return JSON.parse(listData);
  }
  
  private async updateProjectList(project: Project): Promise<void> {
    const projects = await this.listProjects();
    const existingIndex = projects.findIndex(p => p.id === project.id);
    
    const summary: ProjectSummary = {
      id: project.id,
      title: project.title,
      genre: project.genre,
      wordCount: project.wordCount,
      updatedAt: project.updatedAt,
      createdAt: project.createdAt
    };
    
    if (existingIndex >= 0) {
      projects[existingIndex] = summary;
    } else {
      projects.push(summary);
    }
    
    // 최근 수정순으로 정렬
    projects.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    
    const listKey = `${this.PREFIX}project_list`;
    localStorage.setItem(listKey, JSON.stringify(projects));
  }
}

class IndexedDBManager implements StorageManager {
  private db: IDBDatabase | null = null;
  private readonly DB_NAME = 'SonnetryAI';
  private readonly DB_VERSION = 1;
  
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // 프로젝트 스토어
        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
          projectStore.createIndex('updatedAt', 'updatedAt', { unique: false });
          projectStore.createIndex('genre', 'genre', { unique: false });
        }
        
        // 문서 스토어
        if (!db.objectStoreNames.contains('documents')) {
          const docStore = db.createObjectStore('documents', { keyPath: 'id' });
          docStore.createIndex('projectId', 'projectId', { unique: false });
          docStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        
        // 설정 스토어
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
    });
  }
  
  async saveProject(project: Project): Promise<void> {
    if (!this.db) await this.init();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['projects'], 'readwrite');
      const store = transaction.objectStore('projects');
      
      const request = store.put({
        ...project,
        updatedAt: new Date().toISOString()
      });
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }
}
```

### 4. 점진적 기능 활성화 시스템

#### 서비스 레벨 관리자
```typescript
interface ServiceLevelManager {
  currentLevel: ServiceLevel;
  availableServices: Map<ServiceLevel, ServiceConfig>;
  
  // 레벨 전환
  upgradeToLevel: (level: ServiceLevel) => Promise<UpgradeResult>;
  downgradeToLevel: (level: ServiceLevel) => Promise<void>;
  
  // 서비스 상태 확인
  checkServiceHealth: () => Promise<ServiceHealthReport>;
  
  // 기능 활성화 상태
  isFeatureEnabled: (feature: FeatureName) => boolean;
}

enum ServiceLevel {
  LEVEL_0_BASIC = 0,      // 기본 에디터 + 목업
  LEVEL_1_SUPABASE = 1,   // Supabase 연결
  LEVEL_2_AI = 2,         // AI 서비스 연결
  LEVEL_3_AUTH = 3,       // OAuth 연결
  LEVEL_4_PRODUCTION = 4  // 전체 프로덕션 환경
}

class ServiceLevelManager implements ServiceLevelManager {
  private currentLevel: ServiceLevel = ServiceLevel.LEVEL_0_BASIC;
  private services: Map<string, ServiceAdapter> = new Map();
  
  constructor() {
    this.initializeServices();
  }
  
  private initializeServices(): void {
    // Level 0: 기본 서비스들
    this.services.set('storage', new LocalStorageAdapter());
    this.services.set('ai', new MockAIAdapter());
    this.services.set('auth', new MockAuthAdapter());
    
    // 상위 레벨 서비스들은 필요시 초기화
  }
  
  async upgradeToLevel(targetLevel: ServiceLevel): Promise<UpgradeResult> {
    if (targetLevel <= this.currentLevel) {
      return { success: true, message: 'Already at or above target level' };
    }
    
    const upgradePath = this.calculateUpgradePath(this.currentLevel, targetLevel);
    const results: UpgradeStepResult[] = [];
    
    for (const step of upgradePath) {
      try {
        const result = await this.executeUpgradeStep(step);
        results.push(result);
        
        if (!result.success) {
          // 실패 시 롤백
          await this.rollbackToLevel(this.currentLevel);
          return {
            success: false,
            message: `Upgrade failed at step: ${step.description}`,
            details: results
          };
        }
      } catch (error) {
        return {
          success: false,
          message: `Upgrade error: ${error.message}`,
          details: results
        };
      }
    }
    
    this.currentLevel = targetLevel;
    return {
      success: true,
      message: `Successfully upgraded to Level ${targetLevel}`,
      details: results
    };
  }
  
  private async executeUpgradeStep(step: UpgradeStep): Promise<UpgradeStepResult> {
    switch (step.type) {
      case 'connect_supabase':
        return await this.connectSupabase(step.config);
      
      case 'connect_ai':
        return await this.connectAIService(step.config);
      
      case 'connect_oauth':
        return await this.connectOAuth(step.config);
      
      case 'setup_monitoring':
        return await this.setupMonitoring(step.config);
      
      default:
        throw new Error(`Unknown upgrade step type: ${step.type}`);
    }
  }
  
  private async connectSupabase(config: SupabaseConfig): Promise<UpgradeStepResult> {
    try {
      // Supabase 클라이언트 초기화
      const supabaseAdapter = new SupabaseAdapter(config);
      await supabaseAdapter.testConnection();
      
      // 기존 로컬 데이터 마이그레이션
      const migrationResult = await this.migrateLocalDataToSupabase(supabaseAdapter);
      
      // 서비스 교체
      this.services.set('storage', supabaseAdapter);
      this.services.set('auth', new SupabaseAuthAdapter(config));
      
      return {
        success: true,
        stepType: 'connect_supabase',
        message: 'Supabase connected successfully',
        details: {
          migratedProjects: migrationResult.projectCount,
          migratedDocuments: migrationResult.documentCount
        }
      };
    } catch (error) {
      return {
        success: false,
        stepType: 'connect_supabase',
        message: `Supabase connection failed: ${error.message}`,
        error
      };
    }
  }
  
  isFeatureEnabled(feature: FeatureName): boolean {
    const featureRequirements: Record<FeatureName, ServiceLevel> = {
      'basic_editor': ServiceLevel.LEVEL_0_BASIC,
      'mock_ai': ServiceLevel.LEVEL_0_BASIC,
      'real_storage': ServiceLevel.LEVEL_1_SUPABASE,
      'real_auth': ServiceLevel.LEVEL_1_SUPABASE,
      'real_ai': ServiceLevel.LEVEL_2_AI,
      'social_login': ServiceLevel.LEVEL_3_AUTH,
      'monitoring': ServiceLevel.LEVEL_4_PRODUCTION
    };
    
    return this.currentLevel >= featureRequirements[feature];
  }
}
```

#### 서비스 어댑터 패턴
```typescript
interface ServiceAdapter {
  name: string;
  level: ServiceLevel;
  isConnected: boolean;
  
  connect: (config?: any) => Promise<void>;
  disconnect: () => Promise<void>;
  healthCheck: () => Promise<HealthStatus>;
}

class MockAIAdapter implements ServiceAdapter {
  name = 'Mock AI Service';
  level = ServiceLevel.LEVEL_0_BASIC;
  isConnected = true;
  
  async connect(): Promise<void> {
    // 목업 서비스는 항상 연결됨
  }
  
  async disconnect(): Promise<void> {
    // 목업 서비스는 연결 해제 불가
  }
  
  async healthCheck(): Promise<HealthStatus> {
    return {
      status: 'healthy',
      responseTime: 100,
      lastCheck: new Date(),
      details: {
        mockDataLoaded: true,
        responsePatterns: 50
      }
    };
  }
}

class AnthropicAIAdapter implements ServiceAdapter {
  name = 'Anthropic Claude API';
  level = ServiceLevel.LEVEL_2_AI;
  isConnected = false;
  
  private client: AnthropicClient | null = null;
  
  async connect(config: AnthropicConfig): Promise<void> {
    this.client = new AnthropicClient({
      apiKey: config.apiKey,
      baseURL: config.baseURL
    });
    
    // 연결 테스트
    await this.testConnection();
    this.isConnected = true;
  }
  
  async disconnect(): Promise<void> {
    this.client = null;
    this.isConnected = false;
  }
  
  async healthCheck(): Promise<HealthStatus> {
    if (!this.isConnected || !this.client) {
      return {
        status: 'disconnected',
        responseTime: 0,
        lastCheck: new Date()
      };
    }
    
    try {
      const startTime = Date.now();
      await this.client.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'test' }]
      });
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'healthy',
        responseTime,
        lastCheck: new Date(),
        details: {
          model: 'claude-3-sonnet-20240229',
          apiVersion: '2023-06-01'
        }
      };
    } catch (error) {
      return {
        status: 'error',
        responseTime: 0,
        lastCheck: new Date(),
        error: error.message
      };
    }
  }
  
  private async testConnection(): Promise<void> {
    if (!this.client) {
      throw new Error('Client not initialized');
    }
    
    try {
      await this.client.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hello' }]
      });
    } catch (error) {
      throw new Error(`API connection test failed: ${error.message}`);
    }
  }
}
```

## 데이터 모델

### 프로젝트 및 문서 구조
```typescript
interface Project {
  id: string;
  title: string;
  description?: string;
  genre: Genre;
  type: ProjectType;
  
  // 메타데이터
  createdAt: string;
  updatedAt: string;
  wordCount: number;
  targetWordCount?: number;
  
  // 구조
  documents: Document[];
  characters: Character[];
  locations: Location[];
  
  // 설정
  settings: ProjectSettings;
  
  // 버전 관리
  version: string;
  dataSource: 'local' | 'supabase';
}

interface Document {
  id: string;
  projectId: string;
  title: string;
  content: string;
  
  // 계층 구조
  parentId?: string;
  order: number;
  type: DocumentType;
  
  // 메타데이터
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  
  // 저작권 정보 (향후 확장)
  authorshipSegments?: AuthorshipSegment[];
}

enum Genre {
  FANTASY = 'fantasy',
  ROMANCE = 'romance',
  MYSTERY = 'mystery',
  SCIFI = 'scifi',
  THRILLER = 'thriller',
  DRAMA = 'drama',
  COMEDY = 'comedy',
  HORROR = 'horror'
}

enum ProjectType {
  NOVEL = 'novel',
  SHORT_STORY = 'short_story',
  SERIES = 'series',
  SCREENPLAY = 'screenplay',
  POETRY = 'poetry'
}

enum DocumentType {
  CHAPTER = 'chapter',
  SCENE = 'scene',
  CHARACTER_PROFILE = 'character_profile',
  LOCATION_PROFILE = 'location_profile',
  OUTLINE = 'outline',
  NOTES = 'notes'
}
```

## 오류 처리

### 점진적 성능 저하 (Graceful Degradation)
```typescript
class GracefulDegradationManager {
  private fallbackStrategies: Map<string, FallbackStrategy> = new Map();
  
  constructor() {
    this.setupFallbackStrategies();
  }
  
  private setupFallbackStrategies(): void {
    // AI 서비스 실패 시 목업으로 대체
    this.fallbackStrategies.set('ai_service_failure', {
      detect: (error) => error.type === 'AI_API_ERROR',
      fallback: async () => {
        console.warn('AI service failed, falling back to mock service');
        return new MockAIAdapter();
      },
      recovery: async () => {
        // 주기적으로 실제 서비스 복구 시도
        setInterval(this.attemptAIServiceRecovery, 60000);
      }
    });
    
    // 스토리지 실패 시 로컬 스토리지로 대체
    this.fallbackStrategies.set('storage_failure', {
      detect: (error) => error.type === 'STORAGE_ERROR',
      fallback: async () => {
        console.warn('Remote storage failed, using local storage');
        return new LocalStorageAdapter();
      },
      recovery: async () => {
        // 연결 복구 시 동기화
        this.scheduleDataSync();
      }
    });
  }
  
  async handleError(error: ServiceError): Promise<ServiceAdapter | null> {
    for (const [name, strategy] of this.fallbackStrategies) {
      if (strategy.detect(error)) {
        const fallbackService = await strategy.fallback();
        strategy.recovery();
        return fallbackService;
      }
    }
    
    return null;
  }
}
```

## 테스트 전략

### 목업 서비스 테스트
```typescript
describe('MockAIService', () => {
  let mockAI: MockAIService;
  
  beforeEach(() => {
    mockAI = new MockAIService();
  });
  
  test('should generate ghost text suggestions', async () => {
    const context: WritingContext = {
      previousText: '그는 문을 열었다.',
      sceneType: 'action'
    };
    
    const suggestion = await mockAI.ghostText.generateSuggestion(context);
    
    expect(suggestion.text).toBeDefined();
    expect(suggestion.source).toBe('mock');
    expect(suggestion.confidence).toBeGreaterThan(0);
  });
  
  test('should simulate realistic response times', async () => {
    const startTime = Date.now();
    await mockAI.ghostText.generateSuggestion({} as WritingContext);
    const responseTime = Date.now() - startTime;
    
    expect(responseTime).toBeGreaterThanOrEqual(250);
    expect(responseTime).toBeLessThanOrEqual(400);
  });
});

describe('ServiceLevelManager', () => {
  let manager: ServiceLevelManager;
  
  beforeEach(() => {
    manager = new ServiceLevelManager();
  });
  
  test('should start at Level 0', () => {
    expect(manager.currentLevel).toBe(ServiceLevel.LEVEL_0_BASIC);
    expect(manager.isFeatureEnabled('basic_editor')).toBe(true);
    expect(manager.isFeatureEnabled('real_ai')).toBe(false);
  });
  
  test('should upgrade services progressively', async () => {
    const result = await manager.upgradeToLevel(ServiceLevel.LEVEL_1_SUPABASE);
    
    expect(result.success).toBe(true);
    expect(manager.currentLevel).toBe(ServiceLevel.LEVEL_1_SUPABASE);
    expect(manager.isFeatureEnabled('real_storage')).toBe(true);
  });
});
```