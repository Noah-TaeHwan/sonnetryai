// User Writing Style Learning and Profiling System
import type { WritingStyleProfile, DialogueStyle, DescriptionStyle, ActionStyle, GhostTextSuggestion, WritingContext } from './ghost-text-engine';

export interface StyleFeedback {
  suggestionId: string;
  suggestion: GhostTextSuggestion;
  context: WritingContext;
  accepted: boolean;
  timestamp: Date;
  partialAcceptance?: {
    acceptedPortion: string;
    rejectedPortion: string;
  };
}

export interface StylePattern {
  pattern: string;
  frequency: number;
  acceptanceRate: number;
  contexts: string[]; // Scene types where this pattern appears
  lastUsed: Date;
}

export interface StyleAnalysis {
  averageSentenceLength: number;
  vocabularyComplexity: number;
  preferredTense: 'present' | 'past';
  formalityLevel: number; // 0-1 scale
  emotionalIntensity: number; // 0-1 scale
  dialogueCharacteristics: {
    averageLength: number;
    formalityLevel: number;
    emotionalIntensity: number;
  };
  descriptionCharacteristics: {
    detailLevel: number;
    sensoryFocus: string[];
    metaphorUsage: number;
  };
  actionCharacteristics: {
    pacing: 'fast' | 'moderate' | 'slow';
    verbTense: 'present' | 'past';
    sentenceStructure: 'simple' | 'complex';
  };
}

export class UserStyleProfiler {
  private feedbackHistory: StyleFeedback[] = [];
  private stylePatterns = new Map<string, StylePattern>();
  private userProfile: WritingStyleProfile;
  private userId: string;
  private analysisCache = new Map<string, StyleAnalysis>();

  constructor(userId: string, initialProfile?: Partial<WritingStyleProfile>) {
    this.userId = userId;
    this.userProfile = {
      averageSentenceLength: 15,
      vocabularyLevel: 'moderate',
      tonePreference: 'casual',
      genreStyle: {
        dialogue: {
          averageLength: 10,
          formalityLevel: 0.5,
          emotionalIntensity: 0.6
        },
        description: {
          detailLevel: 0.7,
          sensoryFocus: ['visual', 'auditory'],
          metaphorUsage: 0.3
        },
        action: {
          pacing: 'moderate',
          verbTense: 'past',
          sentenceStructure: 'simple'
        }
      },
      favoriteExpressions: [],
      avoidedPhrases: [],
      characterVoiceConsistency: 0.7,
      ...initialProfile
    };

    this.loadFromStorage();
  }

  /**
   * Record user feedback on a suggestion
   */
  recordFeedback(
    suggestionId: string,
    suggestion: GhostTextSuggestion,
    context: WritingContext,
    accepted: boolean,
    partialAcceptance?: { acceptedPortion: string; rejectedPortion: string }
  ): void {
    const feedback: StyleFeedback = {
      suggestionId,
      suggestion,
      context,
      accepted,
      timestamp: new Date(),
      partialAcceptance
    };

    this.feedbackHistory.push(feedback);

    // Keep only last 1000 feedback entries
    if (this.feedbackHistory.length > 1000) {
      this.feedbackHistory = this.feedbackHistory.slice(-1000);
    }

    // Update style patterns
    this.updateStylePatterns(feedback);

    // Update user profile
    this.updateUserProfile();

    // Save to storage
    this.saveToStorage();
  }

  /**
   * Generate personalized prompt based on learned style
   */
  generatePersonalizedPrompt(context: WritingContext): string {
    const basePrompt = this.buildBasePrompt(context);
    const styleGuidance = this.buildStyleGuidance(context);
    const patternGuidance = this.buildPatternGuidance(context);

    return `${basePrompt}

## 작가 스타일 프로필
${styleGuidance}

## 선호 패턴
${patternGuidance}

위 스타일과 패턴을 반영하여 자연스럽고 일관된 제안을 해주세요.`;
  }

