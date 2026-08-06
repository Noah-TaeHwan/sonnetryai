# SonnetryAI - 제품 요구사항 명세서 (PRD) v2.2
*최종 수정일: 2025년 1월 21일*

---

## 1. 문서 개요

### 1.1 문서 정보
- **제품명**: SonnetryAI
- **도메인**: sonnetry.ai
- **문서 버전**: 2.2
- **작성자**: Product Management Team
- **대상 독자**: 개발팀, 디자인팀, QA팀, 경영진

### 1.2 문서 목적
본 PRD는 KIRO IDE 분석과 실제 작가 워크플로우 연구를 바탕으로 SonnetryAI의 MVP 개발을 위한 상세 요구사항을 정의합니다. 특히 카드 기반 사이드바 구조, AI Chat Assistant, Smart Import 시스템, 그리고 프로그레시브 디스클로저 아키텍처를 중심으로 합니다.

### 1.3 제품 비전
"작가들이 개발자만큼 체계적이고 효율적으로 창작할 수 있도록 돕는 AI 기반 글쓰기 IDE"

### 1.4 v2.2 주요 업데이트
- ✅ **Smart Import System**: AI 기반 자동 원고 분석 및 마이그레이션
- ✅ **Anthropic Claude API 통합**: 글쓰기 최적화 AI 모델
- ✅ **Onboarding Wizard**: Smart Import 기반 온보딩 플로우
- ✅ **Migration Analytics**: 임포트 품질 분석 및 보고

---

## 2. 핵심 인사이트 및 설계 원칙

### 2.1 KIRO IDE에서 학습한 핵심 원칙
1. **Structure Before Speed**: 체계적 프로세스를 강제하면서도 사용성 유지
2. **Progressive Disclosure**: 복잡한 기능을 단계적으로 노출
3. **Context-Aware Interface**: 현재 작업에 따라 관련 도구 자동 표시
4. **Cognitive Load Reduction**: 필요한 정보만 적절한 시점에 제공
5. **AI-Native Experience**: AI가 자연스럽게 통합된 작업 환경
6. **Zero-Friction Onboarding**: 기존 작업물 기반 즉시 시작 **(신규)**

### 2.2 작가 워크플로우 핵심 발견사항
- **2단계 도구 패턴**: 초고(Scrivener) → 최종고(Word)
- **참조 정보 우선순위**: 캐릭터 정보 > 이전 씬 > 연구 자료 > 타임라인
- **웹소설 vs 전통소설**: 출간 빈도와 피드백 통합 방식의 극명한 차이
- **인터럽션 민감성**: 탭 전환이나 화면 변경을 극도로 기피
- **AI 상호작용 선호**: 대화형 인터페이스를 통한 점진적 개선 선호
- **마이그레이션 장벽**: 기존 도구에서 전환시 재작업 부담이 최대 장애물 **(신규)**

---

## 3. 타겟 사용자 재정의

### 3.1 Primary Persona: "전통 소설가 Sarah"
- **배경**: 프리랜스 판타지 소설가, 32세
- **작업 패턴**: 장편 소설, 6-12개월 집필 기간
- **현재 도구**: Scrivener (초고) → Word (최종고)
- **전환 장벽**: 300페이지 원고를 새 도구로 옮기는 것에 대한 부담
- **핵심 니즈**: 
  - 복잡한 세계관과 다중 POV 관리
  - 장기 프로젝트의 일관성 유지
  - 깊이 있는 캐릭터 개발
  - **기존 작업물의 원활한 이전** **(신규)**

### 3.2 Secondary Persona: "웹소설 작가 김민수"
- **배경**: 전업 웹소설 작가, 28세
- **작업 패턴**: 일일 연재, 1,000-3,000자/일
- **현재 도구**: Word + Notion (캐릭터 관리)
- **전환 장벽**: 수백 개 챕터와 복잡한 설정 자료 재정리
- **핵심 니즈**:
  - 빠른 콘텐츠 생성과 일정 관리
  - 독자 피드백 실시간 반영
  - 멀티 플랫폼 연재 관리
  - **기존 연재물의 자동 구조화** **(신규)**

