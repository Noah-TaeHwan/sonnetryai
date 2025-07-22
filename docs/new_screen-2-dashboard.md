# 핵심화면 명세서 2: 프로젝트 대시보드

**화면 ID**: SCREEN-002  
**화면명**: Project Dashboard  
**URL**: `/dashboard`  
**우선순위**: P0 (MVP 필수)

## 1. 화면 개요

### 1.1 목적
- 사용자의 모든 프로젝트를 한눈에 관리
- Smart Import로의 즉각적인 접근 제공
- 작업 재개의 마찰을 최소화

### 1.2 핵심 가치
**"모든 이야기가 시작되는 곳"**

## 2. 화면 구성

```
┌─────────────────────────────────────────────────────────────┐
│                      Navigation Header                       │
│  [SonnetryAI Logo]   [대시보드]        [프로필▼] [설정] [?] │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Dashboard Header                                            │
│  내 프로젝트 (3)                    [+ 새 프로젝트] [가져오기]│
│                                                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ Project Card │  │ Project Card │  │ Import Card │         │
│  │             │  │             │  │   (Special) │         │
│  │  The Last   │  │  새로운     │  │      +      │         │
│  │  Kingdom    │  │  이야기     │  │  기존 원고  │         │
│  │             │  │             │  │  가져오기   │         │
│  │ 45,230 words│  │ 12,450 words│  │             │         │
│  │ 2시간 전    │  │ 어제        │  │  클릭하여   │         │
│  └─────────────┘  └─────────────┘  │  시작하기   │         │
│                                     └─────────────┘         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 3. 상세 기능 명세

### 3.1 프로젝트 카드 (Project Card)

#### 카드 구조
```typescript
interface ProjectCard {
  id: string;
  title: string;
  genre?: string;
  wordCount: number;
  lastModified: Date;
  coverImage?: string;
  progress?: {
    current: number;
    target: number;
  };
  status: 'active' | 'completed' | 'archived';
}
```

#### 카드 UI 상태
```jsx
// Normal State
<div className="project-card">
  <div className="cover-image">
    {coverImage || <DefaultCover />}
  </div>
  <h3>{title}</h3>
  <p className="genre">{genre}</p>
  <div className="stats">
    <span>{wordCount.toLocaleString()} 단어</span>
    <span>{formatRelativeTime(lastModified)}</span>
  </div>
  <Progress value={progress.current} max={progress.target} />
</div>

// Hover State
- Scale: 1.02
- Shadow: elevated
- Show quick actions: [편집] [복제] [삭제]

// Empty State (0 projects)
<div className="empty-state">
  <img src="/empty-desk.svg" />
  <h2>첫 번째 이야기를 시작해보세요</h2>
  <p>새로운 프로젝트를 만들거나 기존 원고를 가져올 수 있습니다</p>
  <button>새 프로젝트</button>
  <button variant="primary">기존 원고 가져오기</button>
</div>
```

### 3.2 Smart Import 카드 (특별 디자인)

#### 시각적 차별화
```jsx
<div className="import-card special">
  <div className="animated-background">
    {/* Gradient animation suggesting transformation */}
  </div>
  <div className="content">
    <div className="icon-transition">
      📄 → ✨ → 📚
    </div>
    <h3>기존 원고 가져오기</h3>
    <p>Word, TXT 파일을 5분 만에<br/>완벽한 프로젝트로 변환</p>
    <button className="cta-button">
      Smart Import 시작하기
    </button>
  </div>
</div>
```

### 3.3 헤더 액션 버튼

#### 새 프로젝트 모달
```typescript
interface NewProjectModal {
  fields: {
    title: string;          // Required
    genre?: string;         // Optional: 선택 목록
    target?: number;        // Optional: 목표 단어 수
    template?: string;      // Optional: 템플릿 선택
  };
  actions: {
    create: () => void;
    cancel: () => void;
  };
}
```

## 4. 기술 구현 사항

### 4.1 Frontend (React/Remix)

#### Route Loader
```typescript
// app/routes/dashboard.tsx
export async function loader({ request }: LoaderFunctionArgs) {
  const session = await requireUserSession(request);
  
  const { data: projects, error } = await supabase
    .from('projects')
    .select(`
      id,
      title,
      genre,
      updated_at,
      documents(content)
    `)
    .eq('user_id', session.user.id)
    .order('updated_at', { ascending: false });
    
  if (error) throw error;
  
  // Calculate word counts
  const projectsWithStats = projects.map(project => ({
    ...project,
    wordCount: calculateWordCount(project.documents),
    lastModified: project.updated_at
  }));
  
  return json({ projects: projectsWithStats });
}
```

#### Component Implementation
```typescript
export default function Dashboard() {
  const { projects } = useLoaderData<typeof loader>();
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  
  return (
    <DashboardLayout>
      <DashboardHeader>
        <h1>내 프로젝트 ({projects.length})</h1>
        <div className="actions">
          <Button onClick={() => setShowNewProjectModal(true)}>
            + 새 프로젝트
          </Button>
          <Button variant="primary" onClick={navigateToImport}>
            가져오기
          </Button>
        </div>
      </DashboardHeader>
      
      <ProjectGrid>
        {projects.map(project => (
          <ProjectCard 
            key={project.id}
            {...project}
            onClick={() => navigate(`/editor/${project.id}`)}
          />
        ))}
        <SmartImportCard onClick={navigateToImport} />
      </ProjectGrid>
      
      <NewProjectModal 
        open={showNewProjectModal}
        onClose={() => setShowNewProjectModal(false)}
      />
    </DashboardLayout>
  );
}
```

### 4.2 Backend (Supabase)

#### Database Queries
```sql
-- Get projects with stats
CREATE OR REPLACE FUNCTION get_user_projects_with_stats(user_uuid UUID)
RETURNS TABLE (
  id UUID,
  title TEXT,
  genre TEXT,
  word_count INTEGER,
  chapter_count INTEGER,
  last_modified TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.title,
    p.genre,
    COALESCE(SUM(LENGTH(d.content) - LENGTH(REPLACE(d.content, ' ', '')) + 1), 0)::INTEGER as word_count,
    COUNT(DISTINCT d.id)::INTEGER as chapter_count,
    MAX(GREATEST(p.updated_at, d.updated_at)) as last_modified
  FROM projects p
  LEFT JOIN documents d ON d.project_id = p.id
  WHERE p.user_id = user_uuid
  GROUP BY p.id, p.title, p.genre
  ORDER BY last_modified DESC;
END;
$$ LANGUAGE plpgsql;
```

#### Row Level Security
```sql
-- Projects RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own projects" ON projects
  FOR SELECT USING (auth.uid() = user_id);
  
CREATE POLICY "Users can create own projects" ON projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);
  
