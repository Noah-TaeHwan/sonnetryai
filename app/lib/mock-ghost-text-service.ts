// Mock Ghost Text Service - Provides realistic AI suggestions without external API calls
import type { WritingContext, GhostTextSuggestion, Character, Location } from './ghost-text-engine';

export interface MockGhostTextConfig {
  responseDelay: number; // Simulation delay in ms
  confidenceRange: [number, number]; // Min/max confidence scores
  enableGenreSpecific: boolean; // Use genre-specific suggestions
}

export class MockGhostTextService {
  private suggestions: Map<string, string[]> = new Map();
  private responseDelay: number = 300; // 300ms target delay
  private confidenceRange: [number, number] = [0.6, 0.9];
  private enableGenreSpecific: boolean = true;

  constructor(config?: Partial<MockGhostTextConfig>) {
    if (config) {
      this.responseDelay = config.responseDelay ?? this.responseDelay;
      this.confidenceRange = config.confidenceRange ?? this.confidenceRange;
      this.enableGenreSpecific = config.enableGenreSpecific ?? this.enableGenreSpecific;
    }
    
    this.loadMockSuggestions();
  }

  /**
   * Generate mock AI suggestion based on context
   */
  async generateSuggestion(context: WritingContext): Promise<GhostTextSuggestion> {
    // Simulate realistic API response delay
    await this.simulateDelay();
    
    const contextKey = this.generateContextKey(context);
    const suggestions = this.getSuggestionsForContext(contextKey, context);
    
    if (suggestions.length === 0) {
      return this.getFallbackSuggestion(context);
    }
    
    const selectedSuggestion = this.selectBestSuggestion(suggestions, context);
    const confidence = this.calculateMockConfidence(selectedSuggestion, context);
    
    return {
      text: selectedSuggestion,
      confidence,
      type: this.determineSuggestionType(selectedSuggestion, context),
      reasoning: 'Mock AI suggestion based on context patterns',
      alternatives: suggestions.slice(0, 2).filter(s => s !== selectedSuggestion)
    };
  }