  /**
   * Get current user style profile
   */
  getStyleProfile(): WritingStyleProfile {
    return { ...this.userProfile };
  }

  /**
   * Get style learning statistics
   */
  getStyleStats(): {
    totalFeedback: number;
    acceptanceRate: number;
    topPatterns: StylePattern[];
    styleEvolution: Array<{
      date: Date;
      averageSentenceLength: number;
      acceptanceRate: number;
    }>;
    genrePreferences: Record<string, number>;
  } {
    const totalFeedback = this.feedbackHistory.length;
    const acceptedFeedback = this.feedbackHistory.filter(f => f.accepted).length;
    const acceptanceRate = totalFeedback > 0 ? acceptedFeedback / totalFeedback : 0;

    // Get top patterns by acceptance rate
    const topPatterns = Array.from(this.stylePatterns.values())
      .sort((a, b) => b.acceptanceRate - a.acceptanceRate)
      .slice(0, 10);

    // Calculate style evolution over time
    const styleEvolution = this.calculateStyleEvolution();

    // Calculate genre preferences
    const genrePreferences = this.calculateGenrePreferences();

    return {
      totalFeedback,
      acceptanceRate,
      topPatterns,
      styleEvolution,
      genrePreferences
    };
  }

  /**
   * Predict acceptance probability for a suggestion
   */
  predictAcceptance(suggestion: GhostTextSuggestion, context: WritingContext): number {
    let score = 0.5; // Base score

    // Check against learned patterns
    const suggestionPatterns = this.extractPatterns(suggestion.text);
    for (const pattern of suggestionPatterns) {
      const learnedPattern = this.stylePatterns.get(pattern);
      if (learnedPattern) {
        score += (learnedPattern.acceptanceRate - 0.5) * 0.2;
      }
    }

    // Check sentence length preference
    const suggestionLength = suggestion.text.split(/\s+/).length;
    const lengthDiff = Math.abs(suggestionLength - this.userProfile.averageSentenceLength);
    score -= lengthDiff * 0.01; // Penalize length deviation

    // Check vocabulary level
    const vocabularyScore = this.analyzeVocabularyLevel(suggestion.text);
    const vocabularyMatch = this.getVocabularyMatch(vocabularyScore, this.userProfile.vocabularyLevel);
    score += vocabularyMatch * 0.1;

    // Check tone preference
    const toneScore = this.analyzeTone(suggestion.text);
    const toneMatch = this.getToneMatch(toneScore, this.userProfile.tonePreference);
    score += toneMatch * 0.1;

    // Check for avoided phrases
    for (const avoidedPhrase of this.userProfile.avoidedPhrases) {
      if (suggestion.text.toLowerCase().includes(avoidedPhrase.toLowerCase())) {
        score -= 0.3;
      }
    }

    // Check for favorite expressions
    for (const favoriteExpression of this.userProfile.favoriteExpressions) {
      if (suggestion.text.toLowerCase().includes(favoriteExpression.toLowerCase())) {
        score += 0.2;
      }
    }

    // Ensure score is between 0 and 1
    return Math.max(0, Math.min(1, score));
  }

