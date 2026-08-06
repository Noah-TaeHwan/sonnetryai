/**
 * Enhanced Project Structure Types for SonnetryAI Editor
 * 
 * 웹소설 작가와 문예창작 학생을 위한 계층적 프로젝트 구조
 * 진행률 추적, 컨텍스트 인식, AI 협업 지원
 */

export type ChapterStatus = 'current' | 'completed' | 'incomplete';
export type ProgressIndicator = '•' | '✓' | '○';

// 기본 프로젝트 메타데이터
export interface ProjectMetadata {
  genre: string;
  targetWordCount?: number;
  dailyGoal: number; // 일일 작성 목표 (웹소설 작가용)
  language: 'ko' | 'en';
  createdAt: Date;
  updatedAt: Date;
}

// 씬 구조 (선택사항 - 고급 사용자용)
export interface Scene {
  id: string;
  title: string;
  content?: string;
  wordCount: number;
  order: number;
  tags?: string[]; // 'dialogue', 'action', 'description' 등
  lastModified: Date;
}

// 챕터 구조
export interface Chapter {
  id: string;
  title: string;
  content?: string;
  scenes?: Scene[];
  status: ChapterStatus;
  wordCount: number;
  targetWordCount?: number;
  order: number;
  lastModified: Date;
  
  // 웹소설 특화 필드
  publishedAt?: Date;
  isPublished: boolean;
  
  // AI 협업 메타데이터
  aiAssistanceLevel: 'none' | 'minimal' | 'moderate' | 'high';
  lastAIInteraction?: Date;
}

// 부(Part) 구조
export interface Part {
  id: string;
  title: string;
  description?: string;
  chapters: Chapter[];
  order: number;
  targetWordCount?: number;
  
  // 계산된 필드
  get wordCount(): number;
  get progress(): number; // 0-100
  get completedChapters(): number;
  get totalChapters(): number;
}

// 메인 프로젝트 구조
export interface ProjectStructure {
  id: string;
  title: string;
  description?: string;
  parts: Part[];
  metadata: ProjectMetadata;
  
  // 캐릭터 및 설정 관리
  characters: Character[];
  locations: Location[];
  timeline?: TimelineEvent[];
  
  // 계산된 필드
  get totalWordCount(): number;
  get overallProgress(): number;
  get currentChapter(): Chapter | null;
  get recentlyModified(): Chapter[];
}

// 캐릭터 정보 (Story Card용)
export interface Character {
  id: string;
  name: string;
  description?: string;
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  firstAppearance?: string; // 챕터 ID
  lastMention?: number; // 타임스탬프
  mentionCount: number;
  
  // AI 컨텍스트용
  personality?: string;
  relationships?: { [characterId: string]: string };
  voiceNotes?: string; // AI가 말투를 학습하기 위한 노트
}

// 장소/배경 정보
export interface Location {
  id: string;
  name: string;
  description?: string;
  type: 'setting' | 'scene' | 'world';
  firstAppearance?: string; // 챕터 ID
  lastMention?: number; // 타임스탬프
}

// 타임라인 이벤트
export interface TimelineEvent {
  id: string;
  title: string;
  description?: string;
  chapterId?: string;
  timestamp: number; // 작품 내 시간 순서
  importance: 'major' | 'minor';
}

// 진행률 계산 유틸리티
export interface ProgressStatus {
  wordCount: number;
  targetWordCount: number;
  percentage: number;
  indicator: ProgressIndicator;
  completedChapters: number;
  totalChapters: number;
}

// 구조 변경 이벤트 (드래그앤드롭용)
export interface StructureChange {
  type: 'reorder' | 'move' | 'create' | 'delete' | 'rename';
  itemType: 'part' | 'chapter' | 'scene';
  itemId: string;
  targetParentId?: string;
  newOrder?: number;
  newTitle?: string;
}

// 컨텍스트 인식용 메타데이터
export interface WritingContext {
  currentChapter: Chapter;
  currentParagraph: string;
  previousParagraphs: string[];
  activeCharacters: Character[];
  currentLocation?: Location;
  sceneType: 'dialogue' | 'action' | 'description' | 'mixed';
  writingSpeed: number; // WPM
  lastActivity: number; // 타임스탬프
}

// 카드 상태 관리 (사이드바용)
export interface CardState {
  id: string;
  isExpanded: boolean;
  isMinimized: boolean;
  lastInteraction: number;
  userOverride: boolean; // 사용자가 수동으로 조작했는지
  currentState: 'collapsed' | 'expanded' | 'peek';
}

// 활동 상태 (컨텍스트 인식용)
export interface ActivityState {
  isTyping: boolean;
  typingSpeed: number; // WPM
  idleTime: number; // 밀리초
  lastKeystroke: number; // 타임스탬프
  activityLevel: 'active' | 'idle' | 'away';
}