  /**
   * Load comprehensive mock suggestion database
   */
  private loadMockSuggestions(): void {
    // 대화 시작 패턴
    this.suggestions.set('dialogue_start', [
      '"그런데 말이야,"',
      '"잠깐만, 뭔가 이상해."',
      '"정말 그렇게 생각해?"',
      '"아니, 그게 아니라..."',
      '"솔직히 말하면,"',
      '"너도 알다시피,"',
      '"그래서 내가 말하는 건데,"',
      '"사실은..."',
      '"혹시 모르니까 말인데,"',
      '"그건 그렇고,"'
    ]);

    // 대화 응답 패턴
    this.suggestions.set('dialogue_response', [
      '"그럴 리가 없어."',
      '"정말이야?"',
      '"그렇구나..."',
      '"알겠어."',
      '"그런 거였어?"',
      '"이해할 수 없어."',
      '"당연하지."',
      '"그래도..."',
      '"하지만..."',
      '"맞아, 그래."'
    ]);

    // 액션 시작 패턴
    this.suggestions.set('action_start', [
      '그 순간 문이 열렸다.',
      '갑자기 뒤에서 소리가 났다.',
      '심장이 빠르게 뛰기 시작했다.',
      '모든 것이 순식간에 일어났다.',
      '그녀는 재빨리 몸을 돌렸다.',
      '발걸음 소리가 점점 가까워졌다.',
      '손이 떨리기 시작했다.',
      '숨을 죽이고 기다렸다.',
      '긴장감이 공기를 가득 채웠다.',
      '시간이 멈춘 것 같았다.'
    ]);

    // 액션 연결 패턴
    this.suggestions.set('action_continue', [
      '그리고 달려갔다.',
      '한 걸음 뒤로 물러섰다.',
      '조심스럽게 다가갔다.',
      '재빨리 숨었다.',
      '문을 열고 들어갔다.',
      '뒤를 돌아보았다.',
      '손을 뻗었다.',
      '소리 없이 움직였다.',
      '깊은 숨을 들이쉬었다.',
      '눈을 감았다.'
    ]);

    // 묘사 시작 패턴
    this.suggestions.set('description_start', [
      '햇살이 창문을 통해 스며들었다.',
      '공기 중에는 묘한 긴장감이 흘렀다.',
      '그곳은 생각보다 조용했다.',
      '시간이 멈춘 것 같았다.',
      '어둠이 서서히 내려앉았다.',
      '바람이 나뭇잎을 흔들었다.',
      '고요함이 모든 것을 감쌌다.',
      '공간은 신비로운 분위기를 자아냈다.',
      '향기가 코끝을 스쳤다.',
      '온기가 느껴졌다.'
    ]);

    // 묘사 연결 패턴
    this.suggestions.set('description_continue', [
      '마치 꿈속 같았다.',
      '모든 것이 완벽했다.',
      '아름다운 광경이었다.',
      '평화로운 순간이었다.',
      '신비로운 느낌이 들었다.',
      '따뜻한 기운이 감돌았다.',
      '고요한 정적이 흘렀다.',
      '부드러운 빛이 비쳤다.',
      '은은한 향기가 퍼졌다.',
      '편안한 분위기였다.'
    ]);

    // 내적 독백 패턴
    this.suggestions.set('internal_thought', [
      '생각해보니',
      '그런데',
      '문득',
      '어쩌면',
      '혹시',
      '아마도',
      '그러고 보니',
      '사실',
      '정말로',
      '과연'
    ]);

    // 내적 독백 연결 패턴
    this.suggestions.set('internal_continue', [
      '그럴 수도 있겠다.',
      '맞는 말이었다.',
      '틀렸을지도 모른다.',
      '확신할 수 없었다.',
      '의심스러웠다.',
      '이상했다.',
      '당연한 일이었다.',
      '예상했던 일이었다.',
      '놀라운 일이었다.',
      '이해할 수 없었다.'
    ]);

    // 전환 패턴
    this.suggestions.set('transition', [
      '그 후',
      '한편',
      '그러나',
      '하지만',
      '그런데',
      '그러던 중',
      '그때',
      '순간',
      '잠시 후',
      '이윽고'
    ]);

    // 감정 표현 패턴
    this.suggestions.set('emotion_happy', [
      '기쁨이 얼굴에 번졌다.',
      '환한 미소를 지었다.',
      '마음이 가벼워졌다.',
      '행복감이 밀려왔다.',
      '웃음이 터져 나왔다.',
      '즐거운 기분이었다.',
      '신이 났다.',
      '기분이 좋아졌다.',
      '만족스러웠다.',
      '흐뭇했다.'
    ]);

    this.suggestions.set('emotion_sad', [
      '마음이 무거워졌다.',
      '슬픔이 밀려왔다.',
      '눈물이 맺혔다.',
      '가슴이 아팠다.',
      '우울한 기분이었다.',
      '한숨이 나왔다.',
      '쓸쓸함을 느꼈다.',
      '외로웠다.',
      '마음이 아팠다.',
      '침울해졌다.'
    ]);

    this.suggestions.set('emotion_angry', [
      '화가 치밀어 올랐다.',
      '분노가 폭발했다.',
      '짜증이 났다.',
      '속이 끓었다.',
      '참을 수 없었다.',
      '화가 머리끝까지 올랐다.',
      '분한 마음이었다.',
      '억울했다.',
      '열받았다.',
      '격분했다.'
    ]);

    this.suggestions.set('emotion_fear', [
      '두려움이 엄습했다.',
      '무서웠다.',
      '공포감이 들었다.',
      '불안했다.',
      '긴장했다.',
      '떨렸다.',
      '심장이 두근거렸다.',
      '식은땀이 났다.',
      '오싹했다.',
      '소름이 돋았다.'
    ]);

    // 장르별 특수 패턴들
    this.loadGenreSpecificSuggestions();
  }

