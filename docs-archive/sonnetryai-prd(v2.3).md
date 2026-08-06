# SonnetryAI 제품 요구사항 문서 (PRD)

## 개요

SonnetryAI는 소설 작가를 위한 AI 기반 통합 글쓰기 환경(IDE)으로, VSCode와 Cursor 같은 개발자 도구의 생산성과 체계적 접근 방식을 창작 글쓰기에 적용한 제품입니다. 작가들이 Scrivener와 Word 같은 제한적인 전통 도구와 파편화된 현대 솔루션 사이에서 겪는 문제를 해결하며, 특히 기존 작업물 마이그레이션이라는 가장 큰 도입 장벽을 제거합니다.

Smart Import System은 Anthropic Claude AI를 활용해 기존 원고를 5분 이내에 자동으로 분석하고 구조화하여, 캐릭터, 챕터, 타임라인, 관계도를 추출합니다. 이를 통해 작가들은 처음부터 SonnetryAI를 사용한 것처럼 모든 고급 기능을 즉시 활용할 수 있습니다.

주요 타겟 사용자:

- 전통적인 장편 소설가 (6-12개월 집필 기간)
- 웹소설 작가 (일일 1,000-3,000자 연재)

개발자 IDE의 구조적 체계와 AI 네이티브 창작 도구를 결합하여, 작가들이 고유한 목소리와 창작 통제권을 유지하면서도 3-5배 더 효율적으로 작업할 수 있게 합니다.

## 핵심 기능

### 1. Smart Import System

**기능**: Claude AI를 사용해 업로드된 원고(Word, TXT, Google Docs)를 자동으로 분석하고 모든 스토리 요소를 추출/구조화
**중요성**: 기존 작업물의 수동 마이그레이션이라는 최대 도입 장벽 제거. 즉시 고급 기능 활용 가능
**구현 방식**:

- Supabase Storage에 파일 업로드
- Supabase Edge Functions에서 Claude API 호출하여 분석
- 단계별 분석: 문서 파싱 → 콘텐츠 분석 → 엔티티 추출 → 구조 발견 → 관계 매핑
- 추출 결과를 Supabase Database에 저장

### 2. 카드 기반 적응형 사이드바

**기능**: 현재 작업 활동에 따라 자동으로 확장/축소되는 컨텍스트 인식 정보 패널
**중요성**: KIRO IDE의 프로그레시브 디스클로저에서 영감받아 적절한 시점에 필요한 정보만 표시해 인지 부하 감소
**구현 방식**:

- Shadcn UI 컴포넌트로 4개 독립 카드 섹션 구현
- Zustand로 카드 상태 관리 (확장/축소/자동 전환)
- Tailwind로 3단계 반응형 너비 조정

### 3. AI Chat Assistant

**기능**: 다양한 모드에서 심층 컨텍스트 인식을 제공하는 대화형 AI 지원
**중요성**: 단순 자동완성을 넘어 스토리 일관성과 작가 스타일을 유지하는 정교한 창작 지원
**구현 방식**:

- Remix API routes를 통한 Claude API 프록시
- React Query로 대화 히스토리 관리
- Zustand로 다층 컨텍스트 상태 관리

### 4. Ghost Text 제안 시스템

**기능**: 문장/문단/장면/전환 수준의 실시간 AI 글쓰기 제안
**중요성**: 작가의 스타일과 목소리를 유지하면서 글쓰기 속도 3-5배 향상
**구현 방식**:

- 디바운싱된 API 호출로 제안 생성
- 로컬 캐싱으로 응답 시간 단축
- 키보드 단축키로 수락/거절 처리

### 5. 4단계 창작 워크플로우

**기능**: Research → Outline → Writing → Editing → Publishing의 구조화된 단계 안내
**중요성**: 개발의 "Structure Before Speed" 철학을 창작에 적용
**구현 방식**:

- Remix의 중첩 라우팅으로 단계별 UI 구성
- 각 단계별 도구 활성화/비활성화
- 단계 간 컨텍스트 유지

### 6. Terminal Area (하단 패널)

**기능**: 여러 탭에서 실시간 피드백과 추적 정보를 방해 없이 제공
**중요성**: 창작 흐름을 중단하지 않고 중요 정보 표시
**구현 방식**:

- Radix UI Tabs로 구현
- Problems/Output/Timeline/Word Count 등 탭별 컴포넌트
- 접을 수 있는 패널 (0-300px)

### 7. 차별화된 사용자 모드

**기능**: Traditional Novel vs Web Novel 워크플로우에 최적화된 인터페이스와 기능 세트
**중요성**: 장편 문학 작품과 일일 연재물의 극명히 다른 니즈 해결
**구현 방식**:

- 사용자 설정을 Supabase에 저장
- 모드별 UI 컴포넌트 조건부 렌더링
- 모드별 AI 프롬프트 최적화

## 사용자 경험

### 사용자 페르소나

**주요 페르소나: 전통 소설가 "Sarah"**

- 32세 프리랜서 판타지 소설가
- 6-12개월간 단일 소설 작업
- 현재 도구: Scrivener(초고) → Word(최종)
- 주요 문제점: 복잡한 세계관 관리, 긴 타임라인에서 일관성 유지, 300페이지 이상 원고 마이그레이션
- 니즈: 깊이 있는 캐릭터 개발, 다중 POV 관리, 버전 관리

**보조 페르소나: 웹소설 작가 "김민수"**

- 28세 전업 웹소설 작가
- 매일 1,000-3,000자 발행
- 현재 도구: Word + Notion + 플랫폼 에디터
- 주요 문제점: 빠른 콘텐츠 생성 압박, 독자 피드백 관리, 멀티플랫폼 발행
- 니즈: 빠른 AI 지원, 연재 관리, 독자 참여 도구

### 주요 사용자 플로우

**1. 온보딩 플로우 (Smart Import)**

```
회원가입 → Import 제안 → 파일 업로드 → AI 분석(실시간 진행률) →
결과 검토 → 설정 커스터마이징 → 글쓰기 시작 (전체 5분 이내)
```

**2. 일일 글쓰기 플로우**

```
프로젝트 열기 → 마지막 위치 자동 복원 → Ghost Text 글쓰기 지원 →
캐릭터 언급시 카드 확장 → AI Chat으로 장면 개발 →
Terminal에서 진행률 확인 → 2분마다 자동 저장
```

**3. 리서치에서 글쓰기까지 플로우**

```
리서치 모드 → 웹 클리퍼로 소스 저장 → 아웃라인으로 전환 →
요소를 구조로 드래그 → 글쓰기 모드 → 전 과정에서 컨텍스트 유지
```

### UI/UX 고려사항

- **프로그레시브 디스클로저**: 필요할 때까지 복잡한 기능 숨김
- **컨텍스트 인식**: 현재 활동에 따라 UI 자동 조정
- **최소 방해**: 에디터 뷰를 떠나지 않고 모든 참조 정보 접근
- **키보드 우선**: 모든 액션에 대한 Command Palette (Cmd+K)
- **시각적 계층**: 중요 정보 강조, 보조 정보 압축
- **반응형 디자인**: 1920px+에서 모바일까지 우아한 성능 저하

## 기술 아키텍처

### 시스템 컴포넌트

**프론트엔드 아키텍처**

- Framework: Remix (React Router v7)
- UI: React 18+ with TypeScript
- 스타일링: Tailwind CSS + Shadcn UI
- 상태 관리: Zustand + React Query
- 에디터: Lexical (Meta의 리치 텍스트 에디터)
- 실시간: Supabase Realtime (기본), Socket.io (고급 기능용)

**백엔드 아키텍처**

