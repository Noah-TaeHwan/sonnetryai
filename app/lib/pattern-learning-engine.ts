import type { ContextEvent, TypingMetrics, CardState } from './context-awareness-engine';
import type { EmotionMetrics, EmotionSentiment, WritingFlow, FocusState } from '~/types/emotion.types';

export interface UserPattern {
  userId?: string;
  typingProfile: {
    averageWPM: number;
    fastTypingThreshold: number; // WPM threshold for "fast typing"
    preferredWorkingHours: { start: number; end: number }; // 0-23
    commonPauseDuration: number; // ms
    typingBurstPattern: number; // average typing session length
  };
  cardPreferences: {
    [cardId: string]: {
      preferredState: CardState['currentState'];
      autoExpandFrequency: number; // 0-1, how often user expands this card
      manualOverrideFrequency: number; // 0-1, how often user overrides auto actions
      contextSensitivity: number; // 0-1, how sensitive to context changes
    };
  };
  workingPattern: {
    peakProductivityHours: number[]; // hours when most productive
    preferredSessionLength: number; // minutes
    breakPatterns: number[]; // typical break durations in minutes
    focusThreshold: number; // WPM threshold for "focused" state
  };
  contextPreferences: {
    characterMentionSensitivity: number; // 0-1
    typingSpeedAdaptation: number; // 0-1, how much to adapt to typing speed
    pauseDetectionSensitivity: number; // 0-1
    environmentalFactors: {
      timeOfDay: boolean; // consider time of day in decisions
      sessionLength: boolean; // consider session length
      textLength: boolean; // consider document length
    };
  };
  learningMetrics: {
    sessionsTracked: number;
    lastUpdated: Date;
    confidenceScore: number; // 0-1, how confident we are in the patterns
    adaptationRate: number; // 0-1, how quickly to adapt to new patterns
  };
  
  // 감정 패턴 학습 데이터
  emotionPatterns: {
    emotionHistory: EmotionEvent[];
    emotionTriggers: { [trigger: string]: EmotionSentiment };
    emotionalWritingStates: EmotionWritingProfile;
    personalEmotionRules: PersonalEmotionRule[];
    emotionLearningMetrics: {
      totalEmotionEvents: number;
      emotionPredictionAccuracy: number;
      lastEmotionAnalysis: Date;
      dominantEmotions: EmotionSentiment[];
    };
  };
}

export interface PatternEvent {
  type: 'card_interaction' | 'typing_behavior' | 'context_response' | 'session_metrics' | 'emotion_event' | 'emotion_feedback';
  timestamp: Date;
  data: any;
  userAction?: 'expand' | 'collapse' | 'override' | 'ignore' | 'emotion_helpful' | 'emotion_disruptive';
  contextState: {
    currentWPM: number;
    sessionDuration: number;
    timeOfDay: number;
    documentLength: number;
    emotionContext?: EmotionMetrics;
  };
}

// 감정 관련 새로운 인터페이스들
export interface EmotionEvent {
  emotion: EmotionMetrics;
  timestamp: Date;
  context: WritingContext;
  userResponse?: 'helpful' | 'disruptive' | 'neutral';
  triggeredRules: string[];
}

export interface WritingContext {
  timeOfDay: number;
  sessionDuration: number;
  documentLength: number;
  genre?: string;
  textContent: string;
  writingMode: 'creative' | 'editing' | 'review';
}

export interface EmotionWritingProfile {
  optimalEmotionStates: {
    creative: EmotionSentiment[];
    editing: EmotionSentiment[];
    review: EmotionSentiment[];
  };
  emotionProductivityMap: {
    [emotion in EmotionSentiment]: {
      averageWPM: number;
      qualityScore: number;
      sustainabilityMinutes: number;
    };
  };
  emotionTriggerPatterns: {
    positiveStimuli: string[];
    negativeStimuli: string[];
    neutralFactors: string[];
  };
}

export interface PersonalEmotionRule {
  id: string;
  name: string;
  triggerEmotion: EmotionSentiment;
  triggerFlow: WritingFlow;
  triggerFocus: FocusState;
  action: {
    cardBehaviors: { [cardId: string]: string };
    recommendations: string[];
    duration: number;
  };
  effectiveness: number; // 0-1
  usageCount: number;
  lastUsed: Date;
}