  /**
   * Load genre-specific suggestion patterns
   */
  private loadGenreSpecificSuggestions(): void {
    // 판타지 장르
    this.suggestions.set('fantasy_magic', [
      '마법의 기운이 감돌았다.',
      '주문을 외우기 시작했다.',
      '마나가 흘러나왔다.',
      '신비로운 빛이 번졌다.',
      '마법진이 그려졌다.',
      '마법사의 지팡이가 빛났다.',
      '마법의 힘이 느껴졌다.',
      '주술이 발동되었다.',
      '마법의 문이 열렸다.',
      '신비한 현상이 일어났다.'
    ]);

    this.suggestions.set('fantasy_creature', [
      '드래곤이 나타났다.',
      '요정이 춤을 추었다.',
      '엘프가 활을 당겼다.',
      '오크가 으르렁거렸다.',
      '유니콘이 다가왔다.',
      '피닉스가 날아올랐다.',
      '거인이 걸어왔다.',
      '마법 생물이 움직였다.',
      '환상의 짐승이 울부짖었다.',
      '신화 속 존재가 모습을 드러냈다.'
    ]);

    // 로맨스 장르
    this.suggestions.set('romance_feeling', [
      '가슴이 두근거렸다.',
      '설렘이 밀려왔다.',
      '마음이 떨렸다.',
      '사랑스러웠다.',
      '애틋한 마음이었다.',
      '그리움이 느껴졌다.',
      '달콤한 기분이었다.',
      '행복감에 젖었다.',
      '따뜻한 감정이 들었다.',
      '마음이 녹았다.'
    ]);

    this.suggestions.set('romance_action', [
      '손을 잡았다.',
      '포옹했다.',
      '키스했다.',
      '뺨을 어루만졌다.',
      '머리를 쓰다듬었다.',
      '눈을 맞췄다.',
      '미소를 지었다.',
      '가까이 다가갔다.',
      '부드럽게 말했다.',
      '사랑한다고 속삭였다.'
    ]);

    // 미스터리 장르
    this.suggestions.set('mystery_clue', [
      '단서를 발견했다.',
      '의심스러운 점이 있었다.',
      '뭔가 이상했다.',
      '숨겨진 비밀이 있었다.',
      '수상한 행동이었다.',
      '증거가 나타났다.',
      '진실이 드러났다.',
      '미스터리가 풀렸다.',
      '범인의 정체가 밝혀졌다.',
      '사건의 전모가 드러났다.'
    ]);

    // SF 장르
    this.suggestions.set('scifi_tech', [
      '홀로그램이 나타났다.',
      '로봇이 작동했다.',
      '우주선이 착륙했다.',
      '레이저가 발사되었다.',
      '인공지능이 대답했다.',
      '텔레포트되었다.',
      '사이보그가 움직였다.',
      '미래 기술이 작동했다.',
      '양자 컴퓨터가 계산했다.',
      '나노봇이 활동했다.'
    ]);
  }

  /**
   * Generate context key for suggestion lookup
   */
  private generateContextKey(context: WritingContext): string {
    const { previousText, sceneType, sessionContext } = context;
    
    // Analyze the last sentence for context clues
    const lastSentence = previousText.split(/[.!?]/).pop()?.trim() || '';
    const lastWords = lastSentence.split(' ').slice(-3).join(' ').toLowerCase();
    
    // Check for specific patterns
    if (sceneType === 'dialogue') {
      if (lastWords.includes('"') || lastWords.includes('말했다') || lastWords.includes('대답했다')) {
        return 'dialogue_response';
      }
      return 'dialogue_start';
    }
    
    if (sceneType === 'action') {
      if (lastWords.includes('그리고') || lastWords.includes('그러자') || lastWords.includes('그때')) {
        return 'action_continue';
      }
      return 'action_start';
    }
    
    if (sceneType === 'description') {
      if (lastWords.includes('마치') || lastWords.includes('처럼') || lastWords.includes('같았다')) {
        return 'description_continue';
      }
      return 'description_start';
    }
    
    if (sceneType === 'internal') {
      if (lastWords.includes('생각') || lastWords.includes('마음') || lastWords.includes('느낌')) {
        return 'internal_continue';
      }
      return 'internal_thought';
    }
    
    if (sceneType === 'transition') {
      return 'transition';
    }
    
    // Check for emotional context
    if (this.containsEmotionalWords(lastWords, 'happy')) {
      return 'emotion_happy';
    }
    if (this.containsEmotionalWords(lastWords, 'sad')) {
      return 'emotion_sad';
    }
    if (this.containsEmotionalWords(lastWords, 'angry')) {
      return 'emotion_angry';
    }
    if (this.containsEmotionalWords(lastWords, 'fear')) {
      return 'emotion_fear';
    }
    
    // Default fallback
    return 'description_start';
  }