---

## 4. Smart Import System (신규 핵심 기능)

### 4.1 Smart Import 개요

#### 4.1.1 시스템 목적
기존 작가들이 다른 플랫폼에서 작업한 원고를 SonnetryAI로 원활하게 이전할 수 있도록 AI 기반 자동 분석 및 구조화를 제공하여, 마치 처음부터 SonnetryAI에서 작업한 것처럼 모든 기능을 즉시 활용할 수 있게 합니다.

#### 4.1.2 핵심 가치
- **Zero Friction Migration**: 수동 재작업 없이 즉시 시작
- **Intelligent Structure Discovery**: AI가 원고 구조 자동 파악
- **Complete Feature Utilization**: 모든 고급 기능 즉시 사용 가능
- **Time-to-Value Reduction**: 가입 후 5분 내 작업 시작

### 4.2 지원 형식 및 소스

#### 4.2.1 지원 파일 형식
```typescript
interface SupportedFormats {
  documents: {
    word: ['.docx', '.doc', '.rtf'];
    text: ['.txt', '.md', '.markdown'];
    web: ['.html', '.epub'];
    specialized: ['.scriv', '.fdx'];  // Scrivener, Final Draft
  };
  
  cloudServices: {
    googleDocs: boolean;
    dropbox: boolean;
    oneDrive: boolean;
  };
  
  limitations: {
    maxFileSize: '100MB';
    maxChapterCount: 1000;
    supportedLanguages: ['en', 'ko', 'ja', 'zh', 'es', 'fr'];
  };
}
```

### 4.3 AI 분석 엔진

#### 4.3.1 분석 프로세스
```typescript
interface SmartImportProcess {
  stages: {
    1: 'Document Parsing';      // 문서 구조 파싱
    2: 'Content Analysis';      // 내용 분석
    3: 'Entity Extraction';     // 엔티티 추출
    4: 'Structure Discovery';   // 구조 발견
    5: 'Relationship Mapping';  // 관계 매핑
    6: 'Timeline Inference';    // 타임라인 추론
    7: 'Style Analysis';        // 문체 분석
    8: 'Project Setup';         // 프로젝트 설정
  };
  
  aiModel: {
    primary: 'Claude-3.5-Sonnet';
    fallback: 'Claude-3.5-Haiku';
    specialTasks: {
      characterExtraction: 'Claude-3.5-Sonnet';
      chapterSplitting: 'Claude-3.5-Haiku';
      styleAnalysis: 'Claude-3.5-Sonnet';
    };
  };
}
```

#### 4.3.2 추출 및 생성 요소
```typescript
interface ExtractedElements {
  // 구조적 요소
  structure: {
    chapters: Chapter[];
    scenes: Scene[];
    parts?: Part[];
    acts?: Act[];
  };
  
  // 스토리 요소
  storyElements: {
    characters: {
      main: Character[];
      secondary: Character[];
      minor: Character[];
      extracted_details: {
        names: string[];
        descriptions: string[];
        dialoguePatterns: Pattern[];
        relationships: Relationship[];
      };
    };
    
    locations: {
      primary: Location[];
      secondary: Location[];
      details: LocationDetail[];
    };
    
    timeline: {
      events: TimelineEvent[];
      chronology: 'linear' | 'non-linear';
      estimatedDuration: Duration;
    };
    
    worldBuilding: {
      rules: WorldRule[];
      terminology: Term[];
      concepts: Concept[];
    };
  };
  
  // 메타데이터
  metadata: {
    genre: Genre[];
    writingStyle: StyleProfile;
    pov: PointOfView;
    tense: Tense;
    estimatedWordCount: number;
    languageComplexity: number;
  };
  
  // 작업 패턴
  patterns: {
    chapterLength: Statistics;
    sceneDensity: number;
    dialogueRatio: number;
    descriptionStyle: string;
    pacingProfile: PacingData;
  };
}
```

### 4.4 Smart Import UI/UX