export class PatternLearningEngine {
  private static instance: PatternLearningEngine;
  private userPattern: UserPattern;
  private eventHistory: PatternEvent[] = [];
  private readonly STORAGE_KEY = 'sonnetry_user_pattern';
  private readonly MAX_EVENTS = 1000;

  static getInstance(): PatternLearningEngine {
    if (!PatternLearningEngine.instance) {
      PatternLearningEngine.instance = new PatternLearningEngine();
    }
    return PatternLearningEngine.instance;
  }

  constructor() {
    this.userPattern = this.loadUserPattern() || this.createDefaultPattern();
  }

  // Create default user pattern
  private createDefaultPattern(): UserPattern {
    return {
      typingProfile: {
        averageWPM: 40,
        fastTypingThreshold: 60,
        preferredWorkingHours: { start: 9, end: 17 },
        commonPauseDuration: 5000,
        typingBurstPattern: 300000 // 5 minutes
      },
      cardPreferences: {
        writing: {
          preferredState: 'expanded',
          autoExpandFrequency: 0.8,
          manualOverrideFrequency: 0.2,
          contextSensitivity: 0.7
        },
        story: {
          preferredState: 'expanded', 
          autoExpandFrequency: 0.6,
          manualOverrideFrequency: 0.3,
          contextSensitivity: 0.9
        },
        ai: {
          preferredState: 'collapsed',
          autoExpandFrequency: 0.3,
          manualOverrideFrequency: 0.4,
          contextSensitivity: 0.5
        }
      },
      workingPattern: {
        peakProductivityHours: [10, 11, 14, 15],
        preferredSessionLength: 45,
        breakPatterns: [5, 15, 30],
        focusThreshold: 50
      },
      contextPreferences: {
        characterMentionSensitivity: 0.8,
        typingSpeedAdaptation: 0.7,
        pauseDetectionSensitivity: 0.6,
        environmentalFactors: {
          timeOfDay: true,
          sessionLength: true,
          textLength: false
        }
      },
      learningMetrics: {
        sessionsTracked: 0,
        lastUpdated: new Date(),
        confidenceScore: 0.1,
        adaptationRate: 0.1
      },
      emotionPatterns: {
        emotionHistory: [],
        emotionTriggers: {},
        emotionalWritingStates: {
          optimalEmotionStates: {
            creative: ['positive', 'neutral'],
            editing: ['neutral', 'positive'],
            review: ['neutral']
          },
          emotionProductivityMap: {
            positive: { averageWPM: 45, qualityScore: 0.8, sustainabilityMinutes: 60 },
            negative: { averageWPM: 30, qualityScore: 0.6, sustainabilityMinutes: 30 },
            neutral: { averageWPM: 40, qualityScore: 0.7, sustainabilityMinutes: 45 },
            mixed: { averageWPM: 35, qualityScore: 0.65, sustainabilityMinutes: 40 }
          },
          emotionTriggerPatterns: {
            positiveStimuli: ['완성', '좋은', '성공', '진전'],
            negativeStimuli: ['막힘', '어려움', '실패', '좌절'],
            neutralFactors: ['시간', '길이', '구조']
          }
        },
        personalEmotionRules: [],
        emotionLearningMetrics: {
          totalEmotionEvents: 0,
          emotionPredictionAccuracy: 0.5,
          lastEmotionAnalysis: new Date(),
          dominantEmotions: ['neutral']
        }
      }
    };
  }

