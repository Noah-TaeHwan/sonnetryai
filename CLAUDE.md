# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SonnetryAI is a sophisticated AI-powered writing assistant built with React Router v7, TypeScript, and Supabase. It features real-time collaborative writing with ghost text suggestions, production-ready Korean/English multilingual support with advanced SSR hydration handling, and comprehensive project management capabilities.

## Common Development Commands

### Core Development

```bash
npm run dev           # Start dev server at http://localhost:5173
npm run build         # Build for production
npm run start         # Run production server
npm run typecheck     # Generate route types and run TypeScript checking
```

### Testing

```bash
npm run test                    # Run unit tests with Vitest
npm run test:ai-chat            # Test AI chat service specifically
npm run test:performance        # Run performance tests
npm run test:e2e                # Run Playwright E2E tests
npm run test:all                # Run all test suites
npm run test:e2e:debug          # Debug E2E tests interactively
```

### Database & Supabase

```bash
npm run db:setup                # Start Supabase locally and reset DB
npm run db:verify               # Verify database setup
npm run supabase:setup          # Production Supabase setup
npm run supabase:validate       # Validate Supabase configuration
```

### Deployment & Environment

```bash
npm run env:validate            # Validate environment variables
npm run deploy:production       # Deploy to production
npm run vercel:env              # Setup Vercel environment variables
```

### Code Quality & Security

```bash
npm run deps:audit              # Audit dependencies
npm run security:audit          # Security vulnerability check
npm run i18n:validate           # Validate translations
npm run analyze                 # Analyze bundle size
```

## Architecture Overview

### Tech Stack

- **Framework**: React Router v7 with SSR enabled
- **UI Components**: Shadcn UI (wrapped Radix UI components)
- **Styling**: TailwindCSS v4 with Vite plugin
- **Database**: Supabase (PostgreSQL with real-time subscriptions)
- **AI Integration**: Anthropic Claude API
- **State Management**: Zustand with Immer
- **Internationalization**: i18next with React bindings (Korean/English with SSR hydration-safe implementation)
- **Testing**: Vitest (unit), Playwright (E2E)
- **Payments**: Lemon Squeezy integration

### Key Architectural Patterns

#### Route Structure

Routes follow React Router v7 conventions with automatic type generation:

- Route components receive `loaderData` and `actionData` as props
- Each route exports `loader`, `action`, `meta`, and `Component` functions
- Types are auto-generated in `.react-router/types/`
- Routes use direct object returns (no `json()` helper needed)

#### Data Layer Architecture

- **Supabase Integration**: Primary database with real-time sync capabilities
- **Local Storage**: Offline support via `LocalStorageManager`
- **Service Adapters**: `DataServiceAdapter` provides abstraction layer
- **Caching**: Multi-level caching with `ghost-text-cache` and `chat-memory-manager`

#### AI Services Architecture

- **Ghost Text Engine**: Multilingual predictive text with context awareness
- **Chat Service**: Advanced context management with memory optimization
- **Quality Manager**: Response quality scoring and improvement
- **Usage Tracking**: Token usage monitoring and limits enforcement

#### Component Organization

- **UI Components**: Located in `app/components/ui/` using Shadcn patterns
- **Editor Components**: Complex editor features in `app/components/editor/`
- **Feature Components**: Domain-specific components (import, subscription, auth)
- **Virtual Scrolling**: Performance optimization for large documents

### Critical Implementation Details

#### Authentication Flow

- Supabase Auth with Google OAuth support
- Protected routes via `AuthProvider` context
- Session management with refresh token rotation
- Role-based access control ready

#### Editor Features

- **Authorship Tracking**: Track human vs AI-generated content
- **Focus Mode**: Distraction-free writing with analytics
- **Smart Import**: Document processing from DOCX/TXT/MD
- **Export Options**: Multiple format support with metadata preservation
- **Real-time Collaboration**: WebSocket-based sync (when enabled)

#### Performance Optimizations

- **Code Splitting**: Vendor chunks and feature-based splitting configured
- **Lazy Loading**: Dynamic imports for heavy components
- **Virtual Scrolling**: For long documents and chat histories
- **Request Debouncing**: API call optimization
- **Memory Monitoring**: Automatic cleanup and resource management

#### Monitoring & Analytics

- **Performance Monitor**: Core Web Vitals tracking
- **Error Handling**: Graceful degradation with error boundaries
- **Usage Analytics**: AI token usage and feature usage tracking
- **A/B Testing Ready**: Infrastructure for feature experiments