#### 4.4.1 Import Wizard Flow
```typescript
interface ImportWizard {
  steps: [
    {
      name: 'Upload';
      actions: ['drag-drop', 'file-select', 'cloud-import'];
      preview: boolean;
    },
    {
      name: 'Analysis';
      display: 'real-time-progress';
      stages: AnalysisStage[];
      estimatedTime: '2-5 minutes';
    },
    {
      name: 'Review';
      sections: [
        'Discovered Structure',
        'Extracted Characters',
        'Timeline Overview',
        'Suggested Improvements'
      ];
      editable: true;
    },
    {
      name: 'Customize';
      options: [
        'Chapter naming convention',
        'Character grouping',
        'Timeline adjustments',
        'Writing mode selection'
      ];
    },
    {
      name: 'Complete';
      actions: ['start-writing', 'tour-features', 'view-dashboard'];
    }
  ];
}
```

#### 4.4.2 실시간 분석 피드백
```
┌─ Importing "The Last Kingdom.docx" ──────────────────────┐
│                                                          │
│ 🔍 Analyzing your manuscript...                          │
│                                                          │
│ ✓ Document parsed: 287 pages, 95,420 words             │
│ ✓ Chapters found: 24 chapters + prologue + epilogue    │
│ ⟳ Extracting characters... (Found 12 so far)           │
│   • Elena (protagonist) - 234 mentions                  │
│   • Marcus (mentor) - 156 mentions                      │
│   • The Shadow King (antagonist) - 89 mentions         │
│                                                          │
│ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░ 55% Complete                      │
│                                                          │
│ 📊 Current findings:                                     │
│ • POV: Third person limited (Elena)                     │
│ • Genre: Epic Fantasy                                   │
│ • Timeline: 3 months span, linear progression          │
│                                                          │
│ Estimated time remaining: 1 minute                      │
└──────────────────────────────────────────────────────────┘
```

### 4.5 Import 결과 대시보드

#### 4.5.1 Import Summary
```typescript
interface ImportSummary {
  overview: {
    title: string;
    wordCount: number;
    importQuality: 'excellent' | 'good' | 'partial';
    confidence: number; // 0-100%
  };
  
  extracted: {
    chapters: {
      count: number;
      structured: boolean;
      naming: 'numbered' | 'titled' | 'mixed';
    };
    characters: {
      main: number;
      secondary: number;
      relationships: number;
    };
    locations: {
      count: number;
      mapped: boolean;
    };
    timeline: {
      events: number;
      span: Duration;
      consistency: 'consistent' | 'gaps' | 'conflicts';
    };
  };
  
  recommendations: {
    immediate: Action[];  // 즉시 수정 권장
    optional: Action[];   // 선택적 개선
    tips: Tip[];         // 사용 팁
  };
  
  migration: {
    fromTool: string;    // 감지된 원본 도구
    compatibility: number; // 호환성 점수
    dataLoss: string[];  // 손실된 데이터 (있다면)
  };
}
```

#### 4.5.2 Interactive Review Interface
```
┌─ Import Complete ─────────────────────────────────────────┐
│                                                          │
│ ✅ "The Last Kingdom" successfully imported!             │
│                                                          │
│ 📊 Import Summary:                                       │
│ ┌────────────────┬────────────────────────────────────┐ │
│ │ Total Words    │ 95,420                             │ │
│ │ Chapters       │ 26 (24 + Prologue + Epilogue)     │ │
│ │ Characters     │ 15 main, 23 secondary              │ │
│ │ Locations      │ 12 unique locations                │ │
│ │ Timeline Span  │ 3 months (Spring → Summer)         │ │
│ │ Import Quality │ 92% - Excellent                   │ │
│ └────────────────┴────────────────────────────────────┘ │
│                                                          │
│ 🎭 Key Characters:                                       │
│ • Elena - Protagonist, Mage, 187 scenes                 │
│ • Marcus - Mentor, Knight, 124 scenes                   │
│ • Shadow King - Antagonist, Unknown, 67 scenes         │
│ [View All Characters →]                                  │
│                                                          │
│ 📍 Main Locations:                                       │
│ • Crystal City - Capital, 45 scenes                     │
│ • Dark Forest - Journey location, 23 scenes            │
│ • Ancient Library - Key location, 12 scenes            │
│ [View Location Map →]                                    │
│                                                          │
│ 💡 Recommendations:                                      │
│ ⚠️ 3 timeline inconsistencies detected [Fix Now]       │
│ 💡 Consider adding character profiles [Enhance]         │
│ ✨ Your writing style matches Epic Fantasy genre        │
│                                                          │
│ [Start Writing] [Take Tour] [Customize Settings]        │
└──────────────────────────────────────────────────────────┘
```

