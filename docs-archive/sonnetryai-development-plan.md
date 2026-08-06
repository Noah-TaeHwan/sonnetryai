# SonnetryAI 개발 계획서
*AI 기반 작가용 통합 개발 환경 (IDE)*

---

## 1. Executive Summary

### 1.1 프로젝트 개요
SonnetryAI는 작가들을 위한 AI 기반 통합 글쓰기 환경으로, 개발자 도구의 혁신적 UX를 창작 글쓰기에 적용한 차세대 플랫폼입니다. 핵심 차별화 요소인 **Smart Import System**을 통해 기존 원고를 5분 만에 완벽하게 마이그레이션할 수 있습니다.

### 1.2 핵심 목표
- **MVP 출시**: 3개월 내 Smart Import 기능을 포함한 핵심 기능 출시
- **사용자 확보**: 12개월 내 2,000명 가입, 300명 유료 전환
- **기술적 우수성**: 실시간 협업, AI 통합, 뛰어난 사용자 경험 제공

### 1.3 개발 일정
- **Phase 0** (2주): Smart Import MVP
- **Phase 1** (4주): 핵심 에디터 및 UI
- **Phase 2** (4주): AI Chat 및 고급 기능
- **Phase 3** (4주): 최적화 및 출시 준비

---

## 2. 제품 비전 및 요구사항

### 2.1 핵심 가치 제안
**"Upload → Analyze → Start Writing in 5 Minutes"**

작가들의 가장 큰 전환 장벽인 기존 작업물 마이그레이션을 AI로 자동화하여, 새로운 도구 학습 없이 즉시 고급 기능을 활용할 수 있습니다.

### 2.2 타겟 사용자
1. **전통 소설가**: Scrivener/Word 사용자, 장편 소설 작가
2. **웹소설 작가**: 일일 연재, 멀티 플랫폼 작가

### 2.3 핵심 기능
1. **Smart Import System**: AI 기반 원고 분석 및 자동 구조화
2. **카드 기반 사이드바**: 체계적인 스토리 요소 관리
3. **AI Chat Assistant**: Anthropic Claude 기반 글쓰기 도우미
4. **Ghost Text**: 실시간 AI 제안
5. **Progressive Disclosure**: 복잡성 단계적 노출

---

## 3. 기술 아키텍처

