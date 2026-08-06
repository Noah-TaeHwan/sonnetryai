# SonnetryAI MVP 좌측 사이드바 재설계
*KIRO 철학을 적용한 작가용 카드 시스템*

---

## 1. 핵심 설계 원칙

### 1.1 KIRO에서 배운 교훈
- **적을수록 좋다**: 정말 필요한 것만
- **컨텍스트가 왕**: 현재 작업에 맞는 카드만 확장
- **Progressive Disclosure**: 복잡한 기능은 숨기고 필요할 때만 노출
- **Clean & Focused**: 산만함 제거, 글쓰기에 집중

### 1.2 MVP 핵심 철학
**"작가가 글쓰기에만 집중할 수 있도록"**

---

## 2. 4-Card System (MVP)

### 2.1 카드 구조
```
좌측 사이드바 (280px → 200px → 56px)
├── Card 1: Writing (현재 작업)
├── Card 2: Story (캐릭터/장소)  
├── Card 3: Outline (구조)
└── Card 4: AI Chat (도우미)
```

---

## 3. Card 1: Writing (기본 확장)

### 3.1 확장 상태 (280px)
```
┌─ ✍️ Writing ──────────────────── ⟳ ┐
│                                     │
│ Chapter 3: The Journey              │
│ ▓▓▓▓▓▓▓▓░░░░░░░ 2,341 / 4,000    │
│                                     │
│ Today: 1,234 words (1h 23m)        │
│ Streak: 🔥 7 days                   │
│                                     │
│ Recent:                             │
│ • Ch 2: The Meeting    ✓ 3,847     │
│ • Ch 1: Beginning      ✓ 4,102     │
│                                     │
│ [Daily Goal: 2,000] [Stats]         │
└─────────────────────────────────────┘
```

### 3.2 압축 상태 (200px)
```
┌─ ✍️ Writing ─────── ⟳ ┐
│ Ch 3: The Journey     │
│ ▓▓▓▓▓░░░ 2,341       │
│ Today: 1,234 🔥7      │
└───────────────────────┘
```

### 3.3 아이콘 상태 (56px)
```
┌───┐
│ ✍️│ → Hover: "Ch 3 • 2,341 words"
│ 3 │
└───┘
```

### 3.4 MVP 기능 (최소한만)
- **현재 챕터 정보**
- **진행률 표시**
- **오늘 작성량**
- **최근 문서 2-3개**

**제거된 기능**: 
- ~~Generate Scene Ideas~~ → AI Chat으로 통합
- ~~Writing Statistics~~ → Phase 2로 연기
- ~~Chapter Overview~~ → Outline 카드로 이동

---

## 4. Card 2: Story (컨텍스트 인식)

### 4.1 확장 상태 (캐릭터 이름 타이핑시 자동 확장)
```
┌─ 📚 Story ──────────────────────── ┐
│                                     │
│ Characters (3)                      │
│ ┌─────────────────────────────────┐ │
│ │ 👤 Elena          protagonist   │ │
│ │    Last: 2 paragraphs ago      │ │
│ ├─────────────────────────────────┤ │
│ │ 🛡️ Marcus         mentor        │ │
│ │    Last: Chapter 2             │ │
│ └─────────────────────────────────┘ │
│                                     │
│ Locations (2 active)                │
│ • 🏰 Crystal City                   │
│ • 🌲 Dark Forest (current)          │
│                                     │
│ [+ Add] [Manage]                    │
└─────────────────────────────────────┘
```

### 4.2 압축 상태 (평상시)
```
┌─ 📚 Story ────── ┐
│ 👥 3 characters  │
│ 📍 2 locations   │
└──────────────────┘
```

### 4.3 MVP 기능
- **활성 캐릭터만 표시** (현재 챕터 관련)
- **간단한 정보만** (이름, 역할, 마지막 등장)
- **현재 위치 표시**

**제거된 기능**:
- ~~Items 탭~~ → Phase 2
- ~~복잡한 캐릭터 카드~~ → 심플하게
- ~~Relationship mapping~~ → Phase 2

---

## 5. Card 3: Outline (필요시만)

### 5.1 확장 상태
```
┌─ 📋 Outline ─────────────────────── ┐
│                                     │
│ Part I: The Beginning               │
│ ├─ ✓ Ch 1: Prophecy (4,102)       │
│ ├─ ✓ Ch 2: Meeting (3,847)        │
│ └─ ● Ch 3: Journey (2,341/4,000)  │
│                                     │
│ Part II: The Quest                  │
│ ├─ ○ Ch 4: Challenge               │
│ ├─ ○ Ch 5: Discovery               │
│ └─ ○ Ch 6: Betrayal                │
│                                     │
│ Progress: ▓▓▓░░░░░░░ 28%          │
│                                     │
│ [Edit Structure]                    │
└─────────────────────────────────────┘
```