  /**
   * Update style patterns based on feedback
   */
  private updateStylePatterns(feedback: StyleFeedback): void {
    const patterns = this.extractPatterns(feedback.suggestion.text);
    
    for (const pattern of patterns) {
      let stylePattern = this.stylePatterns.get(pattern);
      
      if (!stylePattern) {
        stylePattern = {
          pattern,
          frequency: 0,
          acceptanceRate: 0,
          contexts: [],
          lastUsed: new Date()
        };
        this.stylePatterns.set(pattern, stylePattern);
      }

      // Update frequency
      stylePattern.frequency++;
      
      // Update acceptance rate
      const totalOccurrences = stylePattern.frequency;
      const previousAccepted = Math.round(stylePattern.acceptanceRate * (totalOccurrences - 1));
      const newAccepted = previousAccepted + (feedback.accepted ? 1 : 0);
      stylePattern.acceptanceRate = newAccepted / totalOccurrences;
      
      // Update contexts
      if (!stylePattern.contexts.includes(feedback.context.sceneType)) {
        stylePattern.contexts.push(feedback.context.sceneType);
      }
      
      // Update last used
      stylePattern.lastUsed = new Date();
    }

    // Clean up old patterns (keep only last 500 most frequent)
    if (this.stylePatterns.size > 500) {
      const sortedPatterns = Array.from(this.stylePatterns.entries())
        .sort(([, a], [, b]) => b.frequency - a.frequency);
      
      this.stylePatterns.clear();
      sortedPatterns.slice(0, 500).forEach(([key, value]) => {
        this.stylePatterns.set(key, value);
      });
    }
  }

  /**
   * Update user profile based on accumulated feedback
   */
  private updateUserProfile(): void {
    if (this.feedbackHistory.length < 10) return; // Need minimum data

    const recentFeedback = this.feedbackHistory.slice(-100); // Last 100 feedback entries
    const acceptedFeedback = recentFeedback.filter(f => f.accepted);

    if (acceptedFeedback.length === 0) return;

    // Update average sentence length
    const sentenceLengths = acceptedFeedback.map(f => 
      f.suggestion.text.split(/\s+/).length
    );
    this.userProfile.averageSentenceLength = this.updateAverage(
      this.userProfile.averageSentenceLength,
      sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length,
      0.1 // Learning rate
    );

    // Update vocabulary level
    const vocabularyScores = acceptedFeedback.map(f => 
      this.analyzeVocabularyLevel(f.suggestion.text)
    );
    const avgVocabularyScore = vocabularyScores.reduce((a, b) => a + b, 0) / vocabularyScores.length;
    this.userProfile.vocabularyLevel = this.scoreToVocabularyLevel(avgVocabularyScore);

    // Update tone preference
    const toneScores = acceptedFeedback.map(f => 
      this.analyzeTone(f.suggestion.text)
    );
    const avgToneScore = toneScores.reduce((a, b) => a + b, 0) / toneScores.length;
    this.userProfile.tonePreference = this.scoreToTonePreference(avgToneScore);

    // Update favorite expressions
    this.updateFavoriteExpressions(acceptedFeedback);

    // Update avoided phrases
    this.updateAvoidedPhrases(recentFeedback);

    // Update genre-specific styles
    this.updateGenreStyles(acceptedFeedback);
  }

  /**
   * Extract patterns from text
   */
  private extractPatterns(text: string): string[] {
    const patterns: string[] = [];
    
    // Word patterns (2-3 word combinations)
    const words = text.toLowerCase().split(/\s+/);
    for (let i = 0; i < words.length - 1; i++) {
      patterns.push(`${words[i]} ${words[i + 1]}`);
      if (i < words.length - 2) {
        patterns.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
      }
    }

    // Punctuation patterns
    const punctuationPattern = text.match(/[.!?;:,]+/g);
    if (punctuationPattern) {
      patterns.push(...punctuationPattern);
    }

    // Sentence structure patterns
    if (text.includes('그리고')) patterns.push('conjunction:그리고');
    if (text.includes('하지만')) patterns.push('conjunction:하지만');
    if (text.includes('그러나')) patterns.push('conjunction:그러나');
    if (text.match(/\w+했다$/)) patterns.push('ending:했다');
    if (text.match(/\w+이다$/)) patterns.push('ending:이다');

    return patterns;
  }

