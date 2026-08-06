# 핵심화면 명세서 1: 통합 랜딩 및 인증 페이지

**화면 ID**: SCREEN-001  
**화면명**: Landing & Authentication Page  
**URL**: `/` (root)  
**우선순위**: P0 (MVP 필수)

## 1. 화면 개요

### 1.1 목적
- 서비스의 핵심 가치를 30초 내에 전달
- 즉각적인 회원가입/로그인 유도
- Smart Import의 혁신성을 시각적으로 어필

### 1.2 핵심 메시지
**"당신의 원고, 5분 만에 AI 작업실로"**

## 2. 화면 구성 (Desktop)

```
┌─────────────────────────────────────────────────────────────┐
│                         Header (80px)                        │
│  [SonnetryAI Logo]              [EN|KO] [Docs] [Pricing] [Blog]│
├─────────────────────────────────────┴───────────────────────┤
│                                                              │
│  Left Section (60%)              │  Right Section (40%)      │
│                                  │                           │
│  [Marketing Content]             │  [Auth Card]             │
│  - Hero Text                     │  - Login Tab (default)    │
│  - Value Props                   │  - Signup Tab             │
│  - Demo Animation               │  - Social Login           │
│  - Testimonials                  │                           │
│                                  │                           │
└──────────────────────────────────┴──────────────────────────┘
```

## 3. 상세 기능 명세

### 3.1 왼쪽 영역: 마케팅 콘텐츠

#### Hero Section
```jsx
<h1>당신의 이야기에 날개를 달아드립니다</h1>
<h2>5분 만에 Word 파일이 완벽한 AI 글쓰기 환경으로 변신합니다</h2>
<button>무료로 시작하기 →</button>
```

#### Value Propositions (아이콘 + 설명)
1. **Smart Import** 
   - 아이콘: 📥 → ✨ → 📚
   - "기존 원고를 AI가 분석하여 캐릭터, 챕터, 타임라인 자동 정리"

2. **Ghost Text**
   - 아이콘: ⌨️ → 👻 → ✅
   - "막힐 때마다 AI가 다음 문장을 제안, Tab 키로 즉시 채택"

3. **저작권 안전**
   - 아이콘: 🔒 → 📝 → ⚖️
   - "AI 생성 부분을 명확히 구분하여 법적 분쟁 예방"

#### Demo Animation (10초 루프)
```
1. Word 파일 드래그 → 
2. 분석 프로그레스 바 → 
3. 정리된 프로젝트 화면 전환
```

### 3.2 오른쪽 영역: 인증 카드

#### Component Structure
```typescript
interface AuthCard {
  tabs: {
    login: LoginForm;
    signup: SignupForm;
  };
  socialLogin: {
    providers: ['google'];
    position: 'bottom';
  };
  legalNotice: string;
  language: 'en' | 'ko';
}
```

#### Login Form
```jsx
<form method="post" action="/auth/login">
  <input 
    type="email" 
    name="email" 
    placeholder="이메일"
    required
  />
  <input 
    type="password" 
    name="password" 
    placeholder="비밀번호"
    required
  />
  <button type="submit">로그인</button>
  <a href="/forgot-password">비밀번호를 잊으셨나요?</a>
</form>
```

#### Signup Form
```jsx
<form method="post" action="/auth/signup">
  <input 
    type="email" 
    name="email" 
    placeholder="이메일"
    required
  />
  <input 
    type="password" 
    name="password" 
    placeholder="비밀번호 (8자 이상)"
    pattern=".{8,}"
    required
  />
  <input 
    type="password" 
    name="passwordConfirm" 
    placeholder="비밀번호 확인"
    required
  />
  <button type="submit">무료로 시작하기</button>
</form>
```

## 4. 기술 구현 사항

### 4.1 Frontend (React/Remix)
```typescript
// app/routes/_index.tsx
export default function LandingPage() {
  const actionData = useActionData<typeof action>();
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  
  return (
    <div className="grid grid-cols-5 min-h-screen">
      <div className="col-span-3">
        <MarketingContent />
      </div>
      <div className="col-span-2 flex items-center justify-center">
        <AuthCard 
          activeTab={activeTab}
          onTabChange={setActiveTab}
          error={actionData?.error}
        />
      </div>
    </div>
  );
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');
  
  if (intent === 'login') {
    // Supabase login logic
  } else if (intent === 'signup') {
    // Supabase signup logic
  }
  
  return redirect('/dashboard');
}
```

