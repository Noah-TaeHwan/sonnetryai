# 🚀 SonnetryAI

<div align="center">

[![React](https://img.shields.io/badge/React-19.1.0-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue.svg)](https://www.typescriptlang.org/)
[![React Router](https://img.shields.io/badge/React_Router-v7-green.svg)](https://reactrouter.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Enabled-orange.svg)](https://supabase.com/)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**글로벌 창작자를 위한 AI 기반 글쓰기 플랫폼**

[🌐 라이브 데모](https://sonnetryai.com) | [📖 문서](docs/README.md) | [🐛 버그 신고](https://github.com/sonnetryai/issues) | [✨ 기능 요청](https://github.com/sonnetryai/issues)

</div>

---

## 🌟 개요

SonnetryAI는 콘텐츠 창작자의 작업 방식을 혁신하는 정교한 AI 기반 글쓰기 도우미입니다. 최첨단 기술과 엔터프라이즈급 아키텍처로 구축되어, 한국어/영어 다국어 지원, 실시간 협업, 고급 저작권 추적 기능과 함께 지능형 글쓰기 지원을 제공합니다.

### 🎯 주요 특징

- **🤖 고급 AI 통합** - 컨텍스트 인식 Ghost Text 예측 기능을 갖춘 Claude 기반
- **🌐 진정한 다국어 지원** - 문화적 적응을 포함한 프로덕션 준비 한국어/영어 지원
- **📊 저작권 인텔리전스** - 인간 작성 vs AI 생성 콘텐츠를 추적하는 업계 최초 기능
- **⚡ 엔터프라이즈 성능** - 가상화, 캐싱, SSR로 최적화
- **🔒 보안 우선** - OAuth, RLS, 포괄적 보안 레이어를 갖춘 GDPR 준수

## ✨ 기능

### 🎨 핵심 글쓰기 기능

#### Ghost Text 엔진
작성 스타일을 학습하고 컨텍스트에 적응하는 지능형 텍스트 예측. 다국어 엔진은 한국어와 영어 모두에서 문화적으로 인식된 제안을 제공합니다.

```typescript
// 실시간, 컨텍스트 인식 텍스트 예측
const suggestion = await ghostTextEngine.predict(context);
```

#### 저작권 인텔리전스™
콘텐츠의 출처를 추적하고 시각화하여 인간이 작성한 텍스트와 AI가 생성한 텍스트를 상세한 분석과 함께 구분하는 혁신적인 기능.

#### 스마트 문서 가져오기
다양한 형식의 문서를 원활하게 가져오고 처리:
- 📄 DOCX (Microsoft Word)
- 📝 마크다운 파일
- 📃 일반 텍스트 문서
- 자동 구조 감지 및 서식 보존

#### 집중 모드
방해 없는 글쓰기 환경:
- ⏱️ 생산성 타이머 및 통계
- 📊 글쓰기 분석 및 인사이트
- 🎯 목표 추적 및 성과
- 📈 성능 지표

### 🚀 고급 기능

#### 실시간 협업
- WebSocket 기반 동기화
- CRDT를 통한 충돌 없는 편집
- 실시간 참여 표시기
- 변경 추적 및 버전 기록

#### AI 채팅 어시스턴트
- 컨텍스트 인식 대화
- 문서별 지원
- 다중 세션 메모리
- 대화 기록 내보내기

#### 내보내기 옵션
- 다양한 형식 지원 (DOCX, MD, TXT, PDF)
- 메타데이터 보존
- 서식 유지
- 일괄 내보내기 기능

## 🛠️ 기술 스택

### 프론트엔드
- **프레임워크**: React 19.1.0 with React Router v7
- **언어**: TypeScript 5.8.3
- **스타일링**: TailwindCSS v4 with Vite plugin
- **UI 컴포넌트**: Shadcn UI (Radix UI primitives)
- **상태 관리**: Zustand + Immer
- **애니메이션**: Framer Motion
- **가상화**: React Window

### 백엔드 및 인프라
- **데이터베이스**: Supabase (PostgreSQL + Realtime + Auth)
- **AI 통합**: Anthropic Claude API
- **인증**: Google OAuth를 포함한 Supabase Auth
- **결제**: Lemon Squeezy 통합
- **배포**: Edge Functions를 갖춘 Vercel
- **모니터링**: 커스텀 성능 모니터링

### 아키텍처 하이라이트
- **65개 이상의 서비스 모듈** - 명확한 관심사 분리를 통한 극도의 모듈화
- **다층 캐싱** - 지능형 캐싱 전략으로 최적화된 성능
- **SSR with Hydration** - 완벽한 하이드레이션 처리로 SEO 친화적
- **포괄적 테스팅** - 70개 이상의 자동화 스크립트를 갖춘 4개 테스트 스위트

## 🚀 시작하기

### 사전 요구사항

- Node.js 20+ 
- npm 10+ 또는 pnpm 8+
- Supabase CLI (로컬 개발용)
- Git

### 설치

1. **저장소 클론**
```bash
git clone https://github.com/yourusername/sonnetryai.git
cd sonnetryai
```

2. **의존성 설치**
```bash
npm install
```

3. **환경 변수 설정**
```bash
cp .env.example .env
# .env 파일을 설정에 맞게 편집
```

4. **데이터베이스 설정**
```bash
npm run db:setup
```

5. **개발 서버 시작**
```bash
npm run dev
```

애플리케이션은 `http://localhost:5173`에서 사용할 수 있습니다

### 환경 구성

다음 변수로 `.env` 파일 생성:

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# AI 서비스
ANTHROPIC_API_KEY=your_anthropic_api_key

# 인증
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# 결제 (Lemon Squeezy)
LEMONSQUEEZY_API_KEY=your_lemonsqueezy_key
LEMONSQUEEZY_WEBHOOK_SECRET=your_webhook_secret

# 선택적 기능
ENABLE_GHOST_TEXT=true
ENABLE_REAL_TIME_SYNC=true
```

## 📝 개발

### 프로젝트 구조

```
sonnetryai/
├── app/
│   ├── components/     # React 컴포넌트
│   │   ├── ui/         # 기본 UI 컴포넌트 (Shadcn)
│   │   ├── editor/     # 에디터 컴포넌트
│   │   └── ...         # 기능 컴포넌트
│   ├── lib/            # 비즈니스 로직 (65개 이상 서비스)
│   │   ├── ai/         # AI 통합 서비스
│   │   ├── auth/       # 인증 서비스
│   │   └── ...         # 도메인 서비스
│   ├── routes/         # React Router v7 라우트
│   ├── locales/        # i18n 번역
│   └── styles/         # 글로벌 스타일
├── supabase/           # 데이터베이스 마이그레이션
├── scripts/            # 자동화 스크립트
├── tests/              # 테스트 스위트
└── docs/               # 문서
```

### 주요 명령어

```bash
# 개발
npm run dev                 # 개발 서버 시작
npm run build               # 프로덕션 빌드
npm run typecheck           # 타입 체크

# 테스팅
npm run test                # 유닛 테스트 실행
npm run test:ai-chat        # AI 서비스 테스트
npm run test:e2e            # E2E 테스트 실행
npm run test:performance    # 성능 테스트
npm run test:all            # 모든 테스트 실행

# 데이터베이스
npm run db:setup            # 로컬 데이터베이스 설정
npm run db:verify           # 데이터베이스 검증
npm run migrate             # 마이그레이션 실행

# 코드 품질
npm run deps:audit          # 의존성 감사
npm run security:audit      # 보안 스캔
npm run i18n:validate       # 번역 검증

# 배포
npm run deploy:production   # 프로덕션 배포
npm run vercel:env          # Vercel 환경 설정
```

### 개발 워크플로우

1. **기능 브랜치 생성**
```bash
git checkout -b feature/your-feature
```

2. **변경사항 작성**
- TypeScript 모범 사례 따르기
- 기존 패턴과 컴포넌트 사용
- 새 기능에 대한 테스트 추가

3. **테스트 실행**
```bash
npm run test:all
npm run typecheck
```

4. **규칙적 커밋으로 커밋**
```bash
git commit -m "feat: 새 기능 추가"
```

5. **푸시 및 PR 생성**
```bash
git push origin feature/your-feature
```

## 🧪 테스팅

### 테스팅 전략

- **유닛 테스트** - 유틸리티와 훅을 위한 Vitest
- **통합 테스트** - API 라우트와 서비스
- **E2E 테스트** - 중요 사용자 흐름을 위한 Playwright
- **성능 테스트** - 커스텀 성능 벤치마크
- **AI 테스트** - 전용 AI 서비스 테스팅

### 테스트 실행

```bash
# 특정 테스트 스위트 실행
npm run test                    # 유닛 테스트
npm run test:ai-chat            # AI 서비스 테스트
npm run test:e2e                # End-to-end 테스트
npm run test:performance        # 성능 테스트

# 커버리지 리포트
npm run test:ai-chat:coverage   # AI 테스트 커버리지

# 인터랙티브 모드
npm run test:ui                 # Vitest UI
npm run test:e2e:ui             # Playwright UI
```

## 🚀 배포

### 프로덕션 배포

자동 CI/CD를 갖춘 Vercel 배포를 위해 구성됨:

```bash
# 프로덕션 빌드
npm run build

# Vercel 배포
npm run deploy:production

# 배포 검증
npm run monitoring:report
```

### Docker 배포

```bash
# Docker 이미지 빌드
docker build -t sonnetryai .

# 컨테이너 실행
docker run -p 3000:3000 sonnetryai
```

### 환경별 배포

```bash
npm run deploy:dev          # 개발 환경
npm run deploy:staging      # 스테이징 환경
npm run deploy:production   # 프로덕션 환경
```

## 🌐 국제화

SonnetryAI는 정교한 SSR 하이드레이션 처리를 갖춘 프로덕션 준비 다국어 지원을 제공합니다:

### 지원 언어
- 🇰🇷 한국어 (ko)
- 🇺🇸 영어 (en)

### 주요 기능
- SSR 안전 하이드레이션 패턴
- 번역을 넘어선 문화적 적응
- AI 언어 인식 응답
- 자동 언어 감지

### 번역 추가

```bash
# 기존 번역 검증
npm run i18n:validate

# 누락된 키 추가
npm run i18n:add-missing

# 번역 리포트 생성
npm run i18n:analyze
```

## 📊 성능

### 최적화 전략

- **코드 분할** - 라우트 기반 자동 분할
- **가상화** - react-window를 통한 대용량 문서 처리
- **캐싱** - 다층 캐싱 전략
- **지연 로딩** - 무거운 컴포넌트를 위한 동적 가져오기
- **번들 최적화** - 수동 청크 구성

### 성능 모니터링

```bash
# 번들 크기 분석
npm run analyze

# 성능 테스팅
npm run test:performance

# Core Web Vitals 모니터링
npm run monitoring:report
```

## 🔒 보안

### 보안 기능

- **인증** - OAuth 제공자를 갖춘 Supabase Auth
- **인가** - Row Level Security (RLS)
- **데이터 보호** - GDPR 준수
- **보안 헤더** - 포괄적 HTTP 보안 헤더
- **입력 검증** - 서버 및 클라이언트 측 검증
- **API 속도 제한** - 요청 스로틀링 및 디바운싱

### 보안 감사

```bash
# 보안 취약점 스캔
npm run security:audit

# 의존성 감사
npm run deps:audit

# 라이선스 준수 확인
npm run license:check
```

## 🤝 기여하기

기여를 환영합니다! 자세한 내용은 [기여 가이드](CONTRIBUTING.md)를 참조하세요.

### 개발 가이드라인

1. **코드 스타일** - 기존 패턴과 규칙 따르기
2. **TypeScript** - 엄격한 타입 안전성 유지
3. **테스팅** - 새 기능에 대한 테스트 추가
4. **문서화** - API 변경에 대한 문서 업데이트
5. **커밋** - 규칙적 커밋 형식 사용

### 이슈 신고

버그를 발견하거나 제안사항이 있으신가요? 다음 내용과 함께 [이슈를 열어주세요](https://github.com/sonnetryai/issues):
- 명확한 설명
- 재현 단계
- 예상 동작
- 해당되는 경우 스크린샷

## 📜 라이선스

이 프로젝트는 MIT 라이선스 하에 라이선스가 부여됩니다 - 자세한 내용은 [LICENSE](LICENSE) 파일을 참조하세요.

## 🙏 감사의 말

- **Anthropic** - Claude API 및 AI 기능 제공
- **Supabase 팀** - 우수한 BaaS 플랫폼 제공
- **Radix UI** - 접근 가능한 컴포넌트 프리미티브 제공
- **React Router 팀** - 현대적인 라우팅 솔루션 제공
- **오픈 소스 커뮤니티** - 귀중한 기여

## 📞 지원

- 📧 이메일: support@sonnetryai.com
- 💬 Discord: [커뮤니티 참여](https://discord.gg/sonnetryai)
- 🐦 Twitter: [@sonnetryai](https://twitter.com/sonnetryai)
- 📖 문서: [docs.sonnetryai.com](https://docs.sonnetryai.com)

---

<div align="center">

**SonnetryAI 팀이 ❤️로 만들었습니다**

[웹사이트](https://sonnetryai.com) • [블로그](https://blog.sonnetryai.com) • [로드맵](https://roadmap.sonnetryai.com)

</div>