## Development Guidelines

### TypeScript & React Router v7 Conventions

- Always use `Route.ComponentProps` type for route components
- Import router utilities from `react-router`, never from `@remix-run/*`
- Use absolute imports with `~/` prefix (maps to `app/`)
- Prefer interfaces for component props, types for unions/intersections

### UI Component Usage

- Always import from `@/components/ui/*`, never directly from `@radix-ui/*`
- Use Shadcn UI components as the primary UI library
- Apply Tailwind classes for styling, avoid inline styles
- Follow existing component patterns in the codebase

### State Management

- Use Zustand stores for global state (see `app/stores/`)
- Local component state with `useState` for UI-only state
- Context for cross-component communication within a feature
- Immer for immutable state updates in complex scenarios

### Custom Notification System

**Never use native `alert()` - use the custom notification system instead.**

#### Usage

```typescript
import { useNotification } from "~/lib/notification-context";

export default function MyComponent() {
  const { showSuccess, showError, showWarning, showInfo } = useNotification();

  const handleSave = async () => {
    try {
      await saveData();
      showSuccess(t("messages.saveSuccess"));
    } catch (error) {
      showError(t("messages.saveError"));
    }
  };
}
```

#### Available Methods

- `showSuccess(message, title?, options?)` - Green success modal with checkmark
- `showError(message, title?, options?)` - Red error modal (manual dismiss)
- `showWarning(message, title?, options?)` - Yellow warning modal
- `showInfo(message, title?, options?)` - Blue info modal

#### Configuration Options

- `autoClose`: boolean (default: true, false for errors)
- `autoCloseDelay`: number (default: 5000ms)
- `showCloseButton`: boolean (default: true)
- `onClose`: callback function

#### Best Practices

- Always use `t()` function for internationalized messages
- Use appropriate types: success for completions, error for failures
- Keep messages concise and actionable
- Provide sufficient context about what succeeded/failed

### 다국어 서비스 개발 가이드라인 (Multilingual Development Guidelines)

**중요**: 이 가이드라인은 실제 한국어/영어 다국어 서비스 구현 과정에서 발생한 문제들과 해결 경험을 바탕으로 작성되었습니다.

#### 🚨 주요 문제 분석 및 교훈 (Problem Analysis & Lessons Learned)

##### 1. 언어 전환 후 새로고침 시 되돌림 문제

**원인**:

- SSR/CSR 하이드레이션 불일치가 `suppressHydrationWarning`에 의해 숨겨짐
- React DOM 업데이트 실패 (i18n 시스템은 정상이지만 UI 미반영)
- 컴포넌트 리렌더링 누락

**해결책**:

- `suppressHydrationWarning` 완전 제거 → 실제 문제 노출
- `key={i18n.language}` 강제 리렌더링
- 언어 변경 이벤트 리스너 강화

##### 2. 접근성 에러 (NotificationModal 사례)

**원인**:

- DialogContent 사용 시 DialogTitle 누락으로 Radix UI 접근성 요구사항 위반
- 조건부 렌더링에서 필수 접근성 요소 누락

**해결책**:

- `sr-only` 클래스로 숨겨진 DialogTitle 항상 제공
- 번역된 기본 타이틀 시스템 구축

#### ⚡ SSR/CSR 하이드레이션 관리 (SSR/CSR Hydration Management)

##### ❌ 절대 금지 패턴

```typescript
// 🚨 위험: suppressHydrationWarning은 문제를 숨길 뿐
<h1 className="text-lg" suppressHydrationWarning={true}>
  {t('landing.title')}
</h1>
```

##### ✅ 올바른 패턴

```typescript
// 1. key를 사용한 강제 리렌더링
<div key={i18n.language} className="min-h-screen">
  <h1 className="text-lg">{t('landing.title')}</h1>
</div>

// 2. 언어 변경 이벤트 리스너 강화
const [renderKey, setRenderKey] = useState(0);

useEffect(() => {
  const handleLanguageChange = () => {
    setRenderKey(prev => prev + 1);
  };

  i18n.on('languageChanged', handleLanguageChange);
  return () => i18n.off('languageChanged', handleLanguageChange);
}, [i18n]);
```

#### 🔒 접근성 고려사항 (Accessibility Considerations)

##### Radix UI 컴포넌트 사용 시 필수 패턴

```typescript
// DialogContent에는 반드시 DialogTitle 필요
<DialogTitle
  className={title ? "visible-title-styles" : "sr-only"}
>
  {title || t(`common.notifications.${type}`) || type}
</DialogTitle>
```