### 4.6 자동 생성 요소

#### 4.6.1 Character Cards
```typescript
interface AutoGeneratedCharacter {
  // 기본 정보 (추출)
  name: string;
  aliases: string[];
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  
  // AI 추론 정보
  personality: {
    traits: string[];
    mbti?: string;
    archetype: string;
  };
  
  appearance: {
    description: string[];
    distinctiveFeatures: string[];
  };
  
  story: {
    firstAppearance: ChapterScene;
    lastAppearance: ChapterScene;
    scenesCount: number;
    importance: number; // 1-10
  };
  
  relationships: {
    character: string;
    type: RelationType;
    description: string;
  }[];
  
  dialogue: {
    sampleQuotes: string[];
    speechPattern: string;
    vocabulary: 'simple' | 'moderate' | 'complex';
  };
  
  arc: {
    beginning: string;
    development: string;
    current: string;
  };
}
```

#### 4.6.2 Timeline Generation
```typescript
interface AutoGeneratedTimeline {
  events: {
    chapter: number;
    scene?: number;
    description: string;
    participants: string[];
    location: string;
    inferredDate?: Date;
    importance: 'major' | 'minor';
  }[];
  
  visualization: {
    type: 'linear' | 'branching' | 'parallel';
    scale: 'days' | 'weeks' | 'months' | 'years';
    density: number;
  };
  
  conflicts: {
    type: 'chronology' | 'causality' | 'character';
    description: string;
    chapters: number[];
    suggestion: string;
  }[];
}
```

### 4.7 Import 품질 보증

#### 4.7.1 품질 메트릭
```typescript
interface ImportQualityMetrics {
  structural: {
    chapterDetection: number;      // 정확도 %
    sceneBreaks: number;          // 발견율 %
    consistency: number;          // 일관성 점수
  };
  
  content: {
    characterExtraction: number;   // 정확도 %
    nameRecognition: number;      // 인식률 %
    relationshipMapping: number;  // 정확도 %
  };
  
  usability: {
    immediatelyUsable: boolean;   // 즉시 사용 가능
    manualCorrections: number;    // 필요한 수정 수
    timeToProductivity: number;   // 분 단위
  };
  
  overall: {
    score: number;                // 0-100
    grade: 'A' | 'B' | 'C' | 'D';
    confidence: number;           // AI 신뢰도
  };
}
```

#### 4.7.2 오류 처리 및 복구
```typescript
interface ImportErrorHandling {
  common_issues: {
    inconsistentFormatting: {
      detection: 'AI-based pattern recognition';
      solution: 'Intelligent reformatting';
    };
    missingChapterBreaks: {
      detection: 'Content-based scene detection';
      solution: 'AI-suggested break points';
    };
    characterNameVariations: {
      detection: 'Fuzzy matching + context';
      solution: 'Alias management system';
    };
  };
  
  fallback: {
    partialImport: boolean;
    manualAssist: boolean;
    supportTicket: boolean;
  };
}
```

---

## 5. AI 시스템 아키텍처 (Anthropic Claude 중심)

### 5.1 AI 모델 전략