### 4.2 Backend (Supabase)
```typescript
// Authentication flow
const { data, error } = await supabase.auth.signUp({
  email: email,
  password: password,
  options: {
    data: {
      created_via: 'landing_page',
      referrer: request.headers.get('referer')
    }
  }
});

// After signup trigger
CREATE OR REPLACE FUNCTION handle_new_user() 
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  
  -- Create welcome project
  INSERT INTO public.projects (user_id, title, is_sample)
  VALUES (new.id, '환영합니다! (샘플 프로젝트)', true);
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 4.3 UI/UX Requirements

#### i18n Support
```typescript
// app/i18n/translations.ts
export const translations = {
  en: {
    hero: {
      title: "Give Your Story Wings",
      subtitle: "Transform your Word file into a perfect AI writing environment in 5 minutes",
      cta: "Start Free →"
    },
    auth: {
      login: "Log In",
      signup: "Sign Up",
      email: "Email",
      password: "Password",
      forgotPassword: "Forgot password?",
      startFree: "Start Free",
      continueWithGoogle: "Continue with Google"
    }
  },
  ko: {
    hero: {
      title: "당신의 이야기에 날개를 달아드립니다",
      subtitle: "5분 만에 Word 파일이 완벽한 AI 글쓰기 환경으로 변신합니다",
      cta: "무료로 시작하기 →"
    },
    auth: {
      login: "로그인",
      signup: "회원가입",
      email: "이메일",
      password: "비밀번호",
      forgotPassword: "비밀번호를 잊으셨나요?",
      startFree: "무료로 시작하기",
      continueWithGoogle: "Google로 계속하기"
    }
  }
};
```

#### Animations
- Hero text: Fade in on load (0.5s)
- Value props: Stagger animation (0.2s delay each)
- Demo: Smooth transitions between states
- Auth card: Tab switch animation (0.3s)

#### Responsive Behavior
- **Mobile (<768px)**: Stack layout, auth card below
- **Tablet (768-1200px)**: 50/50 split
- **Desktop (>1200px)**: 60/40 split

#### Error States
```typescript
interface ErrorMessages {
  'auth/invalid-email': '올바른 이메일 형식이 아닙니다';
  'auth/user-not-found': '등록되지 않은 이메일입니다';
  'auth/wrong-password': '비밀번호가 일치하지 않습니다';
  'auth/email-already-in-use': '이미 가입된 이메일입니다';
  'auth/weak-password': '비밀번호는 8자 이상이어야 합니다';
}
```

## 5. 마케팅 요구사항

### 5.1 A/B Testing Points
1. Hero headline variations
2. CTA button text ("무료로 시작하기" vs "지금 시작하기")
3. Social proof placement
4. Demo video vs animation

### 5.2 Analytics Events
```typescript
// Track with Google Analytics 4
trackEvent('landing_page_view');
trackEvent('demo_animation_play');
trackEvent('auth_tab_switch', { tab: 'signup' });
trackEvent('signup_attempt');
trackEvent('signup_success');
trackEvent('social_login_click', { provider: 'google' });
```

### 5.3 SEO Metadata
```html
<title>SonnetryAI - AI 기반 통합 글쓰기 환경 | 5분 만에 시작하는 스마트 창작</title>
<meta name="description" content="Word 파일을 5분 만에 완벽한 AI 글쓰기 환경으로. 웹소설 작가를 위한 최고의 창작 도구.">
<meta property="og:image" content="/og-image.png">
```

## 6. 성능 요구사항

### 6.1 Loading Performance
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s
- Largest Contentful Paint: < 2.5s

### 6.2 Optimization
- Lazy load demo animation
- Preload critical fonts
- Optimize images (WebP format)
- Code split auth components

## 7. 개발 체크리스트

### Frontend Developer
- [ ] Responsive layout implementation
- [ ] Animation sequences
- [ ] Form validation (client-side)
- [ ] Error state handling
- [ ] Social login integration

### Backend Developer
- [ ] Supabase auth setup
- [ ] User profile creation trigger
- [ ] Rate limiting for auth endpoints
- [ ] Session management

### Designer
- [ ] Final mockups for all breakpoints
- [ ] Animation storyboards
- [ ] Error state designs
- [ ] Loading states
- [ ] Social login button styles

### QA Engineer
- [ ] Cross-browser testing
- [ ] Mobile responsiveness
- [ ] Form validation testing
- [ ] Error message verification
- [ ] Analytics event firing

### Marketing
- [ ] Copy finalization
- [ ] A/B test setup
- [ ] Analytics implementation
- [ ] SEO optimization
- [ ] Social proof content