##### 번역 키 구조 예시

```json
// ko/translation.json
{
  "common": {
    "notifications": {
      "success": "성공",
      "error": "오류",
      "warning": "경고",
      "info": "알림"
    }
  }
}
```

#### 🗂️ 번역 키 관리 베스트 프랙티스 (Translation Key Management)

##### 1. 체계적인 키 구조

```typescript
// 도메인별 구분
t("auth.login"); // 인증 관련
t("editor.save"); // 에디터 관련
t("common.cancel"); // 공통 요소
t("notifications.success"); // 알림 타입별
```

##### 2. 기본값 제공 패턴

```typescript
// Fallback chain 구성
const title =
  config.title ||
  t(`common.notifications.${config.type}`) ||
  config.type.charAt(0).toUpperCase() + config.type.slice(1);
```

#### 🎨 UI 컴포넌트 다국어 대응 패턴 (UI Component Internationalization)

##### 1. 조건부 렌더링 주의사항

```typescript
// ❌ 위험: title 없을 때 DialogTitle 누락
{config.title && <DialogTitle>{config.title}</DialogTitle>}

// ✅ 안전: 항상 DialogTitle 제공
<DialogTitle className={config.title ? "visible" : "sr-only"}>
  {config.title || t(`common.notifications.${config.type}`)}
</DialogTitle>
```

##### 2. 컴포넌트 강제 리마운트 패턴

```typescript
// 언어 변경 시 전체 컴포넌트 재생성
return (
  <div key={i18n.language}>
    {/* 모든 번역 요소가 새로 렌더링됨 */}
  </div>
);
```

#### 🛠️ 개발 워크플로우 (Development Workflow)

##### 새 기능 개발 시 체크리스트

1. **번역 키 설계**: 기능별/도메인별 체계적 구조
2. **접근성 검토**: Radix UI 컴포넌트 필수 요소 확인
3. **하이드레이션 테스트**: suppressHydrationWarning 사용 금지
4. **언어 전환 테스트**: 모든 상태에서 언어 전환 + 새로고침 테스트
5. **기본값 제공**: 번역 누락 시 fallback 시나리오 준비

##### 번역 파일 업데이트 방법

```bash
# 번역 검증 스크립트 실행
npm run i18n:validate

# 누락된 키 자동 추가
npm run i18n:add-missing

# 전체 번역 완성도 분석
npm run i18n:analyze
```

##### 테스팅 가이드라인

```typescript
// E2E 테스트에서 언어 전환 시나리오 포함
test("language switch persistence", async ({ page }) => {
  await page.goto("/");
  await page.click('[data-testid="language-selector"]');
  await page.click('[data-testid="language-en"]');
  await page.reload();

  // 언어가 유지되는지 확인
  await expect(page.locator("h1")).toContainText("Where Your Manuscript");
});
```

#### 🔧 디버깅 및 트러블슈팅 (Debugging & Troubleshooting)

##### 일반적인 문제와 해결법

**문제**: 언어 변경 후 일부 텍스트만 번역됨
**해결**: useTranslation hook에 언어 변경 이벤트 리스너 추가

**문제**: DialogContent 접근성 에러
**해결**: DialogTitle을 sr-only로 숨기지 말고 항상 제공

**문제**: 새로고침 시 언어 되돌림  
**해결**: key={i18n.language} 패턴과 강제 리렌더링 적용

##### 디버깅 도구 활용

```typescript
// i18n 상태 확인 로그
console.log("i18n.language:", i18n.language);
console.log("localStorage lng:", localStorage.getItem("i18nextLng"));
console.log("t() result:", t("some.key"));
```

**핵심 원칙**:

- suppressHydrationWarning 절대 사용 금지
- 모든 UI 요소에 접근성 고려
- 언어 변경 시 강제 리렌더링 패턴 적용
- 체계적인 번역 키 구조와 기본값 제공

### Testing Approach

- Unit tests for utilities and hooks in `__tests__` directories
- Integration tests for API routes and services
- E2E tests for critical user flows with Playwright
- Performance tests for memory and speed critical paths

### Environment Configuration

- Use `.env.example` as template for environment setup
- Validate environment with `npm run env:validate`
- Never commit sensitive keys; use Vercel/deployment platform secrets
- Feature flags via environment variables (ENABLE\_\* pattern)

### Deployment Considerations

- Production uses Vercel with automatic deployments
- Docker support for containerized deployments
- Database migrations via Supabase migrations system
- Bundle optimization with manual chunk configuration

