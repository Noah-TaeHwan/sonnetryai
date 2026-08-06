# SonnetryAI Smart Import 핵심 화면 설계 문서
*기획자, 디자이너, 프론트엔드 개발자를 위한 상세 UI/UX 가이드*

---

## 1. Smart Import 개요

### 1.1 핵심 가치 제안
**"5분 안에 당신의 원고가 스마트 프로젝트로 변신합니다"**

### 1.2 사용자 플로우
```
신규 가입 → Import 제안 → 파일 업로드 → AI 분석 → 결과 리뷰 → 커스터마이징 → 작업 시작
    ↓                                                                              ↑
    └─────────────────── Skip (나중에 Import) ─────────────────────────────────┘
```

### 1.3 디자인 원칙
- **Trust Building**: 각 단계마다 무엇이 일어나는지 명확히 설명
- **Progressive Disclosure**: 복잡한 옵션은 고급 사용자에게만
- **Immediate Value**: 분석 중에도 유용한 정보 실시간 제공
- **Error Tolerance**: 부분 실패도 성공으로 안내

---

## 2. Screen 1: Import 시작 화면

### 2.1 레이아웃 구조
```
┌────────────────────────────────────────────────────────────────┐
│                          SonnetryAI                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│     Welcome! Let's bring your manuscript to life 🚀           │
│                                                                │
│  ┌──────────────────────────────────────────────────────┐     │
│  │                                                      │     │
│  │          📄                                          │     │
│  │                                                      │     │
│  │      Drag & drop your manuscript here               │     │
│  │           or click to browse                        │     │
│  │                                                      │     │
│  │    Supports: .docx .doc .txt .md .rtf              │     │
│  │                                                      │     │
│  └──────────────────────────────────────────────────────┘     │
│                                                                │
│  ─────────────────── or ───────────────────                  │
│                                                                │
│  [📁 Import from Google Docs]  [📁 Import from Dropbox]      │
│                                                                │
│  💡 Pro tip: We'll analyze your manuscript and automatically  │
│     create characters, chapters, and timeline for you!        │
│                                                                │
│                    [Skip for now →]                          │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### 2.2 인터랙션 상세

#### 2.2.1 드래그 앤 드롭
```typescript
interface DragDropBehavior {
  onDragEnter: {
    visual: 'Border highlight + scale(1.02)';
    color: '#6366F1';
    message: 'Drop your manuscript here';
  };
  
  onDragLeave: {
    visual: 'Return to normal';
  };
  
  onDrop: {
    validation: FileValidation;
    success: 'Proceed to analysis';
    error: ErrorHandling;
  };
  
  acceptedTypes: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain',
    'text/markdown',
    'text/rtf'
  ];
}
```

#### 2.2.2 파일 검증
```typescript
interface FileValidation {
  maxSize: 100 * 1024 * 1024; // 100MB
  
  checks: {
    size: {
      error: "File too large. Please use files under 100MB";
      solution: "Try splitting into multiple files";
    };
    type: {
      error: "Unsupported format";
      solution: "Convert to .docx or .txt";
    };
    corruption: {
      error: "File appears corrupted";
      solution: "Try re-saving the file";
    };
  };
  
  preview: {
    show: true;
    lines: 10;
    wordCount: true;
  };
}
```

### 2.3 시각적 피드백
```css
.drop-zone {
  border: 2px dashed #CBD5E1;
  background: #F8FAFC;
  transition: all 0.3s ease;
}

.drop-zone.active {
  border-color: #6366F1;
  background: #EEF2FF;
  transform: scale(1.02);
  box-shadow: 0 10px 25px rgba(99, 102, 241, 0.1);
}