  /**
   * Get suggestions for specific context with genre awareness
   */
  private getSuggestionsForContext(contextKey: string, context: WritingContext): string[] {
    let suggestions = this.suggestions.get(contextKey) || [];
    
    // Add genre-specific suggestions if enabled
    if (this.enableGenreSpecific && context.genre) {
      const genreKey = this.getGenreSpecificKey(context.genre, context.sceneType);
      if (genreKey) {
        const genreSuggestions = this.suggestions.get(genreKey) || [];
        suggestions = [...suggestions, ...genreSuggestions];
      }
    }
    
    // Add character-specific suggestions
    if (context.activeCharacters.length > 0) {
      const characterSuggestions = this.getCharacterSpecificSuggestions(context.activeCharacters, context.sceneType);
      suggestions = [...suggestions, ...characterSuggestions];
    }
    
    // Add location-specific suggestions
    if (context.currentLocation) {
      const locationSuggestions = this.getLocationSpecificSuggestions(context.currentLocation, context.sceneType);
      suggestions = [...suggestions, ...locationSuggestions];
    }
    
    return suggestions;
  }

  /**
   * Get genre-specific suggestion key
   */
  private getGenreSpecificKey(genre: string, sceneType: string): string | null {
    const genreLower = genre.toLowerCase();
    
    if (genreLower.includes('판타지') || genreLower.includes('fantasy')) {
      if (sceneType === 'action' || sceneType === 'description') {
        return Math.random() > 0.5 ? 'fantasy_magic' : 'fantasy_creature';
      }
    }
    
    if (genreLower.includes('로맨스') || genreLower.includes('romance')) {
      if (sceneType === 'internal') {
        return 'romance_feeling';
      }
      if (sceneType === 'action') {
        return 'romance_action';
      }
    }
    
    if (genreLower.includes('미스터리') || genreLower.includes('mystery')) {
      if (sceneType === 'description' || sceneType === 'internal') {
        return 'mystery_clue';
      }
    }
    
    if (genreLower.includes('sf') || genreLower.includes('공상과학')) {
      if (sceneType === 'action' || sceneType === 'description') {
        return 'scifi_tech';
      }
    }
    
    return null;
  }

  /**
   * Generate character-specific suggestions
   */
  private getCharacterSpecificSuggestions(characters: Character[], sceneType: string): string[] {
    const suggestions: string[] = [];
    
    for (const character of characters.slice(0, 2)) { // Limit to 2 characters
      if (sceneType === 'dialogue') {
        // Generate dialogue based on character traits
        if (character.dialogueStyle) {
          suggestions.push(`"${character.name}의 말투로 말했다."`);
        }
        if (character.traits.includes('친절한')) {
          suggestions.push('"정말 고마워."');
          suggestions.push('"괜찮아, 걱정하지 마."');
        }
        if (character.traits.includes('화난')) {
          suggestions.push('"그만해!"');
          suggestions.push('"참을 수 없어!"');
        }
      }
      
      if (sceneType === 'action') {
        suggestions.push(`${character.name}이 움직였다.`);
        suggestions.push(`${character.name}을 바라보았다.`);
      }
      
      if (sceneType === 'description') {
        suggestions.push(`${character.name}의 표정이 변했다.`);
        suggestions.push(`${character.name}이 미소를 지었다.`);
      }
    }
    
    return suggestions;
  }

