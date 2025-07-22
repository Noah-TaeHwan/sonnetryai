# 핵심화면 명세서 3: Smart Import 워크플로우

**화면 ID**: SCREEN-003  
**화면명**: Smart Import Workflow  
**URL**: `/import`  
**우선순위**: P0 (MVP 필수)

## 1. 화면 개요

### 1.1 목적
- 기존 원고를 5분 이내에 완벽한 프로젝트로 변환
- AI 분석 과정을 투명하고 흥미롭게 시각화
- 사용자의 신뢰와 기대감을 동시에 구축

### 1.2 핵심 가치
**"당신의 원고가 새로운 생명을 얻는 마법의 순간"**

## 2. 워크플로우 단계

```
Step 1          →    Step 2         →    Step 3         →    Step 4
File Upload          AI Analysis         Review             Complete
(파일 업로드)         (AI 분석)           (검토/수정)         (완료)
```

## 3. 단계별 상세 명세

### 3.1 Step 1: File Upload (파일 업로드)

#### UI Layout
```
┌─────────────────────────────────────────────────────────────┐
│  [← 대시보드로]              Smart Import             [X 닫기]│
├─────────────────────────────────────────────────────────────┤
│                                                              │
│                     Step 1 of 4: 파일 선택                   │
│  ────●────○────○────○                                       │
│                                                              │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐         │
│  │                                                 │         │
│  │               📄                                │         │
│  │                                                 │         │
│  │     파일을 드래그하거나 클릭하여 선택하세요        │         │
│  │                                                 │         │
│  │     지원 형식: .docx, .txt, .md                 │         │
│  │     최대 크기: 10MB                             │         │
│  │                                                 │         │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘         │
│                                                              │
│  💡 팁: 챕터가 명확히 구분된 원고일수록 더 정확한 분석이 가능합니다  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

#### File Validation
```typescript
interface FileValidation {
  maxSize: 10 * 1024 * 1024; // 10MB
  allowedTypes: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown'
  ];
  validation: {
    size: (file: File) => file.size <= maxSize;
    type: (file: File) => allowedTypes.includes(file.type);
    content: (file: File) => file.size > 0;
  };
}
```

#### Upload Preview
```jsx
// After file selection
<div className="file-preview">
  <div className="file-info">
    <FileIcon type={file.type} />
    <div>
      <h4>{file.name}</h4>
      <p>{formatFileSize(file.size)} • {getPageEstimate(file)}</p>
    </div>
  </div>
  <Button onClick={startAnalysis}>
    분석 시작하기 →
  </Button>
</div>
```

### 3.2 Step 2: AI Analysis (AI 분석)

#### Progress UI
```
┌─────────────────────────────────────────────────────────────┐
│                     Step 2 of 4: AI 분석 중                  │
│  ────●────●────○────○                                       │
│                                                              │
│  분석 중: "나의 판타지 소설.docx"                              │
│                                                              │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░ 62%                          │
│                                                              │
│  현재 작업: 캐릭터 관계 분석 중...                             │
│                                                              │
│  ✅ 문서 구조 파악 완료                                       │
│     • 287 페이지, 95,420 단어                               │
│     • 26개 챕터 발견                                        │
│                                                              │
│  ✅ 등장인물 추출 완료                                        │
│     • 주요 인물 5명                                         │
│     • 보조 인물 12명                                        │
│                                                              │
│  ⏳ 캐릭터 관계 분석 중 (15명 중 12명 완료)                    │
│     • Elena ↔ Marcus: 멘토 관계                             │
│     • Elena ↔ Shadow King: 적대 관계                        │
│                                                              │
│  ○ 타임라인 구성 (대기 중)                                    │
│  ○ 문체 분석 (대기 중)                                       │
│                                                              │
│  예상 완료 시간: 약 2분                                       │
└─────────────────────────────────────────────────────────────┘
```

#### Real-time Updates
```typescript
interface AnalysisUpdate {
  stage: 'parsing' | 'structure' | 'entities' | 'relationships' | 'timeline' | 'style';
  progress: number; // 0-100
  currentTask: string;
  findings: {
    chapters?: number;
    characters?: Character[];
    locations?: Location[];
    timeline?: TimelineEvent[];
  };
}

// WebSocket connection for real-time updates
const ws = new WebSocket(`wss://api.sonnetry.ai/import/${jobId}`);