  // Load user pattern from storage
  private loadUserPattern(): UserPattern | null {
    try {
      // SSR 환경 체크
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (stored) {
          const pattern = JSON.parse(stored);
          // Convert date strings back to Date objects
          pattern.learningMetrics.lastUpdated = new Date(pattern.learningMetrics.lastUpdated);
          return pattern;
        }
      }
    } catch (error) {
      console.error('Error loading user pattern:', error);
    }
    return null;
  }

  // Save user pattern to storage
  private saveUserPattern(): void {
    try {
      // SSR 환경 체크
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.userPattern));
      }
    } catch (error) {
      console.error('Error saving user pattern:', error);
    }
  }

  // Record a pattern event
  recordEvent(event: PatternEvent): void {
    this.eventHistory.unshift(event);
    
    // Keep only recent events
    if (this.eventHistory.length > this.MAX_EVENTS) {
      this.eventHistory = this.eventHistory.slice(0, this.MAX_EVENTS);
    }

    // Process the event for learning
    this.processEventForLearning(event);
  }

  // Process event for pattern learning
  private processEventForLearning(event: PatternEvent): void {
    switch (event.type) {
      case 'card_interaction':
        this.learnCardPreferences(event);
        break;
      case 'typing_behavior':
        this.learnTypingProfile(event);
        break;
      case 'context_response':
        this.learnContextPreferences(event);
        break;
      case 'session_metrics':
        this.learnWorkingPattern(event);
        break;
      case 'emotion_event':
        this.learnEmotionPatterns(event);
        break;
      case 'emotion_feedback':
        this.processEmotionFeedback(event);
        break;
    }

    // Update confidence and save
    this.updateConfidenceScore();
    this.saveUserPattern();
  }

  // Learn card preferences from user interactions
  private learnCardPreferences(event: PatternEvent): void {
    const { cardId, userAction } = event.data;
    const cardPref = this.userPattern.cardPreferences[cardId];
    
    if (!cardPref) return;

    const adaptationRate = this.userPattern.learningMetrics.adaptationRate;

    switch (userAction) {
      case 'expand':
        // User prefers this card expanded
        cardPref.autoExpandFrequency = this.adaptValue(
          cardPref.autoExpandFrequency, 
          1.0, 
          adaptationRate
        );
        if (event.data.wasAutoAction) {
          cardPref.contextSensitivity = this.adaptValue(
            cardPref.contextSensitivity,
            1.0,
            adaptationRate * 0.5
          );
        }
        break;
        
      case 'collapse':
        cardPref.autoExpandFrequency = this.adaptValue(
          cardPref.autoExpandFrequency,
          0.0,
          adaptationRate
        );
        break;
        
      case 'override':
        // User overrode an auto action - increase override frequency
        cardPref.manualOverrideFrequency = this.adaptValue(
          cardPref.manualOverrideFrequency,
          1.0,
          adaptationRate
        );
        // Decrease context sensitivity for this card
        cardPref.contextSensitivity = this.adaptValue(
          cardPref.contextSensitivity,
          0.0,
          adaptationRate * 0.3
        );
        break;
    }
  }

  // Learn typing profile patterns
  private learnTypingProfile(event: PatternEvent): void {
    const { wpm, sessionDuration, pauseDuration } = event.data;
    const profile = this.userPattern.typingProfile;
    const adaptationRate = this.userPattern.learningMetrics.adaptationRate;

    // Adapt average WPM
    profile.averageWPM = this.adaptValue(profile.averageWPM, wpm, adaptationRate * 0.1);
    
    // Adapt fast typing threshold
    if (wpm > profile.fastTypingThreshold) {
      profile.fastTypingThreshold = this.adaptValue(
        profile.fastTypingThreshold,
        wpm * 0.8, // Set threshold slightly below this fast typing
        adaptationRate * 0.2
      );
    }

    // Learn common pause duration
    if (pauseDuration > 1000) { // Only consider significant pauses
      profile.commonPauseDuration = this.adaptValue(
        profile.commonPauseDuration,
        pauseDuration,
        adaptationRate * 0.1
      );
    }

    // Learn typing burst pattern
    if (sessionDuration > 60000) { // At least 1 minute
      profile.typingBurstPattern = this.adaptValue(
        profile.typingBurstPattern,
        sessionDuration,
        adaptationRate * 0.05
      );
    }
  }

  // Learn context preferences
  private learnContextPreferences(event: PatternEvent): void {
    const { eventType, userResponse, confidence } = event.data;
    const prefs = this.userPattern.contextPreferences;
    const adaptationRate = this.userPattern.learningMetrics.adaptationRate;

    if (eventType === 'character_mention') {
      // If user responded positively to character mention detection
      if (userResponse === 'positive') {
        prefs.characterMentionSensitivity = this.adaptValue(
          prefs.characterMentionSensitivity,
          confidence,
          adaptationRate * 0.3
        );
      } else if (userResponse === 'negative') {
        prefs.characterMentionSensitivity = this.adaptValue(
          prefs.characterMentionSensitivity,
          Math.max(0.1, confidence - 0.2),
          adaptationRate * 0.2
        );
      }
    }
  }

  // Learn working patterns
  private learnWorkingPattern(event: PatternEvent): void {
    const { timeOfDay, sessionLength, productivity } = event.data;
    const pattern = this.userPattern.workingPattern;
    const adaptationRate = this.userPattern.learningMetrics.adaptationRate;

    // Learn peak productivity hours
    if (productivity > 0.7) { // High productivity session
      const hour = new Date(event.timestamp).getHours();
      if (!pattern.peakProductivityHours.includes(hour)) {
        pattern.peakProductivityHours.push(hour);
      }
    }

    // Learn preferred session length
    if (sessionLength > 300000) { // At least 5 minutes
      pattern.preferredSessionLength = this.adaptValue(
        pattern.preferredSessionLength,
        sessionLength / 60000, // Convert to minutes
        adaptationRate * 0.1
      );
    }
  }

  // Adaptive value adjustment with learning rate
  private adaptValue(current: number, target: number, rate: number): number {
    return current + (target - current) * rate;
  }

  // Update confidence score based on data quality and quantity
  private updateConfidenceScore(): void {
    const metrics = this.userPattern.learningMetrics;
    metrics.sessionsTracked++;
    metrics.lastUpdated = new Date();

    // Increase confidence based on number of sessions tracked
    const sessionFactor = Math.min(1.0, metrics.sessionsTracked / 100);
    
    // Consider consistency in patterns
    const consistencyFactor = this.calculatePatternConsistency();
    
    metrics.confidenceScore = Math.min(1.0, sessionFactor * 0.7 + consistencyFactor * 0.3);
    
    // Adjust adaptation rate based on confidence
    // Higher confidence = slower adaptation (more stable patterns)
    metrics.adaptationRate = Math.max(0.05, 0.2 - (metrics.confidenceScore * 0.15));
  }

  // Calculate pattern consistency score
  private calculatePatternConsistency(): number {
    // This is a simplified implementation
    // In a real system, you'd analyze variance in user behaviors
    const recentEvents = this.eventHistory.slice(0, 50);
    if (recentEvents.length < 10) return 0.1;

    // Calculate consistency in card interactions
    const cardInteractions = recentEvents.filter(e => e.type === 'card_interaction');
    if (cardInteractions.length === 0) return 0.5;

    // Simplified consistency measure
    return Math.min(1.0, cardInteractions.length / 20);
  }

  // Generate personalized rules based on learned patterns
  generatePersonalizedRules(): any[] {
    const pattern = this.userPattern;
    const rules = [];

    // Generate typing speed rules based on user's profile
    rules.push({
      cardId: 'all',
      trigger: 'typing_speed_change',
      condition: (event: any, metrics: TypingMetrics) => 
        metrics.wpm > pattern.typingProfile.fastTypingThreshold,
      action: 'minimize',
      priority: 'medium',
      confidence: pattern.learningMetrics.confidenceScore
    });

    // Generate character mention rules based on sensitivity
    if (pattern.contextPreferences.characterMentionSensitivity > 0.5) {
      rules.push({
        cardId: 'story',
        trigger: 'character_mention',
        condition: (event: any) => 
          event.confidence > (1 - pattern.contextPreferences.characterMentionSensitivity),
        action: 'expand',
        duration: 30000,
        priority: 'high',
        confidence: pattern.learningMetrics.confidenceScore
      });
    }

    // Generate time-based rules if user has consistent working hours
    if (pattern.contextPreferences.environmentalFactors.timeOfDay) {
      const currentHour = new Date().getHours();
      const isPeakHour = pattern.workingPattern.peakProductivityHours.includes(currentHour);
      
      if (isPeakHour) {
        rules.push({
          cardId: 'ai',
          trigger: 'pause_detected',
          condition: (event: any, metrics: TypingMetrics) => 
            metrics.pauseDuration > pattern.typingProfile.commonPauseDuration,
          action: 'peek',
          duration: 10000,
          priority: 'low',
          confidence: pattern.learningMetrics.confidenceScore
        });
      }
    }

    return rules.filter(rule => rule.confidence > 0.3); // Only use rules we're confident about
  }

  // Get current user pattern
  getUserPattern(): UserPattern {
    return { ...this.userPattern };
  }

  // Update specific pattern values (for user customization)
  updatePattern(updates: Partial<UserPattern>): void {
    this.userPattern = { ...this.userPattern, ...updates };
    this.saveUserPattern();
  }

  // Reset learning data (for testing or user request)
  resetLearning(): void {
    this.userPattern = this.createDefaultPattern();
    this.eventHistory = [];
    this.saveUserPattern();
  }

  // Get learning insights for user
  getLearningInsights(): any {
    const pattern = this.userPattern;
    
    return {
      typingProfile: {
        averageWPM: Math.round(pattern.typingProfile.averageWPM),
        typingStyle: pattern.typingProfile.averageWPM > 50 ? 'fast' : 
                     pattern.typingProfile.averageWPM > 30 ? 'moderate' : 'careful',
        focusLevel: pattern.workingPattern.focusThreshold > pattern.typingProfile.averageWPM ? 'high' : 'normal'
      },
      productivity: {
        peakHours: pattern.workingPattern.peakProductivityHours,
        preferredSessionLength: `${Math.round(pattern.workingPattern.preferredSessionLength)} minutes`,
        adaptabilityScore: Math.round(pattern.contextPreferences.typingSpeedAdaptation * 100)
      },
      preferences: {
        mostUsedCard: this.getMostPreferredCard(),
        contextSensitivity: Math.round(pattern.contextPreferences.characterMentionSensitivity * 100),
        overrideFrequency: this.getAverageOverrideFrequency()
      },
      confidence: {
        score: Math.round(pattern.learningMetrics.confidenceScore * 100),
        sessionsTracked: pattern.learningMetrics.sessionsTracked,
        lastUpdated: pattern.learningMetrics.lastUpdated
      }
    };
  }

  // Helper methods
  private getMostPreferredCard(): string {
    let maxFreq = 0;
    let mostPreferred = 'writing';
    
    for (const [cardId, prefs] of Object.entries(this.userPattern.cardPreferences)) {
      if (prefs.autoExpandFrequency > maxFreq) {
        maxFreq = prefs.autoExpandFrequency;
        mostPreferred = cardId;
      }
    }
    
    return mostPreferred;
  }

  private getAverageOverrideFrequency(): number {
    const frequencies = Object.values(this.userPattern.cardPreferences)
      .map(p => p.manualOverrideFrequency);
    const average = frequencies.reduce((a, b) => a + b, 0) / frequencies.length;
    return Math.round(average * 100);
  }

  // 감정 학습 메서드들
  
  // 감정 이벤트 기록
  recordEmotionEvent(emotionEvent: EmotionEvent): void {
    const patterns = this.userPattern.emotionPatterns;
    
    // 감정 히스토리에 추가
    patterns.emotionHistory.unshift(emotionEvent);
    
    // 최대 500개 이벤트만 보관
    if (patterns.emotionHistory.length > 500) {
      patterns.emotionHistory = patterns.emotionHistory.slice(0, 500);
    }
    
    // 감정 학습 메트릭 업데이트
    patterns.emotionLearningMetrics.totalEmotionEvents++;
    patterns.emotionLearningMetrics.lastEmotionAnalysis = new Date();
    
    // 패턴 이벤트로 기록
    const patternEvent: PatternEvent = {
      type: 'emotion_event',
      timestamp: new Date(),
      data: {
        emotion: emotionEvent.emotion,
        context: emotionEvent.context,
        triggeredRules: emotionEvent.triggeredRules
      },
      contextState: {
        currentWPM: emotionEvent.context.textContent.length / (emotionEvent.context.sessionDuration / 60000) || 0,
        sessionDuration: emotionEvent.context.sessionDuration,
        timeOfDay: emotionEvent.context.timeOfDay,
        documentLength: emotionEvent.context.documentLength,
        emotionContext: emotionEvent.emotion
      }
    };
    
    this.recordEvent(patternEvent);
    this.analyzeEmotionPatterns();
  }
  
  // 감정 패턴 분석
  private analyzeEmotionPatterns(): void {
    const patterns = this.userPattern.emotionPatterns;
    const recentEmotions = patterns.emotionHistory.slice(0, 50);
    
    if (recentEmotions.length < 5) return;
    
    // 지배적 감정 분석
    const emotionCounts = recentEmotions.reduce((acc, event) => {
      const sentiment = event.emotion.sentiment;
      acc[sentiment] = (acc[sentiment] || 0) + 1;
      return acc;
    }, {} as Record<EmotionSentiment, number>);
    
    patterns.emotionLearningMetrics.dominantEmotions = Object.entries(emotionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2)
      .map(([emotion]) => emotion as EmotionSentiment);
    
    // 감정별 생산성 맵 업데이트
    this.updateEmotionProductivityMap(recentEmotions);
    
    // 감정 트리거 패턴 학습
    this.learnEmotionTriggers(recentEmotions);
    
    // 개인화된 감정 규칙 생성
    this.generatePersonalEmotionRules();
  }
  
  // 감정별 생산성 맵 업데이트
  private updateEmotionProductivityMap(emotionEvents: EmotionEvent[]): void {
    const productivityMap = this.userPattern.emotionPatterns.emotionalWritingStates.emotionProductivityMap;
    const adaptationRate = this.userPattern.learningMetrics.adaptationRate;
    
    emotionEvents.forEach(event => {
      const sentiment = event.emotion.sentiment;
      const currentMap = productivityMap[sentiment];
      
      // WPM 계산 (대략적)
      const textLength = event.context.textContent.length;
      const sessionMinutes = event.context.sessionDuration / 60000;
      const estimatedWPM = sessionMinutes > 0 ? (textLength / 5) / sessionMinutes : 0;
      
      if (estimatedWPM > 0 && estimatedWPM < 200) { // 합리적인 범위 내에서만
        currentMap.averageWPM = this.adaptValue(
          currentMap.averageWPM,
          estimatedWPM,
          adaptationRate * 0.1
        );
      }
      
      // 품질 점수 추정 (감정 강도와 쓰기 흐름 기반)
      const qualityScore = this.estimateQualityScore(event.emotion);
      currentMap.qualityScore = this.adaptValue(
        currentMap.qualityScore,
        qualityScore,
        adaptationRate * 0.1
      );
      
      // 지속가능성 추정
      if (sessionMinutes > 5) { // 5분 이상 세션만 고려
        const sustainability = Math.min(120, sessionMinutes); // 최대 120분
        currentMap.sustainabilityMinutes = this.adaptValue(
          currentMap.sustainabilityMinutes,
          sustainability,
          adaptationRate * 0.05
        );
      }
    });
  }
  
  // 품질 점수 추정
  private estimateQualityScore(emotion: EmotionMetrics): number {
    let score = 0.7; // 기본 점수
    
    // 감정에 따른 조정
    switch (emotion.sentiment) {
      case 'positive':
        score += 0.1;
        break;
      case 'negative':
        score -= 0.1;
        break;
      case 'mixed':
        score -= 0.05;
        break;
    }
    
    // 쓰기 흐름에 따른 조정
    switch (emotion.writingFlow) {
      case 'smooth':
      case 'inspired':
        score += 0.1;
        break;
      case 'blocked':
      case 'hesitant':
        score -= 0.15;
        break;
      case 'rushed':
        score -= 0.05;
        break;
    }
    
    // 집중 상태에 따른 조정
    switch (emotion.focusState) {
      case 'deep_focus':
        score += 0.15;
        break;
      case 'focused':
        score += 0.05;
        break;
      case 'distracted':
        score -= 0.1;
        break;
    }
    
    return Math.max(0.1, Math.min(1.0, score));
  }
  
  // 감정 트리거 학습
  private learnEmotionTriggers(emotionEvents: EmotionEvent[]): void {
    const triggerPatterns = this.userPattern.emotionPatterns.emotionalWritingStates.emotionTriggerPatterns;
    
    emotionEvents.forEach(event => {
      const words = event.context.textContent.toLowerCase().split(/\s+/);
      const sentiment = event.emotion.sentiment;
      
      words.forEach(word => {
        if (word.length > 2) { // 의미있는 단어만
          if (sentiment === 'positive' && !triggerPatterns.positiveStimuli.includes(word)) {
            if (Math.random() < 0.1) { // 10% 확률로 새 단어 추가
              triggerPatterns.positiveStimuli.push(word);
            }
          } else if (sentiment === 'negative' && !triggerPatterns.negativeStimuli.includes(word)) {
            if (Math.random() < 0.1) {
              triggerPatterns.negativeStimuli.push(word);
            }
          }
        }
      });
    });
    
    // 리스트 크기 제한
    triggerPatterns.positiveStimuli = triggerPatterns.positiveStimuli.slice(0, 50);
    triggerPatterns.negativeStimuli = triggerPatterns.negativeStimuli.slice(0, 50);
  }
  
  // 개인화된 감정 규칙 생성
  private generatePersonalEmotionRules(): void {
    const patterns = this.userPattern.emotionPatterns;
    const confidence = this.userPattern.learningMetrics.confidenceScore;
    
    if (confidence < 0.3) return; // 신뢰도가 낮으면 규칙 생성 안함
    
    const newRules: PersonalEmotionRule[] = [];
    
    // 생산성이 높은 감정 상태에 대한 규칙
    Object.entries(patterns.emotionalWritingStates.emotionProductivityMap).forEach(([emotion, stats]) => {
      if (stats.averageWPM > 40 && stats.qualityScore > 0.7) {
        newRules.push({
          id: `high_productivity_${emotion}`,
          name: `${emotion} 상태 생산성 최적화`,
          triggerEmotion: emotion as EmotionSentiment,
          triggerFlow: 'smooth',
          triggerFocus: 'focused',
          action: {
            cardBehaviors: {
              writing: 'peek',
              ai: 'minimize'
            },
            recommendations: [`${emotion} 감정 상태를 유지하세요`],
            duration: stats.sustainabilityMinutes * 60000
          },
          effectiveness: confidence,
          usageCount: 0,
          lastUsed: new Date()
        });
      }
    });
    
    // 부정적 감정에 대한 지원 규칙
    if (patterns.emotionLearningMetrics.dominantEmotions.includes('negative')) {
      newRules.push({
        id: 'negative_emotion_support',
        name: '부정적 감정 상태 지원',
        triggerEmotion: 'negative',
        triggerFlow: 'blocked',
        triggerFocus: 'distracted',
        action: {
          cardBehaviors: {
            ai: 'expand',
            story: 'peek'
          },
          recommendations: ['잠시 휴식을 취해보세요', 'AI 도움을 받아보시겠어요?'],
          duration: 300000 // 5분
        },
        effectiveness: confidence * 0.8,
        usageCount: 0,
        lastUsed: new Date()
      });
    }
    
    // 기존 규칙과 중복되지 않는 새 규칙만 추가
    const existingIds = patterns.personalEmotionRules.map(rule => rule.id);
    const filteredRules = newRules.filter(rule => !existingIds.includes(rule.id));
    
    patterns.personalEmotionRules.push(...filteredRules);
    
    // 규칙 수 제한 (최대 20개)
    if (patterns.personalEmotionRules.length > 20) {
      patterns.personalEmotionRules = patterns.personalEmotionRules
        .sort((a, b) => b.effectiveness - a.effectiveness)
        .slice(0, 20);
    }
  }
  
  // 감정 패턴 학습 (이벤트 처리에서 호출)
  private learnEmotionPatterns(event: PatternEvent): void {
    const emotionData = event.data;
    const patterns = this.userPattern.emotionPatterns;
    
    // 감정 히스토리 업데이트 (이미 recordEmotionEvent에서 처리됨)
    // 여기서는 추가적인 패턴 분석만 수행
    
    this.analyzeEmotionPatterns();
  }
  
  // 감정 피드백 처리
  private processEmotionFeedback(event: PatternEvent): void {
    const { ruleId, feedback, emotionEventId } = event.data;
    const patterns = this.userPattern.emotionPatterns;
    
    // 해당 규칙의 효과성 업데이트
    const rule = patterns.personalEmotionRules.find(r => r.id === ruleId);
    if (rule) {
      const adaptationRate = this.userPattern.learningMetrics.adaptationRate;
      
      switch (feedback) {
        case 'helpful':
          rule.effectiveness = this.adaptValue(rule.effectiveness, 1.0, adaptationRate);
          rule.usageCount++;
          break;
        case 'disruptive':
          rule.effectiveness = this.adaptValue(rule.effectiveness, 0.0, adaptationRate);
          break;
        case 'neutral':
          // 중립적 피드백은 효과성에 미미한 영향
          rule.effectiveness = this.adaptValue(rule.effectiveness, 0.5, adaptationRate * 0.1);
          break;
      }
      
      rule.lastUsed = new Date();
    }
    
    // 감정 이벤트에 피드백 업데이트
    const emotionEvent = patterns.emotionHistory.find(e => 
      e.timestamp.getTime() === new Date(emotionEventId).getTime()
    );
    if (emotionEvent) {
      emotionEvent.userResponse = feedback;
    }
    
    // 예측 정확도 업데이트
    this.updateEmotionPredictionAccuracy();
  }
  
  // 감정 예측 정확도 업데이트
  private updateEmotionPredictionAccuracy(): void {
    const patterns = this.userPattern.emotionPatterns;
    const recentEvents = patterns.emotionHistory.slice(0, 50);
    const eventsWithFeedback = recentEvents.filter(e => e.userResponse);
    
    if (eventsWithFeedback.length < 5) return;
    
    const helpfulCount = eventsWithFeedback.filter(e => e.userResponse === 'helpful').length;
    const accuracy = helpfulCount / eventsWithFeedback.length;
    
    const adaptationRate = this.userPattern.learningMetrics.adaptationRate;
    patterns.emotionLearningMetrics.emotionPredictionAccuracy = this.adaptValue(
      patterns.emotionLearningMetrics.emotionPredictionAccuracy,
      accuracy,
      adaptationRate
    );
  }
  
  // 감정 학습 인사이트 가져오기
  getEmotionLearningInsights(): any {
    const patterns = this.userPattern.emotionPatterns;
    const productivityMap = patterns.emotionalWritingStates.emotionProductivityMap;
    
    return {
      dominantEmotions: patterns.emotionLearningMetrics.dominantEmotions,
      totalEvents: patterns.emotionLearningMetrics.totalEmotionEvents,
      predictionAccuracy: Math.round(patterns.emotionLearningMetrics.emotionPredictionAccuracy * 100),
      personalRules: patterns.personalEmotionRules.length,
      emotionProductivity: Object.entries(productivityMap).map(([emotion, stats]) => ({
        emotion,
        averageWPM: Math.round(stats.averageWPM),
        qualityScore: Math.round(stats.qualityScore * 100),
        sustainabilityMinutes: Math.round(stats.sustainabilityMinutes)
      })),
      optimalStates: patterns.emotionalWritingStates.optimalEmotionStates,
      lastAnalysis: patterns.emotionLearningMetrics.lastEmotionAnalysis
    };
  }
  
  // 현재 활성 감정 규칙 가져오기
  getActiveEmotionRules(): PersonalEmotionRule[] {
    return this.userPattern.emotionPatterns.personalEmotionRules
      .filter(rule => rule.effectiveness > 0.3)
      .sort((a, b) => b.effectiveness - a.effectiveness);
  }
}

// Export singleton instance
export const patternLearningEngine = PatternLearningEngine.getInstance();