  /**
   * Generate location-specific suggestions
   */
  private getLocationSpecificSuggestions(location: Location, sceneType: string): string[] {
    const suggestions: string[] = [];
    const locationName = location.name;
    
    if (sceneType === 'description') {
      suggestions.push(`${locationName}의 분위기가 느껴졌다.`);
      suggestions.push(`${locationName}은 조용했다.`);
      
      // Location type specific
      if (location.locationType === '숲') {
        suggestions.push('나뭇잎이 바스락거렸다.');
        suggestions.push('새소리가 들렸다.');
      } else if (location.locationType === '도시') {
        suggestions.push('차소리가 들렸다.');
        suggestions.push('사람들이 지나갔다.');
      } else if (location.locationType === '집') {
        suggestions.push('따뜻한 느낌이었다.');
        suggestions.push('편안한 공간이었다.');
      }
    }
    
    if (sceneType === 'action') {
      suggestions.push(`${locationName}을 둘러보았다.`);
      suggestions.push(`${locationName}에서 나왔다.`);
    }
    
    return suggestions;
  }

  /**
   * Select the best suggestion based on context
   */
  private selectBestSuggestion(suggestions: string[], context: WritingContext): string {
    if (suggestions.length === 0) {
      return this.getDefaultSuggestion(context.sceneType);
    }
    
    // Filter out recently used suggestions to avoid repetition
    const recentSuggestions = context.sessionContext.recentAcceptedSuggestions || [];
    const filteredSuggestions = suggestions.filter(s => !recentSuggestions.includes(s));
    
    const availableSuggestions = filteredSuggestions.length > 0 ? filteredSuggestions : suggestions;
    
    // Simple selection based on context preferences
    // In a real implementation, this could use more sophisticated scoring
    const randomIndex = Math.floor(Math.random() * availableSuggestions.length);
    return availableSuggestions[randomIndex];
  }