ws.onmessage = (event) => {
  const update: AnalysisUpdate = JSON.parse(event.data);
  updateProgressUI(update);
};
```

### 3.3 Step 3: Review & Edit (검토 및 수정)

#### Review Dashboard
```
┌─────────────────────────────────────────────────────────────┐
│                     Step 3 of 4: 검토 및 수정                │
│  ────●────●────●────○                                       │
│                                                              │
│  분석 완료! AI가 발견한 내용을 확인해주세요                      │
│                                                              │
│  [📊 개요] [🎭 인물] [📍 장소] [⏰ 타임라인] [✍️ 문체]        │
│                                                              │
│  ┌─ 📊 개요 ─────────────────────────────────────────────┐  │
│  │                                                       │  │
│  │  제목: 나의 판타지 소설                                 │  │
│  │  장르: 판타지 (추정)                     [수정]         │  │
│  │  POV: 3인칭 전지적 시점                               │  │
│  │  시제: 과거형                                         │  │
│  │                                                       │  │
│  │  📚 구조                                              │  │
│  │  • 총 26개 챕터 (프롤로그 + 24장 + 에필로그)           │  │
│  │  • 3개 파트로 구성                                    │  │
│  │  • 평균 챕터 길이: 3,670 단어                         │  │
│  │                                                       │  │
│  │  💡 AI 인사이트                                       │  │
│  │  "전형적인 영웅의 여정 구조를 따르고 있습니다.          │  │
│  │   3막 구조가 명확하며, 각 파트의 클라이맥스가           │  │
│  │   잘 배치되어 있습니다."                               │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                              │
│  [이전] [다음: 인물 →]                                       │
└─────────────────────────────────────────────────────────────┘
```

#### Character Review Tab
```typescript
interface CharacterReview {
  characters: {
    main: Character[];
    supporting: Character[];
    minor: Character[];
  };
  actions: {
    edit: (id: string) => void;
    merge: (ids: string[]) => void;
    delete: (id: string) => void;
    add: () => void;
  };
}

// Character card in review
<div className="character-card">
  <div className="character-header">
    <h4>Elena Starweaver</h4>
    <Badge>주인공</Badge>
  </div>
  <div className="character-stats">
    <span>등장: 187회</span>
    <span>첫 등장: 1장</span>
  </div>
  <div className="character-traits">
    <Tag>마법사</Tag>
    <Tag>28세</Tag>
    <Tag>결단력 있음</Tag>
  </div>
  <div className="character-relationships">
    <p>Marcus (멘토) • Shadow King (적)</p>
  </div>
  <Button size="small" onClick={() => editCharacter('elena')}>
    수정
  </Button>
</div>
```

### 3.4 Step 4: Complete (완료)

#### Success Screen
```
┌─────────────────────────────────────────────────────────────┐
│                     Step 4 of 4: 완료!                       │
│  ────●────●────●────●                                       │
│                                                              │
│                        🎉                                    │
│                                                              │
│            프로젝트 생성이 완료되었습니다!                      │
│                                                              │
│  "나의 판타지 소설"이 SonnetryAI 프로젝트로 변환되었습니다.      │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ 📊 Import 요약                                       │    │
│  │                                                     │    │
│  │ • 26개 챕터 구조화 완료                              │    │
│  │ • 17명의 캐릭터 프로필 생성                          │    │
│  │ • 12개 주요 장소 매핑                               │    │
│  │ • 3개월 타임라인 구성                               │    │
│  │                                                     │    │
│  │ 분석 정확도: 94% (우수)                              │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  이제 무엇을 하시겠습니까?                                     │
│                                                              │
│  [프로젝트로 이동] [대시보드로 돌아가기] [다른 파일 가져오기]     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 4. 기술 구현 사항

### 4.1 Frontend Implementation

#### File Upload Handler
```typescript
// app/routes/import.tsx
export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const file = formData.get('file') as File;
  
  // Upload to Supabase Storage
  const fileName = `${session.user.id}/${Date.now()}-${file.name}`;
  const { data, error } = await supabase.storage
    .from('imports')
    .upload(fileName, file);
  
  if (error) throw error;
  
  // Create import job
  const { data: job } = await supabase
    .from('import_jobs')
    .insert({
      user_id: session.user.id,
      file_url: data.path,
      file_name: file.name,
      file_size: file.size,
      status: 'pending'
    })
    .select()
    .single();
    
  // Trigger analysis
  await triggerAnalysis(job.id);
  
  return redirect(`/import/${job.id}/progress`);
}
```

#### Progress Polling
```typescript
function ImportProgress({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<ImportJob>();
  
  useEffect(() => {
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from('import_jobs')
        .select('*')
        .eq('id', jobId)
        .single();
        
      setJob(data);
      
      if (data.status === 'completed' || data.status === 'failed') {
        clearInterval(interval);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [jobId]);
  
  return <ProgressUI job={job} />;
}
```

### 4.2 Backend Processing