.file-icon {
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}
```

---

## 3. Screen 2: AI 분석 진행 화면

### 3.1 실시간 분석 UI
```
┌────────────────────────────────────────────────────────────────┐
│ ← Back                    SonnetryAI                           │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  Analyzing "The Last Kingdom.docx" with Claude AI 🤖          │
│                                                                │
│  ┌──────────────────────────────────────────────────────┐     │
│  │                                                      │     │
│  │  [▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░] 55%               │     │
│  │                                                      │     │
│  │  Current Stage: Extracting Characters                │     │
│  │  Time Remaining: ~2 minutes                         │     │
│  │                                                      │     │
│  └──────────────────────────────────────────────────────┘     │
│                                                                │
│  📊 Live Analysis Results:                                     │
│  ┌──────────────────────────────────────────────────────┐     │
│  │ ✅ Document Structure                                │     │
│  │    • 287 pages, 95,420 words                       │     │
│  │    • 26 chapters detected                          │     │
│  │    • 3 distinct parts identified                   │     │
│  │                                                      │     │
│  │ ⏳ Character Extraction (in progress)               │     │
│  │    • Elena - Protagonist (234 mentions)            │     │
│  │    • Marcus - Mentor (156 mentions)                │     │
│  │    • Shadow King - Antagonist (89 mentions)        │     │
│  │    • [12 more characters found...]                 │     │
│  │                                                      │     │
│  │ 🔄 Timeline Analysis (pending)                      │     │
│  │ 🔄 Writing Style Analysis (pending)                │     │
│  └──────────────────────────────────────────────────────┘     │
│                                                                │
│  💬 "This looks like an epic fantasy with a complex          │
│      character network. I'm mapping relationships now..."      │
│                                                                │
│                    [Cancel Analysis]                           │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### 3.2 분석 단계 상세

#### 3.2.1 단계별 진행 상태
```typescript
interface AnalysisStages {
  stages: [
    {
      id: 'parsing';
      name: 'Document Parsing';
      duration: '10-30s';
      output: ['page count', 'word count', 'basic structure'];
    },
    {
      id: 'structure';
      name: 'Structure Discovery';
      duration: '20-40s';
      output: ['chapters', 'scenes', 'parts', 'POV changes'];
    },
    {
      id: 'entities';
      name: 'Entity Extraction';
      duration: '30-60s';
      output: ['characters', 'locations', 'items', 'concepts'];
    },
    {
      id: 'relationships';
      name: 'Relationship Mapping';
      duration: '20-40s';
      output: ['character connections', 'conflicts', 'alliances'];
    },
    {
      id: 'timeline';
      name: 'Timeline Construction';
      duration: '20-40s';
      output: ['chronology', 'flashbacks', 'time jumps'];
    },
    {
      id: 'style';
      name: 'Style Analysis';
      duration: '10-20s';
      output: ['genre', 'tone', 'pacing', 'voice'];
    }
  ];
  
  visualization: {
    type: 'stepped-progress';
    showTimeRemaining: true;
    showCurrentInsights: true;
    allowSkip: false;
  };
}
```

#### 3.2.2 실시간 피드백 메시지
```typescript
const analysisMessages = {
  parsing: [
    "Reading your manuscript...",
    "This is a substantial work! Processing ${pageCount} pages...",
    "Identifying document structure..."
  ],
  structure: [
    "Found ${chapterCount} chapters. Analyzing flow...",
    "Interesting chapter naming pattern detected...",
    "Mapping your story's architecture..."
  ],
  entities: [
    "Meeting your characters... Found ${characterCount} so far!",
    "${mainCharacter} appears to be your protagonist...",
    "Rich world-building detected in ${locationCount} locations..."
  ],
  relationships: [
    "Mapping how ${char1} and ${char2} are connected...",
    "Complex relationship network emerging...",
    "Found ${conflictCount} major conflicts..."
  ],
  timeline: [
    "Constructing story timeline...",
    "Your story spans ${timeSpan}...",
    "Detected ${flashbackCount} flashback sequences..."
  ],
  style: [
    "Analyzing your unique writing voice...",
    "Genre indicators suggest ${genre}...",
    "Your pacing is ${pacingStyle}..."
  ]
};
```

### 3.3 에러 처리 UI