## Korean Developer Instructions

프로젝트에는 한국어 지원이 포함되어 있으며, 특별한 지침이 CLAUDE.md 파일 하단에 한국어와 영어로 제공됩니다. 이 지침들은 TypeScript, React Router v7, 그리고 프로젝트 특정 규칙들에 대한 상세한 가이드라인을 포함합니다.

주요 규칙:

- 모든 React Router 관련 import는 `react-router-dom`에서 가져옴
- `useLoaderData`와 `useActionData` 훅 대신 props로 직접 데이터 받기
- Radix UI 직접 import 금지, 항상 Shadcn UI 래퍼 사용
- 함수형 프로그래밍과 선언적 코드 작성 지향

### 커스텀 알림 시스템 (한국어)

**네이티브 `alert()` 사용 금지 - 반드시 커스텀 알림 시스템 사용**

#### 사용법

```typescript
import { useNotification } from "~/lib/notification-context";

export default function MyComponent() {
  const { showSuccess, showError, showWarning, showInfo } = useNotification();

  const handleSave = async () => {
    try {
      await saveData();
      showSuccess(t("messages.saveSuccess"));
    } catch (error) {
      showError(t("messages.saveError"));
    }
  };
}
```

#### 사용 가능한 메서드

- `showSuccess(message, title?, options?)` - 체크마크가 있는 녹색 성공 모달
- `showError(message, title?, options?)` - 수동 닫기 방식의 빨간색 오류 모달
- `showWarning(message, title?, options?)` - 노란색 경고 모달
- `showInfo(message, title?, options?)` - 파란색 정보 모달

#### 설정 옵션

- `autoClose`: boolean (기본값: true, 오류의 경우 false)
- `autoCloseDelay`: number (기본값: 5000ms)
- `showCloseButton`: boolean (기본값: true)
- `onClose`: 콜백 함수

#### 모범 사례

- 다국어 메시지를 위해 항상 `t()` 함수 사용
- 적절한 타입 사용: 완료 시 success, 실패 시 error
- 간결하고 실행 가능한 메시지 작성
- 성공/실패에 대한 충분한 맥락 제공

### 🌍 다국어 개발 핵심 가이드 (한국어)

**경고**: `suppressHydrationWarning={true}` 절대 사용 금지! 문제를 숨기기만 합니다.

#### 필수 패턴들

##### 1. 언어 변경 시 강제 리렌더링

```typescript
// 컴포넌트 전체를 다시 마운트
<div key={i18n.language} className="main-container">
  <h1>{t('title')}</h1>
</div>
```

##### 2. 접근성을 위한 DialogTitle 항상 제공

```typescript
// title 없어도 sr-only로 제공
<DialogTitle className={title ? "block" : "sr-only"}>
  {title || t(`common.notifications.${type}`)}
</DialogTitle>
```

##### 3. 번역 키 체계적 관리

```json
{
  "common": {
    "notifications": {
      "success": "성공",
      "error": "오류"
    }
  },
  "auth": { "login": "로그인" },
  "editor": { "save": "저장" }
}
```

#### 새 기능 개발 시 체크리스트

1. ✅ 번역 키를 도메인별로 체계적 구조화
2. ✅ Radix UI 컴포넌트 접근성 요소 확인
3. ✅ suppressHydrationWarning 사용 금지
4. ✅ 언어 전환 + 새로고침 테스트 필수
5. ✅ 번역 누락 시 기본값 제공

#### 트러블슈팅

- **문제**: 새로고침 시 언어 되돌림 → **해결**: `key={i18n.language}` 패턴 적용
- **문제**: DialogContent 접근성 에러 → **해결**: DialogTitle을 sr-only로라도 항상 제공
- **문제**: 일부만 번역됨 → **해결**: 언어 변경 이벤트 리스너 추가

**핵심**: 다국어는 처음부터 고려해야 하며, 나중에 추가하기 어렵습니다!

## File Patterns to Note

- **Route Files**: `app/routes/*.tsx` - Page components with loaders/actions
- **Library Services**: `app/lib/*.ts` - Core business logic and services
- **UI Components**: `app/components/ui/*.tsx` - Reusable UI components
- **Scripts**: `scripts/*.ts` - Build, deployment, and utility scripts
- **Config Files**: Root-level configuration for tools and services
- **Supabase**: `supabase/` - Database migrations and configuration

** 너와 나의 대화는 한국어로 진행하자 **
** 한국어로 답변을 줘 **
** ALWAYS USE KOREAN PLEASE **