#### 5.1.1 모델 선택 및 용도
```typescript
interface AIModelStrategy {
  primary: {
    provider: 'Anthropic';
    models: {
      heavy: {
        name: 'Claude-3.5-Sonnet';
        usage: [
          'Smart Import analysis',
          'Deep content understanding',
          'Complex creative tasks',
          'Character development',
          'Plot analysis'
        ];
        limits: {
          rpm: 50;
          tpm: 40000;
        };
      };
      light: {
        name: 'Claude-3.5-Haiku';
        usage: [
          'Ghost Text suggestions',
          'Quick completions',
          'Grammar checks',
          'Simple queries'
        ];
        limits: {
          rpm: 100;
          tpm: 50000;
        };
      };
    };
  };
  
  fallback: {
    provider: 'OpenAI';
    model: 'gpt-3.5-turbo';
    usage: 'Ultra-fast completions when Claude Haiku is slow';
    condition: 'latency > 300ms';
  };
  
  optimization: {
    caching: 'Aggressive with embedding similarity';
    batching: 'Group similar requests';
    precomputation: 'Common patterns pre-generated';
  };
}
```

#### 5.1.2 Claude 최적화 전략
```typescript
interface ClaudeOptimization {
  prompting: {
    systemPrompt: {
      role: 'Creative writing assistant specialized in fiction';
      style: 'Supportive, knowledgeable, adaptive';
      boundaries: 'Maintain author voice, avoid clichés';
    };
    
    techniques: [
      'Few-shot examples for consistency',
      'Chain-of-thought for analysis',
      'Constitutional AI principles',
      'Genre-specific instructions'
    ];
  };
  
  context: {
    management: 'Sliding window with importance weights';
    compression: 'Semantic summarization for older content';
    maxTokens: {
      'Claude-3.5-Sonnet': 100000;
      'Claude-3.5-Haiku': 100000;
    };
  };
  
  specialization: {
    fiction: {
      training: 'Pre-prompts with fiction examples';
      evaluation: 'Literary quality metrics';
      creativity: 'Temperature adjustment by genre';
    };
  };
}
```

---

## 6. 핵심 레이아웃 아키텍처 (기존 + Smart Import 통합)

### 6.1 전체 레이아웃 구조
[기존 v2.1 내용 유지]

### 6.2 Smart Import 통합 UI

#### 6.2.1 Import 모드 레이아웃
```
┌─ Import Mode Header ──────────────────────────────────────────────────┐
│ [← Back] Importing "The Last Kingdom.docx"              [Cancel][Help]│
├───────────────────────────────────────────────────────────────────────┤
│                                                                       │
│                        Import Wizard (중앙)                           │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                                                             │    │
│  │              Drag & Drop or Browse Files                   │    │
│  │                                                             │    │
│  │              [docx] [txt] [md] [Google Docs]              │    │
│  │                                                             │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                       │
├───────────────────────────────────────────────────────────────────────┤
│ Status: Ready to import • Supported formats • Import history          │
└───────────────────────────────────────────────────────────────────────┘
```

---

## 7-11. [기존 섹션 유지]
*좌측 사이드바, 우측 AI Chat, Terminal Area, Status Bar, 고급 기능 등은 v2.1 내용 그대로 유지*

---

## 12. 개발 로드맵 및 우선순위 (Smart Import 추가)

### 12.1 Phase 0: Smart Import MVP (2주 - 최우선)

#### Week -2 to -1: Smart Import Core
```typescript
const phase0Tasks = [
  {
    task: 'Import Engine Core',
    priority: 'P0',
    components: ['FileParser', 'ClaudeAnalyzer', 'StructureExtractor'],
    acceptance: 'Word/TXT 파일 기본 분석'
  },
  {
    task: 'Import Wizard UI',
    priority: 'P0',
    features: ['Upload', 'Progress', 'Review', 'Complete'],
    acceptance: '5단계 위자드 플로우'
  },
  {
    task: 'Character & Chapter Extraction',
    priority: 'P0',
    features: ['Name detection', 'Chapter splitting', 'Basic timeline'],
    acceptance: '캐릭터 5개 이상, 챕터 구분 90% 정확도'
  },
  {
    task: 'Onboarding Integration',
    priority: 'P0',
    features: ['First-time user flow', 'Import-based setup'],
    acceptance: '가입 → Import → 작업 시작 5분 내'
  }
];
```

### 12.2 Phase 1-3: [기존 내용에 Smart Import 관련 추가]
- Phase 1: 카드 시스템 + Import된 데이터 표시
- Phase 2: AI Chat이 Import된 컨텍스트 활용
- Phase 3: Import 품질 개선 및 고급 분석

