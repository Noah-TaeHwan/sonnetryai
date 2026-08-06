# SonnetryAI 핵심 화면 설계 문서
*기획자, 디자이너, 프론트엔드 개발자를 위한 UI/UX 가이드*

---

## 1. 전체 레이아웃 구조

### 1.1 메인 레이아웃 그리드
```
┌─ Header Bar (48px) ──────────────────────────────────────────────────┐
│ Logo | File | Edit | View | Project | AI | Help    [User] [Settings] │
├─ Left Sidebar ─────┬─ Editor Area ──────────┬─ Right Sidebar ────────┤
│                    │                        │                        │
│ Card 1: Writing    │                        │ AI Chat Assistant      │
│ ────────────────   │   Main Editor          │ ──────────────────    │
│                    │                        │                        │
│ Card 2: Story      │   (Ghost Text,         │ • Conversation View   │
│ Elements           │    Rich Formatting,    │ • Context Display     │
│ ────────────────   │    Distraction-free)   │ • Suggestions Panel   │
│                    │                        │                        │
│ Card 3: Planning   │                        │                        │
│ ────────────────   │                        │                        │
│                    │                        │                        │
│ Card 4: Research   │                        │                        │
│                    │                        │                        │
├────────────────────┴────────────────────────┴────────────────────────┤
│ Bottom Panel (Terminal Area) - 200px default, resizable              │
│ [Problems] [Output] [Timeline] [Word Count] [Publishing]              │
├───────────────────────────────────────────────────────────────────────┤
│ Status Bar (24px): Chapter 3 • 1,234 words • Traditional Mode • ⚡   │
└───────────────────────────────────────────────────────────────────────┘
```

### 1.2 반응형 동작
- **1920px+**: 모든 사이드바 확장
- **1440px-1920px**: 좌측 사이드바 압축, 우측 정상
- **1200px-1440px**: 양쪽 사이드바 아이콘 모드
- **768px-1200px**: 우측 사이드바 숨김, 좌측 오버레이
- **<768px**: 모바일 뷰 (별도 설계)

---

## 2. 좌측 사이드바 - 카드 시스템

### 2.1 카드 너비 상태
- **Expanded**: 280px (상세 정보)
- **Compressed**: 200px (핵심 정보)
- **Collapsed**: 56px (아이콘만)

### 2.2 Writing 카드 (기본 확장)

#### Expanded 상태 (280px)
```
┌─ 📝 Writing ─────────────────── ⚡ ≡ ┐
│                                      │
│ Current Document                     │
│ ┌──────────────────────────────────┐ │
│ │ Chapter 3: The Journey           │ │
│ │ ▓▓▓▓▓▓▓▓░░░░░░ 1,234/2,000     │ │
│ │ Last saved: 2 min ago           │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Recent Documents                     │
│ • Chapter 2: Meeting              ✓ │
│ • Chapter 1: Beginning            ✓ │
│ • Outline                         ○ │
│                                      │
│ Quick Actions                        │
│ [+ New Chapter] [📊 Stats] [🎯 Goal] │
└──────────────────────────────────────┘
```

#### Collapsed 상태 (56px)
```
┌───┐
│ 📝│ → Hover tooltip: "Chapter 3 • 1,234 words"
├───┤
│ 3 │ → 활성 문서 수
└───┘
```

### 2.3 Story Elements 카드

#### Expanded 상태 (캐릭터 언급시 자동 확장)
```
┌─ 🎭 Story Elements ──────────── ⚡ ≡ ┐
│                                      │
│ [Characters] [Locations] [Items]     │
│                                      │
│ Main Characters                      │
│ ┌──────────────────────────────────┐ │
│ │ 👤 Elena (주인공)                │ │
│ │   • 나이: 28세                   │ │
│ │   • 직업: 마법사                 │ │
│ │   • 최근: Chapter 3, 2분 전     │ │
│ ├──────────────────────────────────┤ │
│ │ 👤 Marcus (조력자)               │ │
│ │   • 관계: Elena의 멘토          │ │
│ │   • 최근: Chapter 2             │ │
│ └──────────────────────────────────┘ │
│                                      │
│ [+ Add Character] [🔗 Relations]     │
└──────────────────────────────────────┘
```