#### 3.3.1 부분 실패 처리
```
┌─ Analysis Issue ──────────────────────────────────────────┐
│                                                          │
│ ⚠️ Partial Analysis Complete                             │
│                                                          │
│ We successfully analyzed most of your manuscript, but    │
│ encountered some issues:                                 │
│                                                          │
│ ✅ Chapters: 24/26 detected                             │
│ ✅ Characters: 15 main + 23 secondary found             │
│ ⚠️ Timeline: Some dates unclear in chapters 12-14       │
│ ❌ Chapter 25-26: Formatting issues prevented analysis   │
│                                                          │
│ Don't worry! You can:                                   │
│ • Continue with what we found (recommended)             │
│ • Manually add missing information later                │
│ • Re-upload specific chapters                          │
│                                                          │
│ [Continue Anyway] [Try Different File] [Get Help]       │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## 4. Screen 3: 분석 결과 리뷰

### 4.1 결과 대시보드
```
┌────────────────────────────────────────────────────────────────┐
│                      Analysis Complete! 🎉                      │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  "The Last Kingdom" - Import Summary                           │
│  Import Quality: ████████████████████░░ 92% Excellent         │
│                                                                │
│  [📊 Overview] [🎭 Characters] [📍 Locations] [⏰ Timeline]    │
│                                                                │
│  ┌─ Overview ─────────────────────────────────────────────┐   │
│  │                                                        │   │
│  │  📚 Structure                    🎨 Style             │   │
│  │  • 26 chapters                   • Genre: Epic Fantasy│   │
│  │  • 3 parts                       • POV: 3rd Limited   │   │
│  │  • 95,420 words                  • Tense: Past       │   │
│  │  • 142 scenes                    • Tone: Dark/Heroic  │   │
│  │                                                        │   │
│  │  📈 Story Arc Visualization                           │   │
│  │  Tension                                              │   │
│  │  High │    ╱╲    ╱╲                          ╱╲      │   │
│  │       │   ╱  ╲  ╱  ╲                     ___╱  ╲     │   │
│  │  Med  │  ╱    ╲╱    ╲___________    ___╱        ╲   │   │
│  │       │_╱                        ╲__╱              ╲_ │   │
│  │  Low  └─────────────────────────────────────────────┘│   │
│  │       Ch1    Ch7    Ch14    Ch20    Ch26            │   │
│  │                                                        │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                │
│  💡 AI Insights:                                              │
│  • Strong 3-act structure with clear rising action           │
│  • Character development peaks at chapters 7, 15, and 23     │
│  • Consider strengthening the middle section (ch 16-19)      │
│                                                                │
│  [Accept & Continue] [Customize Details] [Export Report]      │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### 4.2 Characters 탭 상세
```
┌─ Characters (38 total) ─────────────────────────────────────────┐
│                                                                │
│  🌟 Main Characters (3)                                        │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ 👤 Elena Starweaver                          [Edit]    │   │
│  │ Role: Protagonist | Age: 28 | Class: Mage              │   │
│  │ First Appears: Chapter 1 | Scenes: 187                 │   │
│  │ Key Traits: Determined, Intelligent, Secretive         │   │
│  │ Arc: Reluctant hero → Confident leader                 │   │
│  │                                                        │   │
│  │ Relationships:                                         │   │
│  │ • Mentor: Marcus (trust: ████████░░)                  │   │
│  │ • Enemy: Shadow King (conflict: ██████████)           │   │
│  │ • Ally: Finn (friendship: ███████░░░)                 │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                │
│  │ 👤 Marcus the Bold                            [Edit]    │   │
│  │ 👤 The Shadow King                            [Edit]    │   │
│                                                                │
│  🎭 Supporting Characters (12)         [Show All]             │
│  👥 Minor Characters (23)              [Show All]             │
│                                                                │
│  [+ Add Character] [Generate Character Sheet] [Export CSV]    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### 4.3 Timeline 탭 상세
```
┌─ Timeline ──────────────────────────────────────────────────────┐
│                                                                │
│  Story Duration: 3 months (Spring → Summer)                    │
│  Chronology: ████████████████████░░ 95% Linear               │
│                                                                │
│  ┌─ Interactive Timeline ───────────────────────────────┐     │
│  │                                                      │     │
│  │  Month 1: The Awakening                             │     │
│  │  ━━━━━━━━━━━━━━━━━━━━━━                            │     │
│  │  Ch1 ●──● Ch3 ●─────● Ch5                          │     │
│  │      ↓       ↓        ↓                             │     │
│  │   Elena   Marcus   First                            │     │
│  │   awakens  arrives  battle                          │     │
│  │                                                      │     │
│  │  Month 2: The Journey                               │     │
│  │  ━━━━━━━━━━━━━━━━━━━━━━                            │     │
│  │  Ch6 ●───────● Ch12 ●─────● Ch15                   │     │
│  │      ↓          ↓            ↓                      │     │
│  │   Leave      Ancient      Major                     │     │
│  │   city       Library      betrayal                  │     │
│  │                                                      │     │
│  │  Month 3: The Confrontation                         │     │
│  │  ━━━━━━━━━━━━━━━━━━━━━━                            │     │
│  │  Ch16 ●────● Ch20 ●───────● Ch26                   │     │
│  │       ↓        ↓             ↓                      │     │
│  │    Gather   Siege        Final                      │     │
│  │    allies   begins      battle                      │     │
│  └──────────────────────────────────────────────────────┘     │
│                                                                │
│  ⚠️ Timeline Issues Found:                                    │
│  • Ch12: Elena appears in two places                         │
│  • Ch14: Day/night inconsistency                             │
│  [Auto-Fix] [Review Issues] [Ignore]                         │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## 5. Screen 4: 커스터마이징 옵션