### 3.1 시스템 아키텍처
```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React/Next.js)              │
│  ┌─────────────┬──────────────┬─────────────┬────────────┐ │
│  │   Editor    │  AI Chat     │  Sidebar    │  Import    │ │
│  │  Component  │  Component   │   Cards     │   Wizard   │ │
│  └─────────────┴──────────────┴─────────────┴────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    API Gateway (REST + WebSocket)           │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┬────────────────┬────────────────────────┐│
│  │   Auth       │   Document      │    Import Service      ││
│  │  Service     │   Service       │  ┌──────────────────┐ ││
│  │              │                 │  │ Claude AI Client │ ││
│  │              │                 │  └──────────────────┘ ││
│  └──────────────┴────────────────┴────────────────────────┘│
├─────────────────────────────────────────────────────────────┤
│  ┌────────────────┬───────────────┬──────────────────────┐ │
│  │  PostgreSQL    │    Redis      │       S3             │ │
│  │  (Main DB)     │   (Cache)     │  (File Storage)      │ │
│  └────────────────┴───────────────┴──────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 기술 스택

#### Frontend
- **Framework**: Next.js 14+ (App Router)
- **UI Library**: React 18+
- **Styling**: Tailwind CSS + Radix UI
- **State Management**: Zustand + React Query
- **Editor**: Lexical or TipTap
- **Real-time**: Socket.io-client
- **Build Tool**: Vite/Turbopack

#### Backend
- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: NestJS or Express + tRPC
- **API**: REST + GraphQL subscriptions
- **WebSocket**: Socket.io
- **Queue**: Bull (Redis-based)
- **ORM**: Prisma

#### Infrastructure
- **Cloud**: AWS (primary) or GCP
- **Container**: Docker + Kubernetes
- **CI/CD**: GitHub Actions
- **Monitoring**: Datadog or New Relic
- **CDN**: CloudFront

#### AI & Data
- **AI Provider**: Anthropic Claude API
  - Claude-3.5-Sonnet (복잡한 분석)
  - Claude-3.5-Haiku (빠른 제안)
- **Database**: PostgreSQL 15+
- **Cache**: Redis 7+
- **Search**: Elasticsearch (optional)
- **File Storage**: AWS S3

### 3.3 보안 고려사항
- **인증**: JWT + OAuth2 (Google, GitHub)
- **암호화**: TLS 1.3, AES-256 for data at rest
- **파일 검증**: Virus scanning, file type validation
- **Rate Limiting**: API 및 AI 호출 제한
- **GDPR/Privacy**: 데이터 삭제, 익명화 지원

---

## 4. 개발 단계 및 일정

### Phase 0: Smart Import MVP (2주) - 최우선

#### Week -2: Import Engine Core
- [ ] Claude API 통합 및 프롬프트 엔지니어링
- [ ] 파일 파서 개발 (Word, TXT)
- [ ] 기본 원고 분석 알고리즘
- [ ] S3 파일 업로드 시스템

#### Week -1: Import UI & Integration
- [ ] Import Wizard UI 구현
- [ ] 실시간 진행 상황 WebSocket
- [ ] 분석 결과 리뷰 화면
- [ ] 에러 처리 및 부분 성공 로직

**Deliverables**: 
- Word/TXT 파일 업로드 및 분석
- 캐릭터, 챕터, 타임라인 기본 추출
- 90% 이상 import 성공률

### Phase 1: Core Editor & UI (4주)

#### Week 1-2: 기본 레이아웃
- [ ] 메인 레이아웃 구조 (Header, Sidebar, Editor, Status Bar)
- [ ] 카드 시스템 구현 (확장/축소)
- [ ] 반응형 디자인
- [ ] 다크 모드 지원

#### Week 3-4: 에디터 기능
- [ ] Rich text 에디터 통합
- [ ] Ghost Text 기본 구현
- [ ] 자동 저장 및 버전 관리
- [ ] Import된 데이터 연동

**Deliverables**:
- 기본 글쓰기 환경 완성
- Import된 프로젝트로 즉시 작업 가능

### Phase 2: AI Integration (4주)

#### Week 5-6: AI Chat Assistant
- [ ] Claude API 고급 통합
- [ ] 컨텍스트 관리 시스템
- [ ] AI 응답 캐싱 및 최적화
- [ ] 다양한 AI 모드 구현

#### Week 7-8: 고급 기능
- [ ] 실시간 협업 기능
- [ ] 타임라인 시각화
- [ ] 하단 패널 (Problems, Output, Timeline)
- [ ] 퍼블리싱 통합

**Deliverables**:
- 완전한 AI 통합 글쓰기 경험
- 실시간 협업 가능

### Phase 3: 최적화 및 출시 (4주)

#### Week 9-10: 성능 최적화
- [ ] 대용량 파일 처리 최적화
- [ ] AI 응답 속도 개선
- [ ] 프론트엔드 번들 최적화
- [ ] 서버 사이드 캐싱

#### Week 11-12: 출시 준비
- [ ] 베타 테스트 및 버그 수정
- [ ] 문서화 및 튜토리얼
- [ ] 마케팅 자료 준비
- [ ] 프로덕션 인프라 구축

**Deliverables**:
- Production-ready 애플리케이션
- 완전한 문서화

---

## 5. 팀 구성 및 역할

### 5.1 핵심 팀 (8명)

#### 기술 팀 (6명)
1. **Tech Lead/Architect** (1명)
   - 전체 아키텍처 설계 및 기술 결정
   - 팀 리드 및 코드 리뷰
   - 인프라 및 DevOps

2. **Frontend Developers** (2명)
   - Senior: 에디터 및 복잡한 UI 컴포넌트
   - Mid: 카드 시스템 및 일반 UI

3. **Backend Developers** (2명)
   - Senior: AI 통합 및 Import 시스템
   - Mid: API 개발 및 데이터베이스

4. **AI/ML Engineer** (1명)
   - Claude API 최적화
   - 프롬프트 엔지니어링
   - AI 비용 최적화

#### 디자인 팀 (1명)
5. **UI/UX Designer** (1명)
   - 사용자 경험 설계
   - 디자인 시스템 구축
   - 프로토타이핑

#### QA 팀 (1명)
6. **QA Engineer** (1명)
   - 테스트 자동화
   - 버그 관리
   - 성능 테스트

### 5.2 확장 팀 (Phase 2 이후)
- Product Manager (1명)
- DevOps Engineer (1명)
- Technical Writer (1명)

---

## 6. 주요 기술적 도전과제 및 해결방안

### 6.1 대용량 파일 처리
**문제**: 100MB 이상의 원고 파일 처리
**해결**:
- 청크 단위 스트리밍 파싱
- Web Workers를 활용한 클라이언트 사이드 처리
- 프로그레시브 업로드 및 분석

### 6.2 AI 비용 최적화
**문제**: Claude API 호출 비용 관리
**해결**:
- 지능적 캐싱 시스템
- 사용자별 호출 제한
- Haiku 모델 우선 사용, 필요시만 Sonnet

### 6.3 실시간 협업
**문제**: 동시 편집 시 충돌 관리
**해결**:
- CRDT (Conflict-free Replicated Data Type) 구현
- Operational Transformation
- WebSocket 기반 실시간 동기화

### 6.4 오프라인 지원
**문제**: 인터넷 연결 없이도 작업 가능
**해결**:
- Service Worker 및 IndexedDB 활용
- 로컬 우선 아키텍처
- 자동 동기화 큐

---

## 7. 위험 관리

### 7.1 기술적 위험
| 위험 | 영향도 | 대응 방안 |
|------|--------|-----------|
| AI API 장애 | 높음 | 폴백 모드, 로컬 캐시 활용 |
| 대용량 파일 처리 실패 | 중간 | 청크 처리, 부분 성공 허용 |
| 보안 취약점 | 높음 | 정기 보안 감사, 침투 테스트 |
| 성능 저하 | 중간 | 프로파일링, 점진적 최적화 |

### 7.2 사업적 위험
| 위험 | 영향도 | 대응 방안 |
|------|--------|-----------|
| 경쟁사 유사 기능 출시 | 높음 | 빠른 시장 진입, 특허 출원 |
| 사용자 획득 실패 | 높음 | 프리미엄 기능 무료 체험 |
| AI 비용 초과 | 중간 | 사용량 기반 요금제 |

---

## 8. 예산 고려사항

### 8.1 개발 비용 (12주)
- 인건비: $150,000 (팀 8명 × 3개월)
- 인프라: $15,000
- AI API: $20,000
- 도구 및 라이선스: $5,000
- **총 개발 비용**: $190,000

### 8.2 월간 운영 비용
- 인프라: $2,000
- AI API: $3,000
- 모니터링 및 도구: $500
- **총 월간 비용**: $5,500

---

## 9. 성공 지표

### 9.1 기술적 지표
- Import 성공률: > 95%
- 평균 Import 시간: < 3분 (100페이지 기준)
- API 응답 시간: < 200ms
- 에디터 지연: < 50ms
- 가동 시간: > 99.9%

### 9.2 비즈니스 지표
- 가입 전환율: > 30%
- 유료 전환율: > 15%
- 월간 활성 사용자: > 500명 (6개월)
- NPS 점수: > 50

### 9.3 사용자 경험 지표
- Import → 첫 글쓰기: < 5분
- 일일 활성 사용 시간: > 45분
- 기능 채택률: > 60%

---

## 10. 다음 단계

### 10.1 즉시 실행 사항 (Week 1)
1. 팀 구성 및 온보딩
2. 개발 환경 설정
3. Claude API 계정 설정 및 테스트
4. 프로토타입 개발 시작

### 10.2 주요 의사결정 필요 사항
1. 정확한 기술 스택 최종 결정
2. 클라우드 제공업체 선택
3. CI/CD 파이프라인 구축
4. 보안 정책 수립

### 10.3 장기 로드맵 (Post-MVP)
- 모바일 앱 개발
- 플러그인 생태계
- 출판사 파트너십
- 국제화 및 현지화

---

## 11. 결론

SonnetryAI는 작가들의 가장 큰 pain point인 도구 전환의 부담을 Smart Import로 해결하는 혁신적인 제품입니다. 12주의 집중 개발을 통해 MVP를 출시하고, 빠르게 시장에 진입하여 First-mover advantage를 확보할 수 있습니다.

핵심 성공 요인:
1. **Smart Import의 완성도**: 첫인상이 전부
2. **뛰어난 사용자 경험**: 작가 친화적 UI/UX
3. **AI 통합의 자연스러움**: 방해가 아닌 도움
4. **빠른 실행**: 경쟁사보다 먼저 시장 선점

**"모든 작가의 기존 작업을 존중하고, 더 나은 미래로 안내합니다."**

---

*작성일: 2025년 1월 21일*
*작성자: SonnetryAI 개발팀*