  /**
   * Analyze vocabulary level of text
   */
  private analyzeVocabularyLevel(text: string): number {
    const words = text.split(/\s+/);
    let complexityScore = 0;

    for (const word of words) {
      // Simple heuristic: longer words and certain patterns indicate complexity
      if (word.length > 6) complexityScore += 0.2;
      if (word.length > 8) complexityScore += 0.3;
      
      // Korean complexity indicators
      if (word.includes('적으로') || word.includes('하게')) complexityScore += 0.1;
      if (word.includes('되어') || word.includes('이루어')) complexityScore += 0.1;
    }

    return Math.min(1, complexityScore / words.length);
  }

  /**
   * Analyze tone of text
   */
  private analyzeTone(text: string): number {
    let formalityScore = 0;
    const lowerText = text.toLowerCase();

    // Formal indicators
    if (lowerText.includes('습니다') || lowerText.includes('입니다')) formalityScore += 0.3;
    if (lowerText.includes('하십시오') || lowerText.includes('해주세요')) formalityScore += 0.2;
    
    // Casual indicators
    if (lowerText.includes('해') || lowerText.includes('야')) formalityScore -= 0.2;
    if (lowerText.includes('거야') || lowerText.includes('잖아')) formalityScore -= 0.3;

    return Math.max(0, Math.min(1, 0.5 + formalityScore));
  }

  /**
   * Build base prompt for personalization
   */
  private buildBasePrompt(context: WritingContext): string {
    return `당신은 이 작가의 글쓰기 스타일을 학습한 AI 어시스턴트입니다. 다음 맥락에서 작가의 스타일에 맞는 자연스러운 텍스트를 제안해주세요.

현재 맥락:
- 씬 유형: ${context.sceneType}
- 이전 텍스트: "${context.previousText.slice(-200)}"
- 현재 문단: "${context.currentParagraph}"`;
  }

  /**
   * Build style guidance based on learned profile
   */
  private buildStyleGuidance(context: WritingContext): string {
    let guidance = `- 평균 문장 길이: ${Math.round(this.userProfile.averageSentenceLength)}단어
- 어휘 수준: ${this.userProfile.vocabularyLevel}
- 어조: ${this.userProfile.tonePreference}`;

    // Add scene-specific guidance
    const sceneStyle = this.userProfile.genreStyle[context.sceneType as keyof typeof this.userProfile.genreStyle];
    if (sceneStyle) {
      if (context.sceneType === 'dialogue') {
        const dialogueStyle = sceneStyle as DialogueStyle;
        guidance += `\n- 대화 길이: 평균 ${dialogueStyle.averageLength}단어
- 대화 격식도: ${dialogueStyle.formalityLevel}
- 감정 강도: ${dialogueStyle.emotionalIntensity}`;
      } else if (context.sceneType === 'description') {
        const descStyle = sceneStyle as DescriptionStyle;
        guidance += `\n- 묘사 세밀도: ${descStyle.detailLevel}
- 감각 중심: ${descStyle.sensoryFocus.join(', ')}
- 은유 사용도: ${descStyle.metaphorUsage}`;
      } else if (context.sceneType === 'action') {
        const actionStyle = sceneStyle as ActionStyle;
        guidance += `\n- 액션 속도감: ${actionStyle.pacing}
- 시제: ${actionStyle.verbTense}
- 문장 구조: ${actionStyle.sentenceStructure}`;
      }
    }

    return guidance;
  }

  /**
   * Build pattern guidance based on learned patterns
   */
  private buildPatternGuidance(context: WritingContext): string {
    const relevantPatterns = Array.from(this.stylePatterns.values())
      .filter(p => p.contexts.includes(context.sceneType) && p.acceptanceRate > 0.7)
      .sort((a, b) => b.acceptanceRate - a.acceptanceRate)
      .slice(0, 5);

    if (relevantPatterns.length === 0) {
      return '- 아직 충분한 패턴 데이터가 없습니다.';
    }

    let guidance = '- 선호하는 표현 패턴:\n';
    relevantPatterns.forEach(pattern => {
      guidance += `  • "${pattern.pattern}" (수락률: ${Math.round(pattern.acceptanceRate * 100)}%)\n`;
    });

    if (this.userProfile.favoriteExpressions.length > 0) {
      guidance += `- 자주 사용하는 표현: ${this.userProfile.favoriteExpressions.slice(0, 3).join(', ')}\n`;
    }

    if (this.userProfile.avoidedPhrases.length > 0) {
      guidance += `- 피하는 표현: ${this.userProfile.avoidedPhrases.slice(0, 3).join(', ')}`;
    }

    return guidance;
  }