### 5.1 Quick Setup
```
┌─ Customize Your Workspace ──────────────────────────────────────┐
│                                                                │
│  Almost done! Let's personalize your writing environment:      │
│                                                                │
│  📝 Writing Mode                                              │
│  ┌─────────────────────────┐  ┌─────────────────────────┐    │
│  │ 📚 Traditional Novel    │  │ 📱 Web Novel            │    │
│  │                         │  │                         │    │
│  │ • Deep planning tools   │  │ • Daily goals           │    │
│  │ • Revision tracking     │  │ • Publishing calendar   │    │
│  │ • Complex timelines     │  │ • Reader analytics      │    │
│  │                         │  │                         │    │
│  │        [Select]         │  │        [Select]         │    │
│  └─────────────────────────┘  └─────────────────────────┘    │
│                                                                │
│  🎯 What's your main goal?                                    │
│  ○ Finish my novel (focus on completion)                     │
│  ● Improve my craft (focus on quality)                       │
│  ○ Build an audience (focus on engagement)                   │
│                                                                │
│  🗂️ Chapter Naming                                           │
│  Current: "Chapter 1", "Chapter 2"...                        │
│  [Keep as is] [Add titles] [Custom format]                   │
│                                                                │
│  💾 Auto-save frequency                                       │
│  Every: [2 minutes ▼]  After: [50 words ▼]                  │
│                                                                │
│  [Start Writing] [Advanced Options]                           │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## 6. Screen 5: 메인 에디터에서의 Import 데이터 활용

### 6.1 Import 후 첫 화면
```
┌─ SonnetryAI - The Last Kingdom ─────────────────── ⚡ ☁️ ─────┐
├─ Writing ────────┬─ Chapter 1: The Awakening ──┬─ AI Chat ────┤
│ 📝 Chapter 1     │                             │ 🎉 Welcome!  │
│ ▓▓░░░░ 2,341/   │ Elena stood at the edge of  │              │
│ 4,000 words      │ the crystal city, watching  │ I've analyzed│
│                  │ the sun set over the        │ your manuscr-│
│ 📚 All Chapters  │ distant mountains. The       │ ipt and I'm  │
│ ✓ Prologue       │ prophecy weighed heavily    │ ready to help│
│ • Chapter 1      │ on her mind.|               │ you continue │
│ ○ Chapter 2      │                             │ your story!  │
│ ○ Chapter 3      │ [Ghost text: She had never │              │
│ ...              │ imagined that she would be  │ Here's what I│
├─ Characters ─────┤ the one chosen to...]       │ learned:     │
│ 🎭 Elena (here)  │                             │              │
│    Marcus        │                             │ • Elena is   │
│    Shadow King   │                             │   your protag│
│ +12 more        │                             │ • Chapter 1  │
├─ Timeline ───────┤                             │   sets up the│
│ 📅 Day 1        │                             │   prophecy   │
│ Current scene    │                             │ • Marcus will│
│                  │                             │   arrive in  │
├─ Research ───────┤                             │   Chapter 3  │
│ 💡 3 notes      │                             │              │
│ 🔗 5 links      │                             │ 💡 Suggestion│
│                  │                             │ Consider add-│
│                  │                             │ ing Elena's  │
│                  │                             │ emotional re-│
│                  │                             │ action to the│
│                  │                             │ prophecy.    │
└──────────────────┴─────────────────────────────┴──────────────┘
```

### 6.2 Import 데이터 활용 예시

#### 6.2.1 캐릭터 자동 인식
```typescript
// 사용자가 "Marcus"를 타이핑하면
onType("Marcus") {
  // 1. Story Elements 카드 자동 확장
  expandCard('characters');
  highlightCharacter('Marcus');
  
  // 2. AI Chat 컨텍스트 업데이트
  aiChat.showContext({
    character: 'Marcus the Bold',
    lastAppearance: 'Prologue, page 15',
    relationship: 'Elena\'s mentor',
    upcomingScene: 'Scheduled arrival in Ch3'
  });
  
  // 3. Ghost Text가 Marcus의 특성 반영
  ghostText.generate({
    style: 'Marcus speaks formally',
    traits: ['protective', 'wise', 'battle-scarred']
  });
}
```

#### 6.2.2 타임라인 일관성 체크
```typescript
// 실시간 타임라인 검증
interface TimelineValidation {
  onSceneChange: (scene: Scene) => {
    const timeline = getImportedTimeline();
    const conflicts = timeline.checkConflicts(scene);
    
    if (conflicts.length > 0) {
      showWarning({
        type: 'timeline',
        message: `This scene occurs ${conflicts[0].issue}`,
        suggestion: conflicts[0].fix,
        actions: ['Adjust timeline', 'Ignore', 'Help me fix']
      });
    }
  };
}
```

---

## 7. 모바일 반응형 디자인

### 7.1 모바일 Import 플로우
```
┌─────────────────┐
│   SonnetryAI    │
├─────────────────┤
│                 │
│  Import Your    │
│  Manuscript     │
│                 │
│ ┌─────────────┐ │
│ │      📄     │ │
│ │             │ │
│ │  Tap here   │ │
│ │  to upload  │ │
│ └─────────────┘ │
│                 │
│ Or import from: │
│ [Google Docs]   │
│ [Dropbox]       │
│                 │
│ [Skip for now]  │
└─────────────────┘
```

### 7.2 모바일 분석 화면
```
┌─────────────────┐
│ Analyzing...    │
├─────────────────┤
│ ▓▓▓▓▓▓░░░░ 55% │
│                 │
│ Found so far:   │
│ • 26 chapters   │
│ • 15 characters │
│ • 3 month span  │
│                 │
│ Elena (234)     │
│ Marcus (156)    │
│ Shadow King (89)│
│                 │
│ ~2 min left     │
└─────────────────┘
```

---

## 8. 접근성 및 다국어 지원

### 8.1 접근성 고려사항
```html
<!-- ARIA labels 예시 -->
<div role="region" aria-label="File upload area">
  <input 
    type="file" 
    id="manuscript-upload"
    aria-describedby="upload-help"
    accept=".docx,.doc,.txt,.md,.rtf"
  />
  <p id="upload-help">
    Drag and drop your manuscript or click to browse. 
    Supported formats: Word, Text, Markdown, RTF
  </p>
