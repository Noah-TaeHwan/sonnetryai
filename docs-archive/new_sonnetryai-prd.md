# SonnetryAI Product Requirements Document (PRD)

**Version**: 1.0  
**Last Updated**: 2025-07-22  
**Status**: MVP Development  
**Product Owner**: Product Team

## 1. Product Overview

### 1.1 Product Vision
SonnetryAI는 작가들이 개발자처럼 체계적이고 효율적으로 창작할 수 있도록 돕는 AI 기반 통합 글쓰기 환경(IWE)입니다.

### 1.2 Problem Statement
현재 작가들은:
- 여러 도구(Word, Scrivener, Notion) 간 전환으로 창작 흐름이 끊김
- 기존 원고를 새 도구로 이전하는데 막대한 시간 소요
- AI 생성 콘텐츠의 저작권 불확실성으로 인한 법적 리스크

### 1.3 Solution
- **통합 환경**: VSCode 스타일의 단일 인터페이스에서 모든 창작 활동 수행
- **Smart Import**: AI가 기존 원고를 5분 내 완벽히 구조화
- **Authorship Ledger**: AI/인간 창작 부분을 명확히 구분하여 법적 안정성 제공

## 2. User Personas & User Stories

### 2.1 Primary Persona: 웹소설 작가 김민수
- **배경**: 28세, 일일 연재 작가
- **목표**: 매일 3,000자 이상 안정적으로 생산
- **Pain Points**: 
  - 설정 일관성 유지 어려움
  - 매일 새로운 아이디어 필요
  - 여러 플랫폼 동시 관리

**User Stories**:
1. "웹소설 작가로서, 100화 분량의 원고를 즉시 가져와 AI가 정리한 캐릭터 목록을 보며 다음 화를 쓰고 싶다"
2. "작가로서, 막힐 때 AI가 제안하는 다음 문장을 Tab으로 바로 채택하여 글쓰기 속도를 높이고 싶다"
3. "작가로서, 내가 쓴 부분과 AI가 도운 부분을 명확히 구분하여 저작권 분쟁에 대비하고 싶다"

### 2.2 Secondary Persona: 문예창작과 학생 이서연
- **배경**: 22세, 서울예대 3학년
- **목표**: 문학상 수상, 창작 기술 향상
- **Pain Points**: 
  - 체계적인 글쓰기 방법론 부족
  - AI 활용의 윤리적 고민

## 3. Feature Requirements

### 3.1 P0 - Must Have (MVP)

#### 3.1.1 통합 랜딩 & 인증 시스템
**설명**: 서비스 소개와 로그인/가입을 한 화면에서 처리
**Acceptance Criteria**:
- 좌측: 서비스 가치 전달 (Smart Import 애니메이션)
- 우측: 로그인/회원가입 카드
- 소셜 로그인 지원 (Google)
- 응답 시간 < 1초
- 언어 전환 (영어/한국어)

#### 3.1.2 Smart Import System
**설명**: AI가 원고를 분석하여 프로젝트 자동 생성
**Acceptance Criteria**:
- 지원 형식: .docx, .txt, .md
- 처리 시간: 100페이지 기준 < 5분
- 추출 정확도: 챕터 95%, 캐릭터 90%, 타임라인 80%
- 실시간 진행률 표시
- 부분 실패 시에도 사용 가능한 결과 제공

#### 3.1.3 IWE Core Editor
**설명**: VSCode 스타일의 4분할 레이아웃
**Acceptance Criteria**:
- 중앙: 메인 에디터 (자동 저장)
- 좌측: 카드 기반 사이드바 (3단계 확장/축소)
- 우측: AI Chat Assistant
- 하단: 상태 바
- 레이아웃 크기 조절 가능

#### 3.1.4 Ghost Text Engine
**설명**: 실시간 AI 글쓰기 제안
**Acceptance Criteria**:
- 제안 지연 시간 < 300ms
- Tab 키로 수락, Esc로 거절
- 문맥 인식 제안 (캐릭터 말투 반영)
- 제안 수락률 추적

#### 3.1.5 Authorship Ledger
**설명**: AI/인간 텍스트 구분 기록
**Acceptance Criteria**:
- DOM 레벨에서 data-author 속성 추가
- 백엔드에 세그먼트별 저작자 정보 저장
- 저작권 보고서 생성 (Phase 2)

### 3.2 P1 - High Priority

#### 3.2.1 Advanced AI Chat
- 컨텍스트 기반 대화
- 브레인스토밍 모드
- 리서치 도우미

#### 3.2.2 프로젝트 대시보드
- 프로젝트 카드 그리드
- 검색 및 정렬
- 협업 프로젝트 표시

### 3.3 P2 - Nice to Have

#### 3.2.1 협업 기능
- 실시간 공동 편집
- 댓글 및 리뷰
- 버전 관리

## 4. Technical Specifications

