import { characterMentionTracker } from './character-mention-tracker';
import type { Character } from './database.types';
import { patternLearningEngine, type PatternEvent, type UserPattern } from './pattern-learning-engine';
import { emotionDetectionEngine } from './emotion-detection-engine';
import { enhancedContextRulesEngine } from './enhanced-context-rules';
import type { EmotionMetrics, EmotionAnalysisResult } from '~/types/emotion.types';

export interface TypingMetrics {
  wpm: number;
  averageWPM: number;
  lastKeystroke: Date;
  pauseDuration: number;
  pauseFrequency: number;
  isTyping: boolean;
  sessionStartTime: Date;
  sessionDuration: number;
  keystrokeBuffer: Date[];
  deletionCount?: number;
  backspaceCount?: number;
}

export interface ContextEvent {
  type: 'character_mention' | 'typing_speed_change' | 'pause_detected' | 'location_change' | 'emotion_change' | 'flow_state_change' | 'stress_detected' | 'inspiration_burst';
  timestamp: Date;
  data: any;
  confidence: number;
  emotionContext?: EmotionMetrics;
}

export interface CardExpansionRule {
  cardId: string;
  trigger: ContextEvent['type'];
  condition: (event: ContextEvent, metrics: TypingMetrics) => boolean;
  action: 'expand' | 'peek' | 'minimize' | 'highlight';
  duration?: number; // Auto-revert after this time (ms)
  priority: 'low' | 'medium' | 'high';
}

export interface CardState {
  id: string;
  currentState: 'collapsed' | 'peek' | 'expanded' | 'minimized';
  targetState: 'collapsed' | 'peek' | 'expanded' | 'minimized';
  lastChanged: Date;
  autoRevertTimer?: NodeJS.Timeout;
  isUserOverride: boolean; // User manually changed state
}

export class ContextAwarenessEngine {
  private static instance: ContextAwarenessEngine;
  private typingMetrics: TypingMetrics;
  
  // Performance optimization properties
  private readonly MAX_KEYSTROKE_BUFFER_SIZE = 300; // 5 minutes at 60 WPM
  private readonly MAX_EVENT_HISTORY_SIZE = 50; // Reduced from 100
  private readonly EMOTION_ANALYSIS_DEBOUNCE_MS = 10000; // Increased from 5000
  private readonly MIN_TEXT_CHANGE_FOR_ANALYSIS = 10; // Minimum characters for emotion analysis
  private lastEmotionAnalysisTime = 0;
  private lastAnalyzedTextLength = 0;
  private isTabVisible = true;
  
  // Cached calculations
  private cachedWPM: { value: number; timestamp: number; textLength: number } | null = null;
  private readonly WPM_CACHE_DURATION_MS = 2000; // Cache WPM for 2 seconds
  private cardStates = new Map<string, CardState>();
  private expansionRules: CardExpansionRule[] = [];
  private personalizedRules: CardExpansionRule[] = [];
  private eventHistory: ContextEvent[] = [];
  private keystrokeBuffer: Date[] = [];
  private lastTextContent = '';
  private projectId: string | null = null;
  private documentId: string | null = null;
  private sessionStartTime: Date = new Date();
  private userPattern: UserPattern | null = null;
  private currentEmotion: EmotionMetrics | null = null;
  private emotionUpdateInterval: NodeJS.Timeout | null = null;
  private currentGenre: string | null = null;

  // Event listeners
  private onCardStateChange?: (cardId: string, newState: CardState) => void;

  static getInstance(): ContextAwarenessEngine {
    if (!ContextAwarenessEngine.instance) {
      ContextAwarenessEngine.instance = new ContextAwarenessEngine();
    }
    return ContextAwarenessEngine.instance;
  }

  constructor() {
    this.typingMetrics = {
      wpm: 0,
      averageWPM: 0,
      lastKeystroke: new Date(),
      pauseDuration: 0,
      pauseFrequency: 0,
      isTyping: false,
      sessionStartTime: new Date(),
      sessionDuration: 0,
      keystrokeBuffer: [],
      deletionCount: 0,
      backspaceCount: 0
    };

    this.setupDefaultRules();
    this.setupEmotionIntegration();
    this.setupPerformanceOptimizations();
  }
  