</div>

<!-- 진행 상황 -->
<div role="progressbar" 
     aria-valuenow="55" 
     aria-valuemin="0" 
     aria-valuemax="100"
     aria-label="Analysis progress">
  <span class="sr-only">55% complete</span>
</div>
```

### 8.2 다국어 텍스트
```typescript
const translations = {
  en: {
    import: {
      title: "Import Your Manuscript",
      dragDrop: "Drag & drop your manuscript here",
      analyzing: "Analyzing with AI...",
      complete: "Analysis Complete!"
    }
  },
  ko: {
    import: {
      title: "원고 가져오기",
      dragDrop: "원고를 여기에 드래그 앤 드롭하세요",
      analyzing: "AI가 분석 중입니다...",
      complete: "분석 완료!"
    }
  }
};
```

---

## 9. 기술 구현 가이드

### 9.1 파일 업로드 처리
```typescript
// Frontend
const handleFileUpload = async (file: File) => {
  // 1. 클라이언트 검증
  if (!validateFile(file)) return;
  
  // 2. 프리사인드 URL 요청
  const { uploadUrl } = await api.getUploadUrl({
    fileName: file.name,
    fileSize: file.size
  });
  
  // 3. S3 직접 업로드
  await uploadToS3(uploadUrl, file);
  
  // 4. 분석 시작
  const { jobId } = await api.startAnalysis({
    fileName: file.name,
    userId: currentUser.id
  });
  
  // 5. 실시간 진행 상황 구독
  subscribeToProgress(jobId);
};