### 2.4 컨텍스트 인식 자동 확장
```typescript
// 캐릭터명 입력시 자동 확장 예시
onTextInput("Elena") → Story Elements 카드 자동 확장
onTextInput("도서관") → Story Elements > Locations 탭 활성화
onPlotKeyword("클라이맥스") → Planning 카드 자동 확장
```

---

## 3. 우측 사이드바 - AI Chat Assistant

### 3.1 기본 구조 (300px)
```
┌─ 🤖 AI Assistant ─────────────── − ┐
│                                     │
│ Context: Chapter 3, Elena's journey │
│ Mode: Writing Assistant             │
│ ─────────────────────────────────── │
│                                     │
│ 💭 How can I help with your story? │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ I need help describing Elena's  │ │
│ │ first encounter with the ancient│ │
│ │ library. Make it mysterious.    │ │
│ └─────────────────────────────────┘ │
│                                     │
│ 🤖 Here's a suggestion for Elena's │
│ encounter:                          │
│                                     │
│ "The library doors groaned open,    │
│ revealing corridors that seemed to  │
│ breathe with ancient knowledge..."  │
│                                     │
│ [Apply] [Modify] [Regenerate]       │
│                                     │
│ ─────────────────────────────────── │
│                                     │
│ [💬 Chat] [💡 Ideas] [🔍 Research]  │
│                                     │
│ Type your question...               │
│ ┌─────────────────────────────────┐ │
│ │                                 │ │
│ └─────────────────────────────────┘ │
│ [Enter to send] [⚡ Quick Actions]  │
└─────────────────────────────────────┘
```

### 3.2 AI Assistant 모드

#### Writing Mode (기본)
- Ghost Text 제안의 상세 설명
- 문체 개선 제안
- 캐릭터 일관성 체크

#### Research Mode
- 웹 검색 결과 표시
- 팩트 체킹
- 참고 자료 링크

#### Planning Mode
- 플롯 구조 분석
- 스토리 아크 제안
- 씬 연결 추천

### 3.3 컨텍스트 표시
```
┌─ Current Context ───────────────────┐
│ 📄 Document: Chapter 3              │
│ 👥 Characters: Elena, Marcus        │
│ 📍 Location: Ancient Library        │
│ 🎭 Scene Type: Discovery           │
│ 📊 Pace: Building tension          │
└─────────────────────────────────────┘
```

---

## 4. 하단 패널 (Terminal Area)

### 4.1 탭 구조
```
┌─ Problems ─┬─ Output ─┬─ Timeline ─┬─ Word Count ─┬─ Publishing ─┐
│            │          │ ● ────────── │              │              │
│ ⚠️ 3 Issues │          │   Chapter 1   │ Today: 1,234 │ Ready: 2    │
│            │          │ ● ────────── │ Goal: 2,000  │ Draft: 5    │
│ • Inconsist│ AI: Gene │   Chapter 2   │ Pace: Good   │             │
│   ent char │ rated 3  │ ● ──────○─── │              │ [Publish]   │
│   acter age│ suggesti │   Chapter 3   │ ▓▓▓▓▓▓░░░░  │             │
│            │ ons      │              │  62% done    │             │
└────────────┴──────────┴──────────────┴──────────────┴─────────────┘
```

### 4.2 각 탭 상세

#### Problems 탭
- 일관성 오류 (캐릭터, 시간선, 설정)
- 문법/맞춤법 이슈
- 스타일 가이드 위반

#### Output 탭
- AI 작업 로그
- 시스템 메시지
- 디버그 정보

#### Timeline 탭 (시각적)
```
Chapter 1 ●━━━━━━━━━━━━━━● Day 1-3
Chapter 2 ●━━━━━━━━━━━━━━● Day 3-5  
Chapter 3 ●━━━━━━━○------● Day 5-7 (진행중)
          └─ 현재 위치
```