  /**
   * Calculate mock confidence score
   */
  private calculateMockConfidence(suggestion: string, context: WritingContext): number {
    let confidence = 0.7; // Base confidence
    
    // Boost confidence for contextually appropriate suggestions
    if (context.sceneType === 'dialogue' && suggestion.includes('"')) {
      confidence += 0.1;
    }
    
    if (context.sceneType === 'action' && this.containsActionWords(suggestion)) {
      confidence += 0.1;
    }
    
    if (context.genre && this.isGenreAppropriate(suggestion, context.genre)) {
      confidence += 0.05;
    }
    
    // Add some randomness within the configured range
    const [minConf, maxConf] = this.confidenceRange;
    confidence = Math.max(minConf, Math.min(maxConf, confidence + (Math.random() - 0.5) * 0.2));
    
    return Math.round(confidence * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Determine suggestion type
   */
  private determineSuggestionType(suggestion: string, context: WritingContext): 'completion' | 'continuation' | 'enhancement' {
    const currentText = context.currentParagraph;
    
    // If current paragraph is empty or very short, it's likely a continuation
    if (currentText.length < 10) {
      return 'continuation';
    }
    
    // If suggestion completes an incomplete sentence
    if (currentText.endsWith(' ') || currentText.endsWith(',')) {
      return 'completion';
    }
    
    return 'enhancement';
  }

  /**
   * Get fallback suggestion when no matches found
   */
  private getFallbackSuggestion(context: WritingContext): GhostTextSuggestion {
    const fallbacks = {
      dialogue: '"그렇구나..."',
      action: '그 순간',
      description: '고요함이 흘렀다.',
      internal: '생각해보니',
      transition: '그 후'
    };
    
    const suggestion = fallbacks[context.sceneType] || fallbacks.transition;
    
    return {
      text: suggestion,
      confidence: 0.4, // Lower confidence for fallback
      type: 'continuation',
      reasoning: 'Fallback suggestion - no specific context match found'
    };
  }

  /**
   * Get default suggestion for scene type
   */
  private getDefaultSuggestion(sceneType: string): string {
    const defaults = {
      dialogue: '"그렇구나..."',
      action: '그 순간',
      description: '고요함이 흘렀다.',
      internal: '생각해보니',
      transition: '그 후'
    };
    
    return defaults[sceneType as keyof typeof defaults] || '그리고';
  }

  /**
   * Check if text contains emotional words
   */
  private containsEmotionalWords(text: string, emotion: string): boolean {
    const emotionWords = {
      happy: ['기쁘', '행복', '웃음', '즐거', '신나', '만족', '흐뭇'],
      sad: ['슬프', '우울', '눈물', '아픔', '쓸쓸', '외로', '침울'],
      angry: ['화나', '분노', '짜증', '화가', '열받', '억울', '분한'],
      fear: ['무서', '두려', '공포', '불안', '긴장', '떨리', '오싹']
    };
    
    const words = emotionWords[emotion as keyof typeof emotionWords] || [];
    return words.some(word => text.includes(word));
  }

  /**
   * Check if text contains action words
   */
  private containsActionWords(text: string): boolean {
    const actionWords = ['달려', '뛰어', '움직', '잡아', '던져', '밀어', '당겨', '걸어', '돌아', '열어'];
    return actionWords.some(word => text.includes(word));
  }

  /**
   * Check if suggestion is appropriate for genre
   */
  private isGenreAppropriate(suggestion: string, genre: string): boolean {
    const genreLower = genre.toLowerCase();
    
    if (genreLower.includes('판타지')) {
      return suggestion.includes('마법') || suggestion.includes('드래곤') || suggestion.includes('요정');
    }
    
    if (genreLower.includes('로맨스')) {
      return suggestion.includes('사랑') || suggestion.includes('마음') || suggestion.includes('설렘');
    }
    
    if (genreLower.includes('미스터리')) {
      return suggestion.includes('단서') || suggestion.includes('의심') || suggestion.includes('수상');
    }
    
    return true; // Default to appropriate
  }

  /**
   * Simulate realistic API response delay
   */
  private async simulateDelay(): Promise<void> {
    // Add some randomness to make it feel more realistic
    const variance = Math.random() * 100 - 50; // ±50ms variance
    const actualDelay = Math.max(100, this.responseDelay + variance);
    
    return new Promise(resolve => {
      setTimeout(resolve, actualDelay);
    });
  }

  /**
   * Update service configuration
   */
  updateConfig(config: Partial<MockGhostTextConfig>): void {
    if (config.responseDelay !== undefined) {
      this.responseDelay = config.responseDelay;
    }
    if (config.confidenceRange !== undefined) {
      this.confidenceRange = config.confidenceRange;
    }
    if (config.enableGenreSpecific !== undefined) {
      this.enableGenreSpecific = config.enableGenreSpecific;
    }
  }

  /**
   * Get service statistics
   */
  getStats(): {
    totalSuggestions: number;
    averageResponseTime: number;
    averageConfidence: number;
    genreSpecificEnabled: boolean;
  } {
    return {
      totalSuggestions: Array.from(this.suggestions.values()).reduce((sum, arr) => sum + arr.length, 0),
      averageResponseTime: this.responseDelay,
      averageConfidence: (this.confidenceRange[0] + this.confidenceRange[1]) / 2,
      genreSpecificEnabled: this.enableGenreSpecific
    };
  }

  /**
   * Add custom suggestions for testing or customization
   */
  addCustomSuggestions(contextKey: string, suggestions: string[]): void {
    const existing = this.suggestions.get(contextKey) || [];
    this.suggestions.set(contextKey, [...existing, ...suggestions]);
  }

  /**
   * Clear all suggestions (useful for testing)
   */
  clearSuggestions(): void {
    this.suggestions.clear();
  }

  /**
   * Get all available context keys
   */
  getAvailableContextKeys(): string[] {
    return Array.from(this.suggestions.keys());
  }
}

// Export singleton instance for easy use
export const mockGhostTextService = new MockGhostTextService();