---

## 13. 성공 지표 및 검증 방법 (Smart Import 추가)

### 13.1 Smart Import 성공 지표

#### 13.1.1 전환율 지표
```typescript
interface ImportSuccessMetrics {
  conversion: {
    uploadToComplete: number;      // 목표: 85%
    completeToFirstWrite: number;  // 목표: 90%
    importToRetention7d: number;   // 목표: 70%
  };
  
  quality: {
    extractionAccuracy: {
      chapters: number;            // 목표: 95%
      characters: number;          // 목표: 85%
      timeline: number;            // 목표: 75%
    };
    userSatisfaction: number;      // 목표: 4.5/5
    manualCorrections: number;     // 목표: <5 per import
  };
  
  performance: {
    averageImportTime: number;     // 목표: <3분 (100페이지)
    successRate: number;           // 목표: 98%
    errorRate: number;             // 목표: <2%
  };
  
  adoption: {
    percentUsersUsingImport: number; // 목표: 60%
    averageImportSize: number;      // 추적 지표
    repeatImports: number;          // 다중 프로젝트
  };
}
```

#### 13.1.2 A/B 테스트 계획
```typescript
const importABTests = {
  wizardFlow: {
    variantA: '5단계 상세 리뷰',
    variantB: '3단계 빠른 시작',
    metrics: ['완료율', '만족도', '첫 작성까지 시간'],
    duration: '2주',
    sampleSize: 500
  },
  
  analysisDepth: {
    variantA: '전체 분석 (3-5분)',
    variantB: '빠른 분석 (1-2분)',
    metrics: ['정확도', '사용자 만족도', '수정 빈도'],
    duration: '3주',
    sampleSize: 300
  }
};
```

---

## 14. 위험 요소 및 대응 방안 (Smart Import 관련 추가)

### 14.1 Smart Import 위험

**위험**: 부정확한 분석으로 인한 신뢰도 하락
- **대응**: 
  - 신뢰도 점수 표시
  - 수동 검토 및 수정 옵션
  - 지속적인 모델 개선

**위험**: 대용량 파일 처리 실패
- **대응**:
  - 청크 단위 처리
  - 프로그레시브 임포트
  - 부분 성공 허용

**위험**: 개인정보 및 저작권 이슈
- **대응**:
  - 로컬 처리 옵션
  - 명확한 데이터 정책
  - 임시 파일 즉시 삭제

### 14.2 AI 비용 관리

**위험**: Smart Import의 Claude API 비용 폭증
- **대응**:
  - 임포트당 비용 상한선
  - 효율적인 프롬프트 설계
  - 캐싱 적극 활용

---

## 15. 결론

### 15.1 핵심 혁신 요소 (v2.2)
1. **Smart Import System**: 기존 작업물 기반 즉시 시작
2. **Zero-Friction Onboarding**: 5분 내 작업 환경 완성
3. **AI-Powered Migration**: 수동 재작업 없는 완벽한 이전
4. **Anthropic Claude 최적화**: 글쓰기 특화 AI 경험
5. **Complete Ecosystem**: Import → Write → Publish 통합

### 15.2 차별화 가치 (강화)
- **가장 낮은 진입 장벽**: "당신의 원고를 그대로 가져오세요"
- **즉각적인 가치 제공**: 분석 결과만으로도 유용
- **완벽한 도구 전환**: 기존 도구의 모든 장점 + α
- **AI-First Migration**: 세계 최초 AI 기반 원고 마이그레이션

### 15.3 구현 우선순위 (수정)
1. **Smart Import Core** (Week -2 to 0)
2. **핵심 레이아웃 + Import 통합** (Week 1-2)
3. **카드 시스템 + 기본 AI Chat** (Week 3-4)
4. **Terminal Area + 고급 AI** (Week 5-6)
5. **차별화 기능 + 최적화** (Week 7-12)

---

**이 PRD v2.2는 "가져오기만 하면 시작"이라는 혁신적 온보딩으로 작가들의 가장 큰 전환 장벽을 제거합니다.**