  /**
   * 성능 최적화 설정
   */
  private setupPerformanceOptimizations(): void {
    // Tab visibility API for pausing updates when not active
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.isTabVisible = !document.hidden;
        console.log(`🚀 [PERFORMANCE] Tab visibility changed: ${this.isTabVisible ? 'visible' : 'hidden'}`);
        
        // Log performance metrics when tab becomes visible again
        if (this.isTabVisible && typeof this.logPerformanceMetrics === 'function') {
          this.logPerformanceMetrics();
        }
      });
    }
    
    // Periodic memory cleanup (every 5 minutes)
    setInterval(() => {
      this.performMemoryCleanup();
    }, 300000);
    
    // Performance metrics logging (every 2 minutes when tab is visible)
    setInterval(() => {
      if (this.isTabVisible && typeof this.logPerformanceMetrics === 'function') {
        this.logPerformanceMetrics();
      }
    }, 120000);
  }
  
  /**
   * 메모리 정리 작업
   */
  private performMemoryCleanup(): void {
    const startTime = performance.now();
    
    // Run adaptive performance tuning first
    this.adaptivePerformanceTuning();
    
    // Clean old keystroke buffer entries
    const fiveMinutesAgo = new Date(Date.now() - 300000);
    const originalKeystrokeCount = this.keystrokeBuffer.length;
    this.keystrokeBuffer = this.keystrokeBuffer.filter(time => time > fiveMinutesAgo);
    
    // Limit keystroke buffer size
    if (this.keystrokeBuffer.length > this.MAX_KEYSTROKE_BUFFER_SIZE) {
      this.keystrokeBuffer = this.keystrokeBuffer.slice(-this.MAX_KEYSTROKE_BUFFER_SIZE);
    }
    
    // Clean old event history
    const originalEventCount = this.eventHistory.length;
    if (this.eventHistory.length > this.MAX_EVENT_HISTORY_SIZE) {
      this.eventHistory = this.eventHistory.slice(0, this.MAX_EVENT_HISTORY_SIZE);
    }
    
    // Clear expired cache
    this.clearExpiredCache();
    
    const endTime = performance.now();
    const cleanupTime = endTime - startTime;
    const memoryUsage = this.calculateMemoryUsage();
    const performanceScore = this.calculatePerformanceScore();
    
    console.log(`🧹 [MEMORY_CLEANUP] Completed in ${cleanupTime.toFixed(2)}ms`, {
      keystrokesRemoved: originalKeystrokeCount - this.keystrokeBuffer.length,
      eventsRemoved: originalEventCount - this.eventHistory.length,
      currentKeystrokeBufferSize: this.keystrokeBuffer.length,
      currentEventHistorySize: this.eventHistory.length,
      memoryUsageKB: memoryUsage.estimatedKB,
      performanceScore: performanceScore.toFixed(2)
    });
  }
  
  /**
   * 만료된 캐시 정리
   */
  private clearExpiredCache(): void {
    const now = Date.now();
    
    // Clear WPM cache if expired
    if (this.cachedWPM && (now - this.cachedWPM.timestamp) > this.WPM_CACHE_DURATION_MS) {
      this.cachedWPM = null;
    }
  }
  
  /**
   * 성능 메트릭 로깅
   */
  private logPerformanceMetrics(): void {
    const sessionDuration = Date.now() - this.sessionStartTime.getTime();
    const memoryUsage = this.calculateMemoryUsage();
    const performanceScore = this.calculatePerformanceScore();
    
    console.log('📊 [PERFORMANCE_METRICS] Context Awareness Engine Status', {
      sessionDuration: `${Math.round(sessionDuration / 1000)}s`,
      memoryUsage: {
        keystrokeBuffer: this.keystrokeBuffer.length,
        eventHistory: this.eventHistory.length,
        cardStates: this.cardStates.size,
        estimatedKB: memoryUsage.estimatedKB
      },
      performance: {
        score: performanceScore.toFixed(2),
        averageWPM: this.typingMetrics.averageWPM,
        emotionAnalysisCount: Math.floor(sessionDuration / this.EMOTION_ANALYSIS_DEBOUNCE_MS),
        cacheHitRate: this.cachedWPM ? 'CACHED' : 'FRESH'
      },
      optimization: {
        tabVisible: this.isTabVisible,
        lastEmotionAnalysis: `${Math.round((Date.now() - this.lastEmotionAnalysisTime) / 1000)}s ago`,
        emotionFresh: this.isEmotionFresh(),
        bufferOptimized: this.keystrokeBuffer.length <= this.MAX_KEYSTROKE_BUFFER_SIZE
      }
    });
  }
  
  /**
   * 메모리 사용량 계산
   */
  private calculateMemoryUsage(): { estimatedKB: number } {
    // Rough estimation of memory usage
    const keystrokeBufferSize = this.keystrokeBuffer.length * 8; // Date objects ~8 bytes each
    const eventHistorySize = this.eventHistory.length * 200; // Rough estimate per event
    const cardStatesSize = this.cardStates.size * 100; // Rough estimate per card state
    const textContentSize = this.lastTextContent.length * 2; // UTF-16 chars
    
    const totalBytes = keystrokeBufferSize + eventHistorySize + cardStatesSize + textContentSize;
    const estimatedKB = Math.round(totalBytes / 1024);
    
    return { estimatedKB };
  }
  
  /**
   * 성능 점수 계산 (0-100)
   */
  private calculatePerformanceScore(): number {
    let score = 100;
    
    // Memory efficiency (40% weight)
    const memoryUsage = this.calculateMemoryUsage();
    if (memoryUsage.estimatedKB > 500) score -= 20; // Memory usage too high
    else if (memoryUsage.estimatedKB > 200) score -= 10;
    
    // Buffer management (30% weight)
    if (this.keystrokeBuffer.length > this.MAX_KEYSTROKE_BUFFER_SIZE * 0.9) score -= 15;
    if (this.eventHistory.length > this.MAX_EVENT_HISTORY_SIZE * 0.9) score -= 15;
    
    // Cache efficiency (15% weight)
    if (!this.cachedWPM) score -= 5; // No cache hit recently
    
    // Tab visibility optimization (15% weight)
    if (!this.isTabVisible) score -= 15; // Background operation penalty
    
    return Math.max(0, score);
  }
  
  /**
   * 적응형 성능 조정
   */
  private adaptivePerformanceTuning(): void {
    const performanceScore = this.calculatePerformanceScore();
    const memoryUsage = this.calculateMemoryUsage();
    
    // Adaptive optimization based on performance
    if (performanceScore < 70) {
      console.log('⚠️ [PERFORMANCE] Low performance detected, applying adaptive optimizations');
      
      // Reduce buffer sizes if memory usage is high
      if (memoryUsage.estimatedKB > 300) {
        this.performAggressiveCleanup();
      }
      
      // Increase analysis intervals if performance is poor
      if (performanceScore < 50) {
        this.lastEmotionAnalysisTime = Date.now(); // Skip next emotion analysis
        console.log('🚀 [PERFORMANCE] Skipping emotion analysis due to performance constraints');
      }
    }
  }
  
  /**
   * 적극적인 메모리 정리
   */
  private performAggressiveCleanup(): void {
    const originalKeystrokeCount = this.keystrokeBuffer.length;
    const originalEventCount = this.eventHistory.length;
    
    // More aggressive buffer cleanup
    const twoMinutesAgo = new Date(Date.now() - 120000);
    this.keystrokeBuffer = this.keystrokeBuffer.filter(time => time > twoMinutesAgo);
    
    // Reduce keystroke buffer to half the limit
    const reducedLimit = Math.floor(this.MAX_KEYSTROKE_BUFFER_SIZE * 0.5);
    if (this.keystrokeBuffer.length > reducedLimit) {
      this.keystrokeBuffer = this.keystrokeBuffer.slice(-reducedLimit);
    }
    
    // Reduce event history to quarter of the limit
    const reducedEventLimit = Math.floor(this.MAX_EVENT_HISTORY_SIZE * 0.25);
    if (this.eventHistory.length > reducedEventLimit) {
      this.eventHistory = this.eventHistory.slice(0, reducedEventLimit);
    }
    
    // Clear cache to force fresh calculations
    this.cachedWPM = null;
    
    console.log('🧹 [AGGRESSIVE_CLEANUP] Memory cleanup completed', {
      keystrokesRemoved: originalKeystrokeCount - this.keystrokeBuffer.length,
      eventsRemoved: originalEventCount - this.eventHistory.length,
      newKeystrokeBufferSize: this.keystrokeBuffer.length,
      newEventHistorySize: this.eventHistory.length
    });
  }

  /**
   * 감정 인식 통합 설정
   */
  private setupEmotionIntegration(): void {
    // 초기 장르 설정 (기본값)
    enhancedContextRulesEngine.setCurrentGenre('general');
    
    console.log('🧠 [CONTEXT_ENGINE] Emotion integration initialized');
  }

  /**
   * 감정 업데이트 시작 (최적화됨)
   */
  private startEmotionUpdates(): void {
    // 기존 인터벌 제거
    if (this.emotionUpdateInterval) {
      clearInterval(this.emotionUpdateInterval);
    }
    
    // 더 긴 간격으로 감정 분석 업데이트 (10초)
    this.emotionUpdateInterval = setInterval(() => {
      this.analyzeCurrentEmotionOptimized();
    }, this.EMOTION_ANALYSIS_DEBOUNCE_MS);
  }
  
  /**
   * 최적화된 감정 분석
   */
  private analyzeCurrentEmotionOptimized(): void {
    // Skip if tab is not visible
    if (!this.isTabVisible) {
      console.log('🚀 [PERFORMANCE] Skipping emotion analysis - tab not visible');
      return;
    }
    
    // Skip if not enough text
    if (!this.lastTextContent || this.lastTextContent.length < 50) {
      return;
    }
    
    // Skip if text hasn't changed significantly
    const textLengthDiff = Math.abs(this.lastTextContent.length - this.lastAnalyzedTextLength);
    if (textLengthDiff < this.MIN_TEXT_CHANGE_FOR_ANALYSIS) {
      return;
    }
    
    // Debounce: skip if analyzed too recently
    const now = Date.now();
    if (now - this.lastEmotionAnalysisTime < this.EMOTION_ANALYSIS_DEBOUNCE_MS) {
      return;
    }
    
    console.log('🧠 [PERFORMANCE] Running optimized emotion analysis', {
      textLength: this.lastTextContent.length,
      lastAnalyzedLength: this.lastAnalyzedTextLength,
      textChange: textLengthDiff,
      timeSinceLastAnalysis: now - this.lastEmotionAnalysisTime
    });
    
    // Update tracking variables
    this.lastEmotionAnalysisTime = now;
    this.lastAnalyzedTextLength = this.lastTextContent.length;
    
    // Run the actual analysis
    this.analyzeCurrentEmotion();
  }

  /**
   * 현재 감정 상태 분석
   */
  private analyzeCurrentEmotion(): void {
    if (!this.lastTextContent || this.lastTextContent.length < 50) return;
    
    // 감정 분석
    const emotionResult = emotionDetectionEngine.analyzeEmotion(
      this.lastTextContent,
      {
        wpm: this.typingMetrics.wpm,
        pauseFrequency: this.typingMetrics.pauseDuration > 5000 ? 0.5 : 0.2,
        hesitationScore: (this.typingMetrics.deletionCount || 0) / Math.max(1, this.keystrokeBuffer.length),
        deletionRate: (this.typingMetrics.backspaceCount || 0) / Math.max(1, this.keystrokeBuffer.length),
        burstPattern: this.typingMetrics.wpm > 60 ? 'burst' : 'steady'
      },
      {
        timeOfDay: new Date().getHours(),
        sessionDuration: Date.now() - this.sessionStartTime.getTime(),
        documentLength: this.lastTextContent.length,
        genre: this.currentGenre || 'general'
      }
    );
    
    // 감정 상태 업데이트
    if (emotionResult.confidence > 0.6) {
      const previousEmotion = this.currentEmotion;
      this.currentEmotion = emotionResult.emotion;
      
      // 감정 변화 이벤트 발생
      if (!previousEmotion || 
          previousEmotion.sentiment !== this.currentEmotion.sentiment ||
          previousEmotion.writingFlow !== this.currentEmotion.writingFlow) {
        this.emitEvent({
          type: 'emotion_change',
          timestamp: new Date(),
          data: { emotion: this.currentEmotion, insights: emotionResult.insights },
          confidence: emotionResult.confidence,
          emotionContext: this.currentEmotion
        });
        
        // PatternLearningEngine에 감정 이벤트 기록
        const emotionEvent = {
          emotion: this.currentEmotion,
          timestamp: new Date(),
          context: {
            timeOfDay: new Date().getHours(),
            sessionDuration: Date.now() - this.sessionStartTime.getTime(),
            documentLength: this.lastTextContent.length,
            genre: this.currentGenre || 'general',
            textContent: this.lastTextContent.slice(-500), // 마지막 500자만 저장 (프라이버시)
            writingMode: this.determineWritingMode()
          },
          triggeredRules: [],
          userResponse: undefined
        };
        
        patternLearningEngine.recordEmotionEvent(emotionEvent);
        
        // 향상된 규칙 엔진에 감정 기반 규칙 적용
        this.applyEmotionBasedRules();
      }
    }
  }

  /**
   * 현재 쓰기 모드 판단
   */
  private determineWritingMode(): 'creative' | 'editing' | 'review' {
    const recentMetrics = this.typingMetrics;
    const recentWPM = recentMetrics.wpm;
    const deletionRate = (recentMetrics.backspaceCount || 0) / Math.max(1, this.keystrokeBuffer.length);
    const pauseFrequency = recentMetrics.pauseDuration > 5000 ? 1 : 0;
    
    // 편집 모드: 높은 삭제율, 낮은 WPM, 빈번한 일시정지
    if (deletionRate > 0.3 && recentWPM < 30 && pauseFrequency > 0.5) {
      return 'editing';
    }
    
    // 리뷰 모드: 매우 낮은 WPM, 긴 일시정지
    if (recentWPM < 20 && recentMetrics.pauseDuration > 10000) {
      return 'review';
    }
    
    // 기본적으로 창작 모드
    return 'creative';
  }

  /**
   * 감정 기반 규칙 적용
   */
  private applyEmotionBasedRules(): void {
    if (!this.currentEmotion) return;
    
    const ruleResult = enhancedContextRulesEngine.applyContextRules(
      this.currentEmotion,
      {
        sessionDuration: Date.now() - this.sessionStartTime.getTime(),
        documentLength: this.lastTextContent.length,
        currentWPM: this.typingMetrics.wpm
      }
    );
    
    // 카드 상태 업데이트
    if (ruleResult.confidence > 0.5) {
      Object.entries(ruleResult.cardActions).forEach(([cardId, action]) => {
        this.updateCardState(cardId, action as any, 300000); // 5분 지속
      });
      
      console.log(`🎭 [CONTEXT_ENGINE] Applied emotion rules: ${ruleResult.reasoning}`);
    }
  }

  // Initialize with project context
  initialize(projectId: string, documentId: string, onCardStateChange?: (cardId: string, newState: CardState) => void) {
    this.projectId = projectId;
    this.documentId = documentId;
    this.onCardStateChange = onCardStateChange;
    this.sessionStartTime = new Date();
    
    // Load user pattern from learning engine
    this.userPattern = patternLearningEngine.getUserPattern();
    
    // Initialize default card states
    this.initializeCardStates();
    
    // Load personalized rules based on user patterns
    this.loadPersonalizedRules();
    
    // 감정 업데이트 인터벌 설정 (5초마다)
    this.startEmotionUpdates();
  }

  // Set up default expansion rules
  private setupDefaultRules() {
    // Base threshold values (will be personalized)
    const fastTypingThreshold = this.userPattern?.typingProfile.fastTypingThreshold || 40;
    const pauseThreshold = this.userPattern?.typingProfile.commonPauseDuration || 30000;
    const characterSensitivity = this.userPattern?.contextPreferences.characterMentionSensitivity || 0.8;
    
    this.expansionRules = [
      // Character mention triggers story card expansion
      {
        cardId: 'story',
        trigger: 'character_mention',
        condition: (event) => event.confidence > characterSensitivity,
        action: 'expand',
        duration: 30000, // 30 seconds
        priority: 'high'
      },
      
      // Fast typing minimizes all cards (personalized threshold)
      {
        cardId: 'all',
        trigger: 'typing_speed_change',
        condition: (event, metrics) => metrics.wpm > fastTypingThreshold,
        action: 'minimize',
        priority: 'medium'
      },
      
      // Long pause shows AI assistant peek (personalized threshold)
      {
        cardId: 'ai',
        trigger: 'pause_detected',
        condition: (event, metrics) => metrics.pauseDuration > pauseThreshold,
        action: 'peek',
        duration: 15000, // 15 seconds
        priority: 'low'
      },
      
      // Restore cards after typing slows down
      {
        cardId: 'all',
        trigger: 'typing_speed_change',
        condition: (event, metrics) => metrics.wpm <= (fastTypingThreshold * 0.7) && metrics.pauseDuration > 5000,
        action: 'expand',
        priority: 'low'
      }
    ];
  }

  // Load personalized rules from pattern learning engine
  private loadPersonalizedRules() {
    this.personalizedRules = patternLearningEngine.generatePersonalizedRules();
    
    // Log personalized rules for debugging
    if (this.personalizedRules.length > 0) {
      console.log(`📚 [CONTEXT_ENGINE] Loaded ${this.personalizedRules.length} personalized rules`);
    }
  }

  // Initialize default card states based on user preferences
  private initializeCardStates() {
    const defaultCards = ['writing', 'emotion', 'story', 'ai', 'insights', 'emotion-insights', 'emotion-feedback'];
    
    for (const cardId of defaultCards) {
      if (!this.cardStates.has(cardId)) {
        // Use user preference if available, otherwise use defaults
        const userPreference = this.userPattern?.cardPreferences[cardId];
        const preferredState = userPreference?.preferredState || 
          (cardId === 'ai' || cardId === 'insights' ? 'collapsed' : 'expanded');
        
        this.cardStates.set(cardId, {
          id: cardId,
          currentState: preferredState,
          targetState: preferredState,
          lastChanged: new Date(),
          isUserOverride: false
        });
      }
    }
  }

  // Process keystroke and update metrics with emotion analysis (최적화됨)
  onKeystroke(textContent: string, cursorPosition: number, deletionCount?: number, backspaceCount?: number) {
    const now = new Date();
    
    // Optimized keystroke buffer management
    this.keystrokeBuffer.push(now);
    
    // Efficient buffer cleanup - only clean every 50 keystrokes to reduce overhead
    if (this.keystrokeBuffer.length % 50 === 0) {
      const oneMinuteAgo = new Date(now.getTime() - 60000);
      this.keystrokeBuffer = this.keystrokeBuffer.filter(time => time > oneMinuteAgo);
      
      // Apply size limit
      if (this.keystrokeBuffer.length > this.MAX_KEYSTROKE_BUFFER_SIZE) {
        this.keystrokeBuffer = this.keystrokeBuffer.slice(-this.MAX_KEYSTROKE_BUFFER_SIZE);
      }
    }
    
    // Update deletion tracking without deep copying
    if (deletionCount !== undefined) this.typingMetrics.deletionCount = deletionCount;
    if (backspaceCount !== undefined) this.typingMetrics.backspaceCount = backspaceCount;
    
    // Update typing metrics with cached WPM calculation
    this.updateTypingMetricsWithEmotionOptimized(now, textContent, cursorPosition);
    
    // Detect character mentions if text changed significantly
    if (this.hasSignificantTextChange(textContent)) {
      this.detectCharacterMentions(textContent, cursorPosition);
      this.lastTextContent = textContent;
    }
    
    // Process context events
    this.processContextEvents();
  }
  
  /**
   * 최적화된 WPM 계산 (캐싱 포함)
   */
  private calculateWPMOptimized(textLength: number, timestamp: number): number {
    // Check if we can use cached result
    if (this.cachedWPM && 
        (timestamp - this.cachedWPM.timestamp) < this.WPM_CACHE_DURATION_MS &&
        Math.abs(textLength - this.cachedWPM.textLength) < 5) {
      return this.cachedWPM.value;
    }
    
    // Calculate WPM only if we have enough data
    if (this.keystrokeBuffer.length < 10) {
      return 0;
    }
    
    const recentKeystrokes = this.keystrokeBuffer.length;
    const timeSpan = Math.max(60000, timestamp - (this.keystrokeBuffer[0]?.getTime() || timestamp));
    const currentWPM = Math.round((recentKeystrokes / 5) * (60000 / timeSpan));
    
    // Cache the result
    this.cachedWPM = {
      value: currentWPM,
      timestamp,
      textLength
    };
    
    return currentWPM;
  }
  
  /**
   * 최적화된 타이핑 메트릭 업데이트
   */
  private updateTypingMetricsWithEmotionOptimized(now: Date, textContent: string, cursorPosition: number) {
    const sessionDuration = now.getTime() - this.sessionStartTime.getTime();
    
    // Use cached WPM calculation
    const currentWPM = this.calculateWPMOptimized(textContent.length, now.getTime());
    const previousWPM = this.typingMetrics.wpm;
    
    // Update typing metrics efficiently
    this.typingMetrics.wpm = currentWPM;
    this.typingMetrics.lastKeystroke = now;
    this.typingMetrics.sessionDuration = sessionDuration;
    this.typingMetrics.isTyping = true;
    
    // Update average WPM only if enough time has passed
    if (sessionDuration > 60000) {
      const totalKeystrokes = this.keystrokeBuffer.length;
      this.typingMetrics.averageWPM = Math.round((totalKeystrokes / 5) * (60000 / sessionDuration));
    }
    
    // Update pause detection
    this.updatePauseMetrics(now);
    
    // Store current text for emotion analysis
    this.lastTextContent = textContent;
    
    // Only emit typing speed change event if significant change
    if (Math.abs(currentWPM - previousWPM) > 10) {
      this.emitEventOptimized({
        type: 'typing_speed_change',
        timestamp: now,
        data: { wpm: currentWPM, previousWPM, textLength: textContent.length },
        confidence: 0.9
      });
    }
    
    // Record typing behavior for pattern learning (less frequently)
    if (sessionDuration > 0 && sessionDuration % 30000 < 1000) { // Every 30 seconds instead of 5 minutes
      this.recordTypingBehavior(sessionDuration);
    }
    
    // Process context events efficiently
    this.processContextEventsOptimized();
  }
  
  /**
   * 일시정지 메트릭 업데이트
   */
  private updatePauseMetrics(now: Date): void {
    const timeSinceLastKeystroke = now.getTime() - this.typingMetrics.lastKeystroke.getTime();
    
    // Update pause duration and frequency
    this.typingMetrics.pauseDuration = timeSinceLastKeystroke;
    
    // Calculate pause frequency as a ratio
    if (this.typingMetrics.sessionDuration > 60000) { // At least 1 minute of data
      const totalPauses = this.eventHistory.filter(event => event.type === 'pause_detected').length;
      this.typingMetrics.pauseFrequency = totalPauses / (this.typingMetrics.sessionDuration / 60000); // Pauses per minute
    }
    
    // Emit pause detection event if significant pause (optimized - less frequent)
    if (timeSinceLastKeystroke > 30000 && this.typingMetrics.isTyping) {
      this.typingMetrics.isTyping = false;
      this.emitEventOptimized({
        type: 'pause_detected',
        timestamp: now,
        data: { duration: timeSinceLastKeystroke },
        confidence: 1.0
      });
    }
  }
  
  /**
   * 최적화된 이벤트 발생 (메모리 효율적)
   */
  private emitEventOptimized(event: ContextEvent): void {
    // Skip if tab is not visible to reduce unnecessary processing
    if (!this.isTabVisible) {
      console.log('🚀 [PERFORMANCE] Skipping event emission - tab not visible');
      return;
    }
    
    // Add emotion context if available without deep copying
    if (this.currentEmotion) {
      event.emotionContext = this.currentEmotion;
    }
    
    // Add to beginning of array (more efficient than unshift for small arrays)
    this.eventHistory.unshift(event);
    
    // Efficient size management - remove oldest if exceeding limit
    if (this.eventHistory.length > this.MAX_EVENT_HISTORY_SIZE) {
      this.eventHistory.length = this.MAX_EVENT_HISTORY_SIZE;
    }
    
    console.log(`📡 [PERFORMANCE] Event emitted: ${event.type} (confidence: ${event.confidence})`);
  }
  
  /**
   * 최적화된 컨텍스트 이벤트 처리 (배치 처리)
   */
  private processContextEventsOptimized(): void {
    // Skip if tab is not visible
    if (!this.isTabVisible) {
      return;
    }
    
    // Only process recent events to reduce computational load
    const recentEvents = this.eventHistory.slice(0, 3); // Process only last 3 events
    
    if (recentEvents.length === 0) return;
    
    const startTime = performance.now();
    let rulesApplied = 0;
    
    // Batch process events
    for (const event of recentEvents) {
      // Apply default rules efficiently
      rulesApplied += this.applyRulesBatch(this.expansionRules, event, 'default');
      
      // Apply personalized rules (higher priority) efficiently
      rulesApplied += this.applyRulesBatch(this.personalizedRules, event, 'personalized');
    }
    
    const endTime = performance.now();
    const processingTime = endTime - startTime;
    
    console.log(`⚡ [PERFORMANCE] Context events processed in ${processingTime.toFixed(2)}ms`, {
      eventsProcessed: recentEvents.length,
      rulesApplied,
      eventHistorySize: this.eventHistory.length
    });
  }
  
  /**
   * 배치 규칙 적용 (성능 최적화)
   */
  private applyRulesBatch(rules: CardExpansionRule[], event: ContextEvent, ruleType: 'default' | 'personalized'): number {
    let appliedCount = 0;
    
    for (const rule of rules) {
      // Early exit if rule doesn't match event type
      if (rule.trigger !== event.type) continue;
      
      // Quick condition check
      if (!rule.condition(event, this.typingMetrics)) continue;
      
      // Apply rule efficiently
      const cardIds = rule.cardId === 'all' ? Array.from(this.cardStates.keys()) : [rule.cardId];
      
      for (const cardId of cardIds) {
        const cardState = this.cardStates.get(cardId);
        if (!cardState || cardState.isUserOverride) continue;
        
        // Priority check optimization
        if (this.shouldSkipRule(cardId, rule, ruleType)) continue;
        
        // Record and apply the rule
        this.recordAutomaticAction(cardId, rule.action, event, ruleType);
        this.updateCardState(cardId, rule.action, rule.duration);
        appliedCount++;
      }
    }
    
    return appliedCount;
  }
  
  /**
   * 규칙 적용 스킵 여부 확인 (성능 최적화)
   */
  private shouldSkipRule(cardId: string, rule: CardExpansionRule, ruleType: 'default' | 'personalized'): boolean {
    const existingRule = this.findActiveRule(cardId);
    
    // Don't override higher priority rules, but prefer personalized rules
    return existingRule && 
           existingRule.priority === 'high' && 
           rule.priority !== 'high' && 
           ruleType !== 'personalized';
  }

  /**
   * 감정 분석과 함께 타이핑 메트릭 업데이트
   */
  private updateTypingMetricsWithEmotion(now: Date, textContent: string, cursorPosition: number): void {
    // 기본 타이핑 메트릭 업데이트
    this.updateTypingMetrics(now);
    
    // 추가 메트릭 업데이트
    this.typingMetrics.sessionDuration = now.getTime() - this.sessionStartTime.getTime();
    
    // 직접 감정 분석 (throttled)
    const timeSinceLastAnalysis = this.currentEmotion ? 
      now.getTime() - (this.currentEmotion as any).timestamp : 
      10000;
    
    if (timeSinceLastAnalysis > 3000) { // 3초마다 분석
      this.analyzeCurrentEmotion();
    }
  }

  // Update typing metrics and record for learning
  private updateTypingMetrics(now: Date) {
    const timeSinceLastKeystroke = now.getTime() - this.typingMetrics.lastKeystroke.getTime();
    
    // Calculate current WPM (words per minute)
    // Assuming average word length of 5 characters
    const recentKeystrokes = this.keystrokeBuffer.length;
    const currentWPM = (recentKeystrokes / 5) * (60000 / Math.max(60000, now.getTime() - this.keystrokeBuffer[0]?.getTime() || now.getTime()));
    
    const previousWPM = this.typingMetrics.wpm;
    
    // Update metrics
    this.typingMetrics = {
      ...this.typingMetrics,
      wpm: Math.round(currentWPM),
      lastKeystroke: now,
      pauseDuration: timeSinceLastKeystroke,
      isTyping: timeSinceLastKeystroke < 2000 // Consider typing if last keystroke was within 2 seconds
    };
    
    // Calculate session average WPM
    const sessionDuration = now.getTime() - this.typingMetrics.sessionStartTime.getTime();
    if (sessionDuration > 60000) { // At least 1 minute
      const totalKeystrokes = this.keystrokeBuffer.length;
      this.typingMetrics.averageWPM = Math.round((totalKeystrokes / 5) * (60000 / sessionDuration));
    }
    
    // Record typing behavior for learning (every 30 seconds)
    if (sessionDuration > 0 && sessionDuration % 30000 < 1000) {
      this.recordTypingBehavior(sessionDuration);
    }
    
    // Emit typing speed change event
    this.emitEvent({
      type: 'typing_speed_change',
      timestamp: now,
      data: { wpm: this.typingMetrics.wpm, pauseDuration: this.typingMetrics.pauseDuration },
      confidence: 1.0
    });
    
    // Emit pause detection event if needed
    if (this.typingMetrics.pauseDuration > 30000 && !this.typingMetrics.isTyping) {
      this.emitEvent({
        type: 'pause_detected',
        timestamp: now,
        data: { duration: this.typingMetrics.pauseDuration },
        confidence: 1.0
      });
    }
    
    // Update personalized rules periodically (every 5 minutes)
    if (sessionDuration > 0 && sessionDuration % 300000 < 1000) {
      this.refreshPersonalizedRules();
    }
  }

  // Record typing behavior for pattern learning
  private recordTypingBehavior(sessionDuration: number) {
    const patternEvent: PatternEvent = {
      type: 'typing_behavior',
      timestamp: new Date(),
      data: {
        wpm: this.typingMetrics.wpm,
        averageWPM: this.typingMetrics.averageWPM,
        sessionDuration,
        pauseDuration: this.typingMetrics.pauseDuration,
        keystrokeCount: this.keystrokeBuffer.length
      },
      contextState: {
        currentWPM: this.typingMetrics.wpm,
        sessionDuration,
        timeOfDay: new Date().getHours(),
        documentLength: this.lastTextContent.length
      }
    };
    
    patternLearningEngine.recordEvent(patternEvent);
  }

  // Refresh personalized rules based on updated patterns
  private refreshPersonalizedRules() {
    this.userPattern = patternLearningEngine.getUserPattern();
    this.loadPersonalizedRules();
    
    // Update default rules with new thresholds
    this.setupDefaultRules();
    
    console.log(`🔄 [CONTEXT_ENGINE] Refreshed personalized rules`);
  }

  // Check if text has changed significantly
  private hasSignificantTextChange(newText: string): boolean {
    if (!this.lastTextContent) return true;
    
    const lengthDiff = Math.abs(newText.length - this.lastTextContent.length);
    return lengthDiff > 10; // Consider significant if 10+ characters changed
  }

  // Detect character mentions in text
  private async detectCharacterMentions(textContent: string, cursorPosition: number) {
    if (!this.projectId || !this.documentId) return;
    
    try {
      const mentionedCharacters = await characterMentionTracker.trackMentionInRealTime(
        textContent,
        this.projectId,
        this.documentId,
        cursorPosition
      );
      
      if (mentionedCharacters.length > 0) {
        this.emitEvent({
          type: 'character_mention',
          timestamp: new Date(),
          data: { characters: mentionedCharacters, position: cursorPosition },
          confidence: 0.9
        });
      }
    } catch (error) {
      console.error('Error detecting character mentions:', error);
    }
  }

  // Emit a context event
  private emitEvent(event: ContextEvent) {
    this.eventHistory.unshift(event);
    
    // Keep only last 100 events
    if (this.eventHistory.length > 100) {
      this.eventHistory = this.eventHistory.slice(0, 100);
    }
  }

  // Process context events and apply rules (both default and personalized)
  private processContextEvents() {
    const recentEvents = this.eventHistory.slice(0, 5); // Process last 5 events
    
    for (const event of recentEvents) {
      // Apply default rules
      for (const rule of this.expansionRules) {
        if (rule.trigger === event.type && rule.condition(event, this.typingMetrics)) {
          this.applyRule(rule, event, 'default');
        }
      }
      
      // Apply personalized rules (higher priority)
      for (const rule of this.personalizedRules) {
        if (rule.trigger === event.type && rule.condition(event, this.typingMetrics)) {
          this.applyRule(rule, event, 'personalized');
        }
      }
    }
  }

  // Apply an expansion rule and record user context
  private applyRule(rule: CardExpansionRule, event: ContextEvent, ruleType: 'default' | 'personalized') {
    const cardIds = rule.cardId === 'all' ? Array.from(this.cardStates.keys()) : [rule.cardId];
    
    for (const cardId of cardIds) {
      const cardState = this.cardStates.get(cardId);
      if (!cardState || cardState.isUserOverride) continue;
      
      // Don't override higher priority rules, but prefer personalized rules
      const existingRule = this.findActiveRule(cardId);
      if (existingRule && existingRule.priority === 'high' && rule.priority !== 'high' && ruleType !== 'personalized') {
        continue;
      }
      
      // Record the automatic action for learning
      this.recordAutomaticAction(cardId, rule.action, event, ruleType);
      
      // Apply the rule
      this.updateCardState(cardId, rule.action, rule.duration);
    }
  }

  // Record automatic action for pattern learning
  private recordAutomaticAction(cardId: string, action: string, triggerEvent: ContextEvent, ruleType: string) {
    const patternEvent: PatternEvent = {
      type: 'context_response',
      timestamp: new Date(),
      data: {
        cardId,
        action,
        triggerEvent: triggerEvent.type,
        ruleType,
        confidence: triggerEvent.confidence || 1.0
      },
      contextState: {
        currentWPM: this.typingMetrics.wpm,
        sessionDuration: Date.now() - this.sessionStartTime.getTime(),
        timeOfDay: new Date().getHours(),
        documentLength: this.lastTextContent.length
      }
    };
    
    patternLearningEngine.recordEvent(patternEvent);
  }

  // Find currently active rule for a card
  private findActiveRule(cardId: string): CardExpansionRule | null {
    // This is a simplified implementation
    // In a real system, you'd track which rules are currently active
    return null;
  }

  // Update card state
  private updateCardState(cardId: string, action: CardExpansionRule['action'], duration?: number) {
    const cardState = this.cardStates.get(cardId);
    if (!cardState) return;
    
    let newState: CardState['currentState'];
    
    switch (action) {
      case 'expand':
        newState = 'expanded';
        break;
      case 'peek':
        newState = 'peek';
        break;
      case 'minimize':
        newState = 'minimized';
        break;
      case 'highlight':
        // For highlight, we don't change the state but could add visual effects
        return;
      default:
        return;
    }
    
    // Clear existing auto-revert timer
    if (cardState.autoRevertTimer) {
      clearTimeout(cardState.autoRevertTimer);
    }
    
    // Update state
    const updatedState: CardState = {
      ...cardState,
      currentState: newState,
      targetState: newState,
      lastChanged: new Date(),
      isUserOverride: false
    };
    
    // Set auto-revert timer if duration is specified
    if (duration) {
      updatedState.autoRevertTimer = setTimeout(() => {
        this.revertCardState(cardId);
      }, duration);
    }
    
    this.cardStates.set(cardId, updatedState);
    
    // Notify listeners
    this.onCardStateChange?.(cardId, updatedState);
  }

  // Revert card state to default
  private revertCardState(cardId: string) {
    const cardState = this.cardStates.get(cardId);
    if (!cardState || cardState.isUserOverride) return;
    
    // Determine default state
    const defaultState = cardId === 'ai' ? 'collapsed' : 'expanded';
    
    const updatedState: CardState = {
      ...cardState,
      currentState: defaultState,
      targetState: defaultState,
      lastChanged: new Date(),
      autoRevertTimer: undefined,
      isUserOverride: false
    };
    
    this.cardStates.set(cardId, updatedState);
    this.onCardStateChange?.(cardId, updatedState);
  }

  // Manual card state change (user override)
  setCardState(cardId: string, state: CardState['currentState'], isUserOverride = true) {
    const cardState = this.cardStates.get(cardId);
    if (!cardState) return;
    
    // Record user interaction for learning
    if (isUserOverride) {
      this.recordUserInteraction(cardId, state, cardState.currentState);
    }
    
    // Clear auto-revert timer
    if (cardState.autoRevertTimer) {
      clearTimeout(cardState.autoRevertTimer);
    }
    
    const updatedState: CardState = {
      ...cardState,
      currentState: state,
      targetState: state,
      lastChanged: new Date(),
      autoRevertTimer: undefined,
      isUserOverride
    };
    
    this.cardStates.set(cardId, updatedState);
    this.onCardStateChange?.(cardId, updatedState);
  }

  // Record user interaction for pattern learning
  private recordUserInteraction(cardId: string, newState: string, previousState: string) {
    const wasAutoAction = !this.cardStates.get(cardId)?.isUserOverride;
    
    const patternEvent: PatternEvent = {
      type: 'card_interaction',
      timestamp: new Date(),
      data: {
        cardId,
        userAction: newState === 'expanded' ? 'expand' : 'collapse',
        previousState,
        wasAutoAction
      },
      contextState: {
        currentWPM: this.typingMetrics.wpm,
        sessionDuration: Date.now() - this.sessionStartTime.getTime(),
        timeOfDay: new Date().getHours(),
        documentLength: this.lastTextContent.length
      }
    };
    
    patternLearningEngine.recordEvent(patternEvent);
  }

  // Get current card state
  getCardState(cardId: string): CardState | null {
    return this.cardStates.get(cardId) || null;
  }

  // Get all card states
  getAllCardStates(): Map<string, CardState> {
    return new Map(this.cardStates);
  }

  // Get current typing metrics
  getTypingMetrics(): TypingMetrics {
    return { ...this.typingMetrics };
  }

  // Get recent events
  getRecentEvents(count: number = 10): ContextEvent[] {
    return this.eventHistory.slice(0, count);
  }

  // Reset session (call when switching documents)
  resetSession() {
    // Record session metrics before resetting
    const sessionDuration = Date.now() - this.sessionStartTime.getTime();
    if (sessionDuration > 60000) { // Only record sessions longer than 1 minute
      this.recordSessionMetrics(sessionDuration);
    }
    
    this.keystrokeBuffer = [];
    this.eventHistory = [];
    this.lastTextContent = '';
    this.sessionStartTime = new Date();
    this.typingMetrics = {
      wpm: 0,
      averageWPM: 0,
      lastKeystroke: new Date(),
      pauseDuration: 0,
      pauseFrequency: 0,
      isTyping: false,
      sessionStartTime: new Date(),
      sessionDuration: 0,
      keystrokeBuffer: [],
      deletionCount: 0,
      backspaceCount: 0
    };
    
    // Reset card states to defaults
    this.initializeCardStates();
  }

  // Record session metrics for pattern learning
  private recordSessionMetrics(sessionDuration: number) {
    const productivity = this.calculateSessionProductivity();
    
    const patternEvent: PatternEvent = {
      type: 'session_metrics',
      timestamp: new Date(),
      data: {
        sessionDuration,
        totalKeystrokes: this.keystrokeBuffer.length,
        averageWPM: this.typingMetrics.averageWPM,
        productivity,
        timeOfDay: this.sessionStartTime.getHours(),
        textLength: this.lastTextContent.length
      },
      contextState: {
        currentWPM: this.typingMetrics.averageWPM,
        sessionDuration,
        timeOfDay: new Date().getHours(),
        documentLength: this.lastTextContent.length
      }
    };
    
    patternLearningEngine.recordEvent(patternEvent);
  }

  // Calculate session productivity score
  private calculateSessionProductivity(): number {
    const sessionMinutes = (Date.now() - this.sessionStartTime.getTime()) / 60000;
    const wordsWritten = Math.max(0, this.lastTextContent.length / 5); // Rough word count
    const avgWPM = this.typingMetrics.averageWPM;
    
    // Simple productivity calculation
    // Based on consistency of typing and actual output
    if (sessionMinutes < 5) return 0.5;
    
    const wordsPerMinute = wordsWritten / sessionMinutes;
    const normalizedScore = Math.min(1.0, wordsPerMinute / 20); // 20 WPM as baseline
    
    return normalizedScore;
  }

  // Get learning insights for user
  getLearningInsights() {
    return patternLearningEngine.getLearningInsights();
  }

  // Get user pattern for customization
  getUserPattern() {
    return patternLearningEngine.getUserPattern();
  }

  // Update user pattern
  updateUserPattern(updates: any) {
    patternLearningEngine.updatePattern(updates);
    this.userPattern = patternLearningEngine.getUserPattern();
    this.refreshPersonalizedRules();
  }

  // Reset learning data
  resetLearning() {
    patternLearningEngine.resetLearning();
    this.userPattern = patternLearningEngine.getUserPattern();
    this.refreshPersonalizedRules();
  }

  // Get current emotion state
  getCurrentEmotion(): EmotionMetrics | null {
    return this.currentEmotion;
  }

  // Get emotion confidence score
  getEmotionConfidence(): number {
    return this.currentEmotion?.confidence || 0;
  }

  // Set current genre for context
  setCurrentGenre(genre: string): void {
    this.currentGenre = genre;
    enhancedContextRulesEngine.setCurrentGenre(genre);
    console.log(`🎭 [CONTEXT_ENGINE] Genre set to: ${genre}`);
  }

  // Get current genre
  getCurrentGenre(): string | null {
    return this.currentGenre;
  }

  // Check if emotion is fresh (updated within last 5 minutes)
  isEmotionFresh(): boolean {
    if (!this.currentEmotion) return false;
    const timestamp = (this.currentEmotion as any).timestamp;
    if (!timestamp) return false;
    return Date.now() - timestamp < 300000; // 5 minutes
  }

  // Get emotion analysis result with insights
  getEmotionAnalysisResult(): EmotionAnalysisResult | null {
    if (!this.currentEmotion) return null;
    
    return {
      emotion: this.currentEmotion,
      confidence: this.currentEmotion.confidence || 0,
      insights: {
        primaryTriggers: [],
        recommendedActions: [],
        patternNotes: `Current session duration: ${Date.now() - this.sessionStartTime.getTime()}ms`
      }
    };
  }

  // Force emotion analysis update
  forceEmotionUpdate(): void {
    this.analyzeCurrentEmotion();
  }

  // Get performance metrics for external monitoring
  getPerformanceMetrics(): {
    sessionDuration: number;
    memoryUsage: { estimatedKB: number };
    performanceScore: number;
    optimization: {
      tabVisible: boolean;
      emotionFresh: boolean;
      bufferOptimized: boolean;
      cacheHitRate: 'CACHED' | 'FRESH';
    };
  } {
    const sessionDuration = Date.now() - this.sessionStartTime.getTime();
    const memoryUsage = this.calculateMemoryUsage();
    const performanceScore = this.calculatePerformanceScore();
    
    return {
      sessionDuration,
      memoryUsage,
      performanceScore,
      optimization: {
        tabVisible: this.isTabVisible,
        emotionFresh: this.isEmotionFresh(),
        bufferOptimized: this.keystrokeBuffer.length <= this.MAX_KEYSTROKE_BUFFER_SIZE,
        cacheHitRate: this.cachedWPM ? 'CACHED' : 'FRESH'
      }
    };
  }

  // Force performance optimization
  forcePerformanceOptimization(): void {
    console.log('🚀 [PERFORMANCE] Forcing performance optimization...');
    this.adaptivePerformanceTuning();
    this.performMemoryCleanup();
    this.logPerformanceMetrics();
  }

  // Cleanup
  destroy() {
    // Record final session metrics
    const sessionDuration = Date.now() - this.sessionStartTime.getTime();
    if (sessionDuration > 60000) {
      this.recordSessionMetrics(sessionDuration);
    }
    
    // Clear emotion update interval
    if (this.emotionUpdateInterval) {
      clearInterval(this.emotionUpdateInterval);
      this.emotionUpdateInterval = null;
    }
    
    // Clear all timers
    for (const cardState of this.cardStates.values()) {
      if (cardState.autoRevertTimer) {
        clearTimeout(cardState.autoRevertTimer);
      }
    }
    
    this.cardStates.clear();
    this.eventHistory = [];
    this.keystrokeBuffer = [];
    this.currentEmotion = null;
  }
}

// Export singleton instance
export const contextAwarenessEngine = ContextAwarenessEngine.getInstance();