// Backend
const analyzeManuscript = async (fileUrl: string) => {
  // 1. 파일 파싱
  const content = await parseDocument(fileUrl);
  
  // 2. Claude API로 분석
  const analysis = await claude.analyze({
    content,
    tasks: ['structure', 'characters', 'timeline', 'style']
  });
  
  // 3. 결과 저장
  await saveAnalysisResults(analysis);
  
  // 4. 실시간 업데이트
  broadcastProgress(analysis.progress);
};
```

### 9.2 실시간 업데이트
```typescript
// WebSocket 연결
const socket = new WebSocket('wss://api.sonnetry.ai/import-progress');

socket.on('progress', (data) => {
  updateProgressBar(data.percentage);
  showCurrentStage(data.stage);
  displayPartialResults(data.results);
});

socket.on('complete', (data) => {
  navigateToReview(data.analysisId);
});

socket.on('error', (data) => {
  handleAnalysisError(data.error);
});
```

---

## 10. 성능 최적화

### 10.1 대용량 파일 처리
```typescript
interface ChunkedProcessing {
  chunkSize: 1024 * 1024; // 1MB chunks
  
  processChunk: async (chunk: Blob, index: number) => {
    // 스트리밍 파싱
    const partialContent = await parseChunk(chunk);
    
    // 점진적 분석
    if (index % 10 === 0) {
      await analyzePartial(partialContent);
    }
  };
  
  parallel: {
    maxWorkers: 4;
    strategy: 'round-robin';
  };
}
```

### 10.2 캐싱 전략
```typescript
const cacheStrategy = {
  // 분석 결과 캐싱
  analysisResults: {
    ttl: 24 * 60 * 60, // 24시간
    key: `analysis:${userId}:${fileHash}`
  },
  
  // 부분 결과 캐싱
  partialResults: {
    ttl: 60 * 60, // 1시간
    key: `partial:${jobId}:${stage}`
  },
  
  // 자주 사용되는 패턴
  commonPatterns: {
    ttl: 7 * 24 * 60 * 60, // 7일
    key: `pattern:${genre}:${structure}`
  }
};
```

---

## 11. 측정 및 분석

### 11.1 핵심 지표
```typescript
const importMetrics = {
  funnel: {
    landingToUpload: 'Conversion rate %',
    uploadToComplete: 'Success rate %',
    completeToActivation: 'Activation rate %'
  },
  
  quality: {
    analysisAccuracy: 'User rating 1-5',
    manualCorrections: 'Average per import',
    timeToValue: 'Minutes to first write'
  },
  
  performance: {
    uploadSpeed: 'MB/s',
    analysisTime: 'Seconds per 100 pages',
    errorRate: 'Failed imports %'
  }
};
```

---

## 12. 다음 단계

### 12.1 MVP 이후 개선사항
1. **일괄 Import**: 여러 파일 동시 분석
2. **협업 Import**: 팀이 함께 원고 정리
3. **버전 비교**: 다른 버전의 원고 비교
4. **Export 템플릿**: 분석 결과를 다양한 형식으로

### 12.2 고급 기능
1. **스타일 학습**: 작가의 문체를 AI가 학습
2. **자동 개선 제안**: 구조적 문제 자동 수정
3. **장르별 최적화**: 장르 특성에 맞는 분석
4. **다국어 원고**: 번역 및 현지화 지원

---

**이 Smart Import 기능은 SonnetryAI의 핵심 차별화 요소로, 작가들이 즉시 가치를 느낄 수 있도록 설계되었습니다.**