#### Import Worker
```typescript
// supabase/functions/import-worker/index.ts
export async function processImport(jobId: string) {
  const job = await getImportJob(jobId);
  
  try {
    // Update status
    await updateJobStatus(jobId, 'processing', 0);
    
    // Download file from Supabase Storage
    const { data, error } = await supabase.storage
      .from('imports')
      .download(job.file_url);
      
    if (error) throw error;
    
    const fileContent = await data.text();
    
    // Parse document
    await updateJobStatus(jobId, 'processing', 10);
    const parsed = await parseDocument(fileContent, job.file_type);
    
    // Analyze with Claude Sonnet
    await updateJobStatus(jobId, 'processing', 30);
    const analysis = await analyzeWithClaude(parsed);
    
    // Extract entities
    await updateJobStatus(jobId, 'processing', 60);
    const entities = await extractEntities(analysis);
    
    // Build timeline
    await updateJobStatus(jobId, 'processing', 80);
    const timeline = await buildTimeline(analysis);
    
    // Save results
    await updateJobStatus(jobId, 'completed', 100, {
      chapters: analysis.chapters,
      characters: entities.characters,
      locations: entities.locations,
      timeline: timeline
    });
    
  } catch (error) {
    await updateJobStatus(jobId, 'failed', null, { error: error.message });
  }
}
```

#### AI Analysis Prompts
```typescript
const ANALYSIS_PROMPT = `
You are analyzing a manuscript to extract structured information.
Please identify:

1. STRUCTURE
- Chapter breaks (look for "Chapter", "Part", numbered sections)
- Total word count
- Scene breaks within chapters

2. CHARACTERS
- Main characters (appear frequently, drive the plot)
- Supporting characters (important but less central)
- Minor characters (mentioned briefly)
- For each: name, role, first appearance, relationships

3. LOCATIONS
- Primary settings (where most action occurs)
- Secondary locations
- Geographic relationships

4. TIMELINE
- Story duration
- Key events with approximate timing
- Flashbacks or time jumps

Return as structured JSON.
`;
```

### 4.3 Database Schema

```sql
-- Import jobs table
CREATE TABLE import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  status TEXT DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  result_json JSONB,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Import job status enum
CREATE TYPE import_status AS ENUM (
  'pending',
  'uploading', 
  'processing',
  'reviewing',
  'completed',
  'failed'
);
```

## 5. Error Handling

### 5.1 Error States
```typescript
interface ImportErrors {
  FILE_TOO_LARGE: {
    en: {
      message: 'File is too large (max 10MB)',
      action: 'Please split your file and upload separately'
    },
    ko: {
      message: '파일이 너무 큽니다 (최대 10MB)',
      action: '파일을 나누어 업로드하세요'
    }
  },
  UNSUPPORTED_FORMAT: {
    en: {
      message: 'Unsupported file format',
      action: 'Please use .docx, .txt, or .md files'
    },
    ko: {
      message: '지원하지 않는 파일 형식입니다',
      action: '.docx, .txt, .md 파일을 사용하세요'
    }
  },
  ANALYSIS_FAILED: {
    en: {
      message: 'Analysis failed',
      action: 'Please try again or contact support'
    },
    ko: {
      message: '분석 중 오류가 발생했습니다',
      action: '다시 시도하거나 지원팀에 문의하세요'
    }
  },
  PARTIAL_SUCCESS: {
    en: {
      message: 'Some content could not be analyzed',
      action: 'Continue or add manually'
    },
    ko: {
      message: '일부 내용을 분석하지 못했습니다',
      action: '계속 진행하거나 수동으로 추가하세요'
    }
  }
}
```

### 5.2 Retry Logic
```typescript
async function retryableAnalysis(
  fn: () => Promise<any>,
  maxRetries = 3
) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await wait(Math.pow(2, i) * 1000); // Exponential backoff
    }
  }
}
```

## 6. Analytics & Tracking

```typescript
// Import funnel events
trackEvent('import_start', {
  file_type: file.type,
  file_size: file.size,
  source: 'dashboard' | 'landing'
});

trackEvent('import_analysis_complete', {
  duration_seconds: analysisTime,
  chapter_count: chapters.length,
  character_count: characters.length,
  accuracy_score: accuracyScore
});

trackEvent('import_edit', {
  edited_fields: editedFields,
  edit_count: editCount
});

trackEvent('import_complete', {
  total_duration: totalTime,
  final_chapter_count: finalChapters,
  user_satisfaction: satisfactionRating
});
```

## 7. 개발 체크리스트

### Frontend Developer
- [ ] File upload component with drag & drop
- [ ] Multi-step wizard navigation
- [ ] Real-time progress updates
- [ ] Review/edit interface
- [ ] Error state handling
- [ ] Success animation

### Backend Developer  
- [ ] S3 file upload integration
- [ ] Import job queue system
- [ ] Claude API integration
- [ ] Document parsing logic
- [ ] Entity extraction algorithms
- [ ] WebSocket for real-time updates

### AI/ML Engineer
- [ ] Optimize analysis prompts
- [ ] Chapter detection algorithm
- [ ] Character name recognition
- [ ] Timeline extraction logic
- [ ] Accuracy scoring system

### Designer
- [ ] Step indicator design
- [ ] Progress animations
- [ ] Review interface layouts
- [ ] Success celebration screen
- [ ] Error state illustrations

### QA Engineer
- [ ] File type validation
- [ ] Large file handling
- [ ] Progress accuracy
- [ ] Edit functionality
- [ ] Error recovery flows
- [ ] Cross-browser file upload