### 4.1 Architecture Overview
```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend API   │────▶│   AI Services   │
│  (Remix/React)  │     │   (Supabase)    │     │ (Claude/OpenAI) │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                         │
         ▼                       ▼                         ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Vercel      │     │   PostgreSQL    │     │   Redis Queue   │
│      CDN        │     │    Database     │     │   (BullMQ)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### 4.2 Tech Stack
- **Frontend**: Remix (React Router v7), TypeScript, Tailwind CSS, Shadcn UI
- **Backend**: Supabase (Auth, Database, Storage, Edge Functions)
- **AI**: Anthropic Claude 3.5 Sonnet (MVP에서 단일 모델)
- **Infrastructure**: Vercel, Supabase Storage
- **Payment**: Lemon Squeezy
- **i18n**: 영어/한국어 지원
- **Monitoring**: Sentry, Vercel Analytics

### 4.3 Database Schema (Core Tables)
```sql
-- Users (Supabase Auth)
auth.users

-- Projects
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  genre TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Documents
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  title TEXT NOT NULL,
  content TEXT,
  order_index INTEGER,
  parent_id UUID REFERENCES documents(id),
  type TEXT CHECK (type IN ('part', 'chapter', 'scene'))
);

-- Text Segments (for Authorship Ledger)
CREATE TABLE text_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id),
  content TEXT NOT NULL,
  author_type TEXT CHECK (author_type IN ('human', 'ai_assisted', 'ai_generated')),
  position INTEGER NOT NULL,
  metadata JSONB
);

-- Import Jobs
CREATE TABLE import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  status TEXT DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  file_url TEXT,
  result_json JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4.4 API Endpoints
```typescript
// Authentication
POST   /api/auth/login
POST   /api/auth/signup
POST   /api/auth/logout
POST   /api/auth/google

// Subscription (Lemon Squeezy)
POST   /api/subscription/checkout
POST   /api/subscription/webhook
GET    /api/subscription/status
POST   /api/subscription/cancel

// Projects
GET    /api/projects
POST   /api/projects
PUT    /api/projects/:id
DELETE /api/projects/:id

// Import
POST   /api/import/upload
GET    /api/import/status/:jobId
POST   /api/import/finalize/:jobId

// Documents
GET    /api/documents/:projectId
POST   /api/documents
PUT    /api/documents/:id

// AI (Claude Sonnet only for MVP)
POST   /api/ai/ghost-text
POST   /api/ai/chat
GET    /api/ai/context/:documentId
```

## 5. UI/UX Requirements

### 5.1 Design System
- **Primary Color**: #6366F1 (Indigo)
- **Typography**: Inter (UI), iA Writer Mono (Editor)
- **Spacing**: 4px base unit
- **Border Radius**: 6px
- **Shadow**: 0 1px 3px rgba(0,0,0,0.1)

### 5.2 Responsive Breakpoints
- Mobile: < 768px (읽기 전용)
- Tablet: 768px - 1200px (제한된 편집)
- Desktop: > 1200px (전체 기능)

### 5.3 Accessibility
- WCAG 2.1 AA 준수
- 키보드 내비게이션 완벽 지원
- 스크린 리더 호환
- 고대비 모드 지원

## 6. Performance Requirements

### 6.1 Response Times
- Page Load: < 2s (3G)
- API Response: < 200ms (p95)
- Ghost Text: < 300ms
- Auto-save: Every 2s

### 6.2 Scalability
- Concurrent Users: 10,000+
- Documents per Project: 1,000+
- Project Size: 10MB+

## 7. Security & Compliance

### 7.1 Security
- SSL/TLS 암호화
- Row Level Security (RLS)
- API Rate Limiting
- Input Sanitization

### 7.2 Compliance
- GDPR 준수
- 한국 개인정보보호법 준수
- AI 저작권 가이드라인 준수

## 8. Success Metrics

### 8.1 Product Metrics
- **Activation Rate**: 50% (Import within 7 days)
- **Ghost Text Acceptance**: 30%+
- **Weekly Active Users**: 40%+

### 8.2 Technical Metrics
- **Uptime**: 99.9%
- **Error Rate**: < 0.1%
- **API Latency**: < 200ms (p95)

## 9. Rollout Plan

### 9.1 Development Phases
**Phase 1 (Month 1)**
- Environment Setup
- Auth System
- Basic Import Logic

**Phase 2 (Month 2)**
- IWE Core
- Ghost Text v1
- Dashboard

**Phase 3 (Month 3)**
- AI Chat Integration
- Authorship Ledger
- Beta Testing

### 9.2 Testing Strategy
- Unit Tests: > 80% coverage
- E2E Tests: Critical user flows
- Load Testing: 1000 concurrent users
- Security Audit: Before launch
- AI Cost Monitoring: Daily usage tracking

## 10. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| AI API 비용 초과 | High | 캐싱, 일일 사용량 제한, 비용 알림 |
| Import 정확도 부족 | High | 수동 보정 UI, 지속적 프롬프트 개선 |
| 확장성 문제 | Medium | 초기부터 확장 가능한 아키텍처 |
| 저작권 분쟁 | High | 명확한 약관, 법률 자문 |
| 단일 AI 모델 의존성 | Medium | 향후 멀티 모델 지원 준비 |