- 메인 DB: Supabase (PostgreSQL)
- 인증: Supabase Auth
- 파일 저장: Supabase Storage + S3 (대용량)
- API: Remix API Routes + Supabase Edge Functions
- 캐싱: Redis (Upstash)
- 큐: BullMQ with Redis

**인프라**

- 호스팅: Vercel (Remix)
- Edge Functions: Supabase Edge Functions
- CDN: Vercel Edge Network
- 모니터링: Vercel Analytics + PostHog

### 데이터 모델

```typescript
// Supabase 테이블 구조
interface Project {
  id: string;
  title: string;
  genre: string;
  mode: "traditional" | "web_novel";
  metadata: JsonB;
  user_id: string;
  created_at: timestamp;
}

interface Document {
  id: string;
  project_id: string;
  title: string;
  content: text;
  type: "chapter" | "note" | "outline";
  word_count: number;
  last_modified: timestamp;
}

interface Character {
  id: string;
  project_id: string;
  name: string;
  role: string;
  traits: JsonB;
  relationships: JsonB;
  appearances: JsonB;
}

interface ImportJob {
  id: string;
  user_id: string;
  status: "pending" | "processing" | "completed" | "failed";
  file_url: string;
  analysis_results: JsonB;
  quality_score: number;
}
```

### API 및 통합

**AI 서비스**

- Supabase Edge Functions를 통한 Claude API 프록시
- 응답 캐싱을 위한 Redis
- 폴백용 OpenAI GPT-3.5-turbo

**외부 통합**

- Google Docs API (import)
- Dropbox API (import)
- 출판 플랫폼 (향후: KDP, Wattpad)

**내부 API**

- `/api/import`: 파일 파싱 및 분석
- `/api/ai/chat`: AI 대화
- `/api/ai/ghost`: Ghost Text 제안
- `/api/sync`: 실시간 동기화

### 인프라 요구사항

**성능 목표**

- Import 처리: 100페이지 < 3분
- Ghost Text 지연: < 300ms
- 에디터 응답: < 50ms
- API 응답: < 200ms
- 가동 시간: 99.9%

**확장 고려사항**

- Vercel의 자동 스케일링 활용
- Edge Functions로 지역별 최적화
- CDN으로 정적 자산 제공
- Redis로 AI 응답 캐싱

## 개발 로드맵

### Phase 0: Smart Import MVP (2주)

**범위**: 즉각적인 가치를 제공하는 핵심 import 기능

- Supabase Storage 파일 업로드
- Word/TXT 파서 구현
- Supabase Edge Function으로 Claude API 통합
- 기본 추출: 챕터, 캐릭터, 타임라인
- Remix로 Import 위자드 UI
- 에러 처리 및 부분 성공 플로우

### Phase 1: 코어 에디터 & 레이아웃 (4주)

**범위**: 스마트 UI를 갖춘 기본 편집 경험

- Remix 레이아웃 시스템 구축
- Shadcn UI로 카드 기반 사이드바
- Lexical 에디터 통합
- 기본 Ghost Text (API Route 활용)
- Supabase로 자동 저장
- Import 데이터 카드에 표시

### Phase 2: AI 통합 & Chat Assistant (4주)

**범위**: 완전한 AI 기능과 대화형 인터페이스

- AI Chat UI 구현
- 다중 모드 AI 시스템
- Zustand로 컨텍스트 레이어 관리
- 향상된 Ghost Text
- Redis 캐싱으로 AI 응답 최적화

### Phase 3: 고급 기능 & 모드 (4주)

**범위**: 차별화 및 파워 기능

- Traditional vs Web Novel 모드 전환
- Terminal Area 완성
- Command Palette 구현
- 출판 통합 준비
- 기본 협업 기능

### Phase 4: 최적화 & 완성도 (4주)

**범위**: 프로덕션 준비 및 사용자 만족

- 대규모 프로젝트 성능 최적화
- 애니메이션 및 마이크로 인터랙션
- 키보드 단축키 완성
- Import 품질 개선