  /**
   * Helper methods for style analysis
   */
  private updateAverage(current: number, newValue: number, learningRate: number): number {
    return current * (1 - learningRate) + newValue * learningRate;
  }

  private getVocabularyMatch(score: number, level: string): number {
    const levelScores = { simple: 0.2, moderate: 0.5, complex: 0.8 };
    const targetScore = levelScores[level as keyof typeof levelScores] || 0.5;
    return 1 - Math.abs(score - targetScore);
  }

  private getToneMatch(score: number, preference: string): number {
    const preferenceScores = { formal: 0.8, casual: 0.2, poetic: 0.6 };
    const targetScore = preferenceScores[preference as keyof typeof preferenceScores] || 0.5;
    return 1 - Math.abs(score - targetScore);
  }

  private scoreToVocabularyLevel(score: number): 'simple' | 'moderate' | 'complex' {
    if (score < 0.3) return 'simple';
    if (score < 0.7) return 'moderate';
    return 'complex';
  }

  private scoreToTonePreference(score: number): 'formal' | 'casual' | 'poetic' {
    if (score < 0.3) return 'casual';
    if (score < 0.7) return 'poetic';
    return 'formal';
  }

  private updateFavoriteExpressions(acceptedFeedback: StyleFeedback[]): void {
    const expressionCounts = new Map<string, number>();
    
    acceptedFeedback.forEach(feedback => {
      const patterns = this.extractPatterns(feedback.suggestion.text);
      patterns.forEach(pattern => {
        if (pattern.length > 3 && !pattern.includes(':')) { // Skip structural patterns
          expressionCounts.set(pattern, (expressionCounts.get(pattern) || 0) + 1);
        }
      });
    });

    // Update favorite expressions with most frequent ones
    const sortedExpressions = Array.from(expressionCounts.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([expr]) => expr);

    this.userProfile.favoriteExpressions = sortedExpressions;
  }

  private updateAvoidedPhrases(allFeedback: StyleFeedback[]): void {
    const rejectedFeedback = allFeedback.filter(f => !f.accepted);
    const rejectedPatterns = new Map<string, number>();

    rejectedFeedback.forEach(feedback => {
      const patterns = this.extractPatterns(feedback.suggestion.text);
      patterns.forEach(pattern => {
        if (pattern.length > 3 && !pattern.includes(':')) {
          rejectedPatterns.set(pattern, (rejectedPatterns.get(pattern) || 0) + 1);
        }
      });
    });

    // Update avoided phrases with frequently rejected ones
    const sortedRejected = Array.from(rejectedPatterns.entries())
      .filter(([, count]) => count >= 3) // Must be rejected at least 3 times
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([expr]) => expr);