#### Word Count 탭
```
┌─ Today's Progress ─────────────────┐
│ Words: 1,234 / 2,000 📈           │
│ Time: 1h 23m                      │
│ WPM: 18.7                         │
│ ──────────────────────────────    │
│ Weekly: ▓▓▓▓▓▓▓░░░ 8,456/10,000 │
│ Monthly: ▓▓▓▓░░░░░░ 24.5K/50K   │
└────────────────────────────────────┘
```

#### Publishing 탭
- 플랫폼별 발행 상태
- 스케줄 관리
- 독자 피드백 요약

---

## 5. Status Bar 상세

### 5.1 구성 요소 (왼쪽부터)
```
[📄 Chapter 3] [📝 1,234 words] [⏱️ 23m] [🎭 Traditional] [🔤 English] [⚡ AI: Active] [☁️ Saved]
```

### 5.2 인터랙티브 요소
- **클릭 가능**: 각 요소 클릭시 관련 설정/정보 표시
- **호버 툴팁**: 상세 정보 표시
- **우클릭 메뉴**: 빠른 설정 변경

---

## 6. 주요 인터랙션 흐름

### 6.1 글쓰기 중 캐릭터 참조
```
1. 에디터에 "Elena" 입력
2. Story Elements 카드 자동 확장 (200ms 딜레이)
3. Elena 프로필 하이라이트
4. AI Assistant에 관련 컨텍스트 표시
5. Ghost Text가 Elena의 말투 반영
```

### 6.2 AI 제안 적용
```
1. Ghost Text 표시 (회색 텍스트)
2. Tab 키로 수락 또는 Esc로 거절
3. 수락시 AI Chat에 상세 옵션 표시
4. "Modify" 클릭시 변형 옵션 제공
```

### 6.3 리서치 모드 전환
```
1. 특정 키워드 선택 (예: "ancient library")
2. Cmd+R 또는 우클릭 → "Research"
3. Research 카드 확장
4. AI Assistant가 Research Mode로 전환
5. 하단 Output 탭에 검색 결과 표시
```

---

## 7. 디자인 시스템

### 7.1 색상 팔레트
```
Primary: #6366F1 (Indigo - AI 요소)
Secondary: #8B5CF6 (Purple - 창작 요소)
Success: #10B981 (Green - 완료/달성)
Warning: #F59E0B (Amber - 주의)
Error: #EF4444 (Red - 오류)

Background:
- Main: #FFFFFF (Light) / #0F172A (Dark)
- Sidebar: #F8FAFC (Light) / #1E293B (Dark)
- Card: #FFFFFF (Light) / #334155 (Dark)

Text:
- Primary: #1E293B (Light) / #F1F5F9 (Dark)
- Secondary: #64748B (Light) / #94A3B8 (Dark)
- Ghost: #CBD5E1 (Light) / #475569 (Dark)
```

### 7.2 타이포그래피
```
Editor: "iA Writer Mono", "Courier New", monospace
UI: "Inter", -apple-system, sans-serif
Headings: "Crimson Text", "Georgia", serif

크기:
- Editor: 16px (조절 가능)
- UI Body: 14px
- UI Small: 12px
- Card Headers: 16px (bold)
```

### 7.3 그림자 및 간격
```
카드 그림자: 0 1px 3px rgba(0,0,0,0.1)
호버 그림자: 0 4px 6px rgba(0,0,0,0.1)
포커스 아웃라인: 2px solid #6366F1

간격:
- 카드 간: 16px
- 카드 내부 패딩: 16px
- 섹션 간: 24px
- 요소 간: 8px
```

---

## 8. 개발 우선순위

### Phase 1 (MVP)
1. 기본 레이아웃 구조
2. 4개 카드 시스템 (확장/축소)
3. 기본 에디터 + Ghost Text
4. 우측 AI Chat (기본 대화)
5. Status Bar

### Phase 2
1. 컨텍스트 인식 자동 확장
2. AI 모드 전환
3. 하단 패널 전체 구현
4. 다크 모드

### Phase 3
1. 고급 인터랙션
2. 애니메이션 및 트랜지션
3. 커스터마이징 옵션
4. 성능 최적화

---

*이 문서는 지속적으로 업데이트되며, 구현 과정에서 사용자 피드백을 반영하여 개선됩니다.*