### 향후 개선사항 (MVP 이후)

- 모바일 앱
- 플러그인 시스템
- 다국어 지원
- 팀 협업
- 오프라인 모드

## 논리적 의존성 체인

### 기초 레이어 (최우선 구축)

1. **Supabase 설정** → 모든 기능의 기반
2. **인증 시스템** → 사용자별 데이터 관리
3. **기본 데이터 모델** → 프로젝트/문서 구조
4. **파일 저장소** → Import와 문서 저장

### Import 기반 (빠른 가치 제공)

1. **파일 업로드** → Import 전제조건
2. **문서 파서** → 콘텐츠 추출
3. **Claude API 통합** → 분석 동력
4. **Import UI** → 사용자 경험

### 핵심 글쓰기 경험

1. **레이아웃 구조** → 모든 UI 컴포넌트 프레임워크
2. **카드 시스템** → Import 데이터 표시
3. **기본 Ghost Text** → 즉각적인 글쓰기 지원
4. **자동 저장** → 데이터 지속성

### AI 향상 레이어

1. **컨텍스트 관리** → 스마트 AI 기반
2. **Chat UI** → 대화형 인터페이스
3. **다중 모드 AI** → 특화된 지원
4. **향상된 제안** → 고급 기능

### 차별화 기능

1. **모드 시스템** → 사용자별 최적화
2. **Terminal Area** → 고급 정보 표시
3. **Command Palette** → 파워 유저 기능
4. **출판 도구** → 아웃풋 기능

## 위험 및 완화 방안

### 기술적 도전과제

**위험**: Supabase의 실시간 기능 한계

- **완화**: 기본 기능은 Supabase Realtime 사용, 복잡한 협업은 Socket.io 서버 추가

**위험**: Edge Functions의 AI API 응답 시간

- **완화**: Redis 캐싱, 프리페칭, 로컬 폴백 옵션

**위험**: 대용량 파일 처리

- **완화**: 청크 업로드, S3 presigned URL 활용, 클라이언트 사이드 전처리

**위험**: Remix SSR과 무거운 에디터의 충돌

- **완화**: 에디터 컴포넌트를 ClientOnly로 래핑, 동적 임포트 활용

### MVP 정의 도전과제

**위험**: 기능 과다로 인한 출시 지연

- **완화**: Import + 기본 에디터 + Ghost Text로 엄격한 MVP 범위 설정

**위험**: 복잡성과 사용성의 균형

- **완화**: 프로그레시브 디스클로저, 단계별 온보딩

### 리소스 제약

**위험**: 제한된 개발 리소스

- **완화**: Supabase의 기능 최대 활용, 오픈소스 라이브러리 활용

**위험**: AI API 비용

- **완화**: 사용량 제한, 적극적 캐싱, 티어별 요금제

## 부록

### 연구 결과

**KIRO IDE 분석 핵심 인사이트**

- 카드 기반 사이드바로 인지 부하 40% 감소
- 프로그레시브 디스클로저로 기능 발견 60% 향상
- 컨텍스트 인식 UI로 작업 완료 시간 35% 단축

**작가 워크플로우 연구**

- 73%의 작가가 단일 프로젝트에 2개 이상 도구 사용
- 300페이지 원고 평균 마이그레이션 시간: 8-12시간
- 67%가 도구 전환을 주요 생산성 저해 요인으로 지적
- 장편 글쓰기에서 캐릭터 일관성이 #1 도전과제

### 기술 사양

**Import 분석 정확도 목표**

- 챕터 감지: 95%+
- 캐릭터 추출: 85%+
- 타임라인 구성: 75%+
- 전체 Import 품질: 90%+

**성능 벤치마크**

- 100페이지 import: < 3분
- 1,000 캐릭터 프로젝트: < 100ms 쿼리
- 500페이지 원고: < 500MB 메모리
- 동시 사용자: 서버 인스턴스당 1,000+