### 5.2 MVP 기능
- **간단한 챕터 리스트**
- **완료 상태 표시**
- **전체 진행률**

**제거된 기능**:
- ~~Story Arc visualization~~ → Phase 2
- ~~Timeline~~ → Phase 2
- ~~Research Notes~~ → AI Chat으로 통합
- ~~Planning Board~~ → Phase 3

---

## 6. Card 4: AI Assistant (Smart Import 활용)

### 6.1 확장 상태
```
┌─ 🤖 AI Assistant ─────────────────── ┐
│                                      │
│ 💡 Quick Actions:                    │
│ [Continue] [Improve] [Ideas]         │
│                                      │
│ Context: Ch 3, Elena in Dark Forest  │
│                                      │
│ Recent:                              │
│ • "Help with forest description"     │
│ • "Elena's dialogue sounds off"      │
│                                      │
│ 📊 From your import:                 │
│ • Elena tends to be sarcastic       │
│ • Dark Forest appeared in Ch 1      │
│                                      │
│ [Open Full Chat →]                   │
└──────────────────────────────────────┘
```

### 6.2 MVP 기능
- **빠른 AI 액션 버튼**
- **현재 컨텍스트 표시**
- **Import 데이터 활용 힌트**
- **전체 채팅으로 연결**

**통합된 기능**:
- Generate Ideas (Writing Tools에서 이동)
- Research Notes (간단한 형태로)
- Style/Consistency (자동으로 체크)

---

## 7. 컨텍스트 인식 동작 (핵심!)

### 7.1 자동 확장 시나리오
```typescript
// 시나리오 1: 캐릭터 이름 입력
onType("Elena") → Story 카드 자동 확장

// 시나리오 2: 챕터 시작
onNewChapter() → Outline 카드 잠시 확장

// 시나리오 3: 막힘 감지
onPausedWriting(30s) → AI Assistant 살짝 확장

// 시나리오 4: 집중 모드
onContinuousWriting(5min) → 모든 카드 축소
```

### 7.2 Smart Collapse
- 5분 이상 사용 안한 카드 → 자동 축소
- 글쓰기 속도 빠를 때 → 최소화 모드
- 작은 화면 → 아이콘 모드

---

## 8. MVP에서 제거/연기된 기능

### Phase 2로 연기
- Writing Statistics
- Story Arc Visualization  
- Timeline
- Items Management
- Relationship Mapping
- Planning Board

### Phase 3로 연기
- Style Analysis
- Consistency Check (자동으로만)
- Plot Suggestions
- Pacing Analysis
- AI Report Generation

### 제거/통합
- Research Notes → AI Chat으로
- Generate Ideas → AI Quick Actions으로
- Multiple AI Features → 하나의 AI Card로

---

## 9. 왜 이게 더 나은가?

### 9.1 KIRO/Cursor 철학 적용
- **Less is More**: 17개 → 4개 카드
- **Context Aware**: 필요할 때만 확장
- **Clean Interface**: 산만함 제거
- **Smart Defaults**: 자동으로 최적화

### 9.2 작가 워크플로우 최적화
- **Writing First**: Writing 카드가 기본
- **Quick Reference**: Story 정보 빠른 접근
- **Structure View**: Outline으로 큰 그림
- **AI Help**: 막힐 때 즉시 도움

### 9.3 기술적 단순함
- 구현 복잡도 70% 감소
- 백엔드 부담 최소화
- 빠른 반응 속도
- 명확한 우선순위

---

## 10. 구현 우선순위

### Week 1-2: Core Cards
1. Writing Card (기본 기능)
2. 카드 확장/축소 시스템
3. 기본 레이아웃

### Week 3-4: Smart Features  
1. Story Card + 자동 확장
2. Outline Card
3. AI Assistant Card (기본)

### Week 5-6: Polish
1. 컨텍스트 인식 개선
2. 애니메이션
3. 키보드 단축키

---

## 11. 미래 비전

### Phase 2 (3개월 후)
- 통계 대시보드 추가
- 타임라인 기능
- 고급 AI 기능

### Phase 3 (6개월 후)
- 협업 기능
- 퍼블리싱 통합
- 커뮤니티 기능

**하지만 지금은 MVP에 집중!**

---

*"The best writing tool is the one that doesn't get in the way of writing."*