    this.userProfile.avoidedPhrases = sortedRejected;
  }

  private updateGenreStyles(acceptedFeedback: StyleFeedback[]): void {
    // Group feedback by scene type
    const sceneGroups = new Map<string, StyleFeedback[]>();
    acceptedFeedback.forEach(feedback => {
      const sceneType = feedback.context.sceneType;
      if (!sceneGroups.has(sceneType)) {
        sceneGroups.set(sceneType, []);
      }
      sceneGroups.get(sceneType)!.push(feedback);
    });

    // Update each scene type's style
    sceneGroups.forEach((feedbacks, sceneType) => {
      if (feedbacks.length < 5) return; // Need minimum data

      if (sceneType === 'dialogue') {
        const lengths = feedbacks.map(f => f.suggestion.text.split(/\s+/).length);
        const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;
        
        this.userProfile.genreStyle.dialogue.averageLength = this.updateAverage(
          this.userProfile.genreStyle.dialogue.averageLength,
          avgLength,
          0.1
        );
      }
      // Add similar updates for other scene types...
    });
  }

  private calculateStyleEvolution(): Array<{ date: Date; averageSentenceLength: number; acceptanceRate: number }> {
    const evolution: Array<{ date: Date; averageSentenceLength: number; acceptanceRate: number }> = [];
    const now = new Date();
    
    // Calculate weekly evolution for the last 8 weeks
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
      const weekEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      
      const weekFeedback = this.feedbackHistory.filter(f => 
        f.timestamp >= weekStart && f.timestamp < weekEnd
      );
      
      if (weekFeedback.length > 0) {
        const acceptedFeedback = weekFeedback.filter(f => f.accepted);
        const acceptanceRate = acceptedFeedback.length / weekFeedback.length;
        
        const sentenceLengths = acceptedFeedback.map(f => 
          f.suggestion.text.split(/\s+/).length
        );
        const avgSentenceLength = sentenceLengths.length > 0 ? 
          sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length : 0;
        
        evolution.push({
          date: weekStart,
          averageSentenceLength: avgSentenceLength,
          acceptanceRate
        });
      }
    }
    
    return evolution;
  }

  private calculateGenrePreferences(): Record<string, number> {
    const genreAcceptance: Record<string, { accepted: number; total: number }> = {};
    
    this.feedbackHistory.forEach(feedback => {
      const genre = feedback.context.genre || 'unknown';
      if (!genreAcceptance[genre]) {
        genreAcceptance[genre] = { accepted: 0, total: 0 };
      }
      
      genreAcceptance[genre].total++;
      if (feedback.accepted) {
        genreAcceptance[genre].accepted++;
      }
    });
    
    const preferences: Record<string, number> = {};
    Object.entries(genreAcceptance).forEach(([genre, stats]) => {
      preferences[genre] = stats.total > 0 ? stats.accepted / stats.total : 0;
    });
    
    return preferences;
  }

  /**
   * Save profile data to storage
   */
  private saveToStorage(): void {
    if (typeof window === 'undefined') return;
    
    try {
      const data = {
        userProfile: this.userProfile,
        feedbackHistory: this.feedbackHistory.slice(-500), // Keep last 500 entries
        stylePatterns: Array.from(this.stylePatterns.entries()).slice(-200), // Keep top 200 patterns
        lastUpdated: new Date()
      };
      
      localStorage.setItem(`user-style-${this.userId}`, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save style profile:', error);
    }
  }

  /**
   * Load profile data from storage
   */
  private loadFromStorage(): void {
    if (typeof window === 'undefined') return;
    
    try {
      const data = localStorage.getItem(`user-style-${this.userId}`);
      if (data) {
        const parsed = JSON.parse(data);
        
        this.userProfile = { ...this.userProfile, ...parsed.userProfile };
        this.feedbackHistory = (parsed.feedbackHistory || []).map((f: any) => ({
          ...f,
          timestamp: new Date(f.timestamp)
        }));
        
        if (parsed.stylePatterns) {
          this.stylePatterns = new Map(parsed.stylePatterns);
        }
      }
    } catch (error) {
      console.error('Failed to load style profile:', error);
    }
  }
}

// Factory function to create or get user style profiler
const userProfilers = new Map<string, UserStyleProfiler>();

export function getUserStyleProfiler(userId: string, initialProfile?: Partial<WritingStyleProfile>): UserStyleProfiler {
  if (!userProfilers.has(userId)) {
    userProfilers.set(userId, new UserStyleProfiler(userId, initialProfile));
  }
  return userProfilers.get(userId)!;
}