CREATE POLICY "Users can update own projects" ON projects
  FOR UPDATE USING (auth.uid() = user_id);
  
CREATE POLICY "Users can delete own projects" ON projects
  FOR DELETE USING (auth.uid() = user_id);
```

### 4.3 UI/UX Requirements

#### Grid Layout
```css
.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
  padding: 24px;
}

@media (max-width: 768px) {
  .project-grid {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 16px;
  }
}
```

#### Card Interactions
```typescript
const cardVariants = {
  normal: {
    scale: 1,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  hover: {
    scale: 1.02,
    boxShadow: '0 8px 16px rgba(0,0,0,0.15)',
    transition: { duration: 0.2 }
  },
  tap: {
    scale: 0.98
  }
};
```

## 5. 데이터 요구사항

### 5.1 Project Statistics
```typescript
interface ProjectStats {
  totalWords: number;
  dailyAverage: number;
  longestStreak: number;
  completionRate: number;
  lastActivity: {
    type: 'created' | 'edited' | 'imported';
    timestamp: Date;
  };
}
```

### 5.2 Sorting & Filtering (Phase 2)
```typescript
interface DashboardFilters {
  sort: 'recent' | 'name' | 'wordCount';
  filter: {
    status?: 'active' | 'completed' | 'archived';
    genre?: string[];
    dateRange?: [Date, Date];
  };
  search?: string;
}
```

## 6. 성능 최적화

### 6.1 Lazy Loading
- Load first 12 projects immediately
- Infinite scroll for more projects
- Virtualize list if > 50 projects

### 6.2 Caching Strategy
```typescript
// Cache project data for 5 minutes
const projectsCache = new Map<string, CachedData>();

interface CachedData {
  data: Project[];
  timestamp: number;
}

function getCachedProjects(userId: string) {
  const cached = projectsCache.get(userId);
  if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
    return cached.data;
  }
  return null;
}
```

## 7. 분석 및 추적

### 7.1 User Behavior Events
```typescript
// Google Analytics events
trackEvent('dashboard_view', {
  project_count: projects.length,
  has_imported: hasImportedProject
});

trackEvent('project_open', {
  project_id: projectId,
  word_count: wordCount,
  days_since_last_edit: daysSinceLastEdit
});

trackEvent('import_cta_click', {
  source: 'dashboard_card'
});

trackEvent('new_project_create', {
  genre: selectedGenre,
  has_target: !!targetWordCount
});
```

### 7.2 Conversion Funnel
```
Dashboard View → Import Click → Import Complete → First Edit
     100%     →     40%      →      35%       →    30%
```

## 8. 개발 체크리스트

### Frontend Developer
- [ ] Project grid layout
- [ ] Project card component
- [ ] Smart Import special card
- [ ] New project modal
- [ ] Empty state design
- [ ] Loading states
- [ ] Error handling

### Backend Developer
- [ ] Projects API endpoints
- [ ] Word count calculation
- [ ] RLS policies
- [ ] Database indexes
- [ ] Query optimization

### Designer
- [ ] Card designs (all states)
- [ ] Empty state illustration
- [ ] Import card animation
- [ ] Modal designs
- [ ] Responsive layouts

### QA Engineer
- [ ] CRUD operations
- [ ] Permission testing
- [ ] Performance with many projects
- [ ] Mobile responsiveness
- [ ] Analytics verification

### Product Manager
- [ ] Success metrics definition
- [ ] A/B test scenarios
- [ ] User journey mapping
- [ ] Feature prioritization