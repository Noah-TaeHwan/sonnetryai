// Writing Context Analysis Service
import type { WritingContext, Character, Location } from './ghost-text-engine';

export interface DocumentContext {
  documentId: string;
  projectId: string;
  content: string;
  cursorPosition: number;
  characters: Character[];
  locations: Location[];
  genre?: string;
}

export interface ActivityMetrics {
  typingSpeed: number;        // WPM
  pauseDuration: number;      // ms since last keystroke
  lastActivity: Date;
  sessionDuration: number;    // ms
  focusLevel: 'high' | 'medium' | 'low';
  deletionCount: number;      // Recent deletions (indicates struggle)
}

export class WritingContextAnalyzer {
  private static readonly CONTEXT_WINDOW = 500; // Characters to analyze before cursor
  private static readonly LOOKAHEAD_WINDOW = 200; // Characters to analyze after cursor

  /**
   * Analyze the current writing context for Ghost Text generation
   */
  static analyzeContext(
    document: DocumentContext,
    activity: ActivityMetrics
  ): WritingContext {
    const { content, cursorPosition, characters, locations } = document;
    
    // Extract text context
    const previousText = this.extractPreviousText(content, cursorPosition);
    const currentParagraph = this.extractCurrentParagraph(content, cursorPosition);
    const nextText = this.extractNextText(content, cursorPosition);
    
    // Detect scene type
    const sceneType = this.detectSceneType(previousText, currentParagraph);
    
    // Find active characters
    const activeCharacters = this.findActiveCharacters(
      previousText + currentParagraph,
      characters
    );
    
    // Find current location
    const currentLocation = this.findCurrentLocation(
      previousText + currentParagraph,
      locations
    );
    
    // Determine current mood based on activity
    const currentMood = this.determineMood(activity);
    
    return {
      previousText,
      currentParagraph,
      nextText,
      activeCharacters,
      currentLocation,
      sceneType,
      genre: document.genre,
      sessionContext: {
        recentAcceptedSuggestions: [], // Will be populated by the component
        rejectedPatterns: [], // Will be populated by the component
        typingSpeed: activity.typingSpeed,
        currentMood
      }
    };
  }

  /**
   * Extract previous text for context analysis
   */
  private static extractPreviousText(content: string, cursorPosition: number): string {
    const start = Math.max(0, cursorPosition - this.CONTEXT_WINDOW);
    return content.substring(start, cursorPosition);
  }

  /**
   * Extract current paragraph
   */
  private static extractCurrentParagraph(content: string, cursorPosition: number): string {
    // Find paragraph boundaries
    const beforeCursor = content.substring(0, cursorPosition);
    const afterCursor = content.substring(cursorPosition);
    
    const paragraphStart = beforeCursor.lastIndexOf('\n\n') + 2;
    const paragraphEnd = afterCursor.indexOf('\n\n');
    
    const start = paragraphStart > 0 ? paragraphStart : 0;
    const end = paragraphEnd > -1 ? cursorPosition + paragraphEnd : content.length;
    
    return content.substring(start, end).trim();
  }

  /**
   * Extract next text for editing context
   */
  private static extractNextText(content: string, cursorPosition: number): string | undefined {
    if (cursorPosition >= content.length) return undefined;
    
    const end = Math.min(content.length, cursorPosition + this.LOOKAHEAD_WINDOW);
    const nextText = content.substring(cursorPosition, end);
    
    return nextText.length > 0 ? nextText : undefined;
  }

  /**
   * Detect the type of scene being written with enhanced pattern recognition
   */
  private static detectSceneType(
    previousText: string, 
    currentParagraph: string
  ): WritingContext['sceneType'] {
    const combinedText = (previousText + ' ' + currentParagraph).toLowerCase();
    const recentText = (previousText.slice(-200) + ' ' + currentParagraph).toLowerCase();
    
    // Enhanced dialogue detection patterns
    const dialoguePatterns = [
      /["「『"]/,  // Quote marks (various types)
      /말했다|대답했다|물었다|외쳤다|속삭였다|중얼거렸다|소리쳤다/,  // Korean speech verbs
      /said|asked|replied|whispered|shouted|muttered|exclaimed/,  // English speech verbs
      /"[^"]*"[^"]*말/,  // Korean pattern: "text" + speech verb
      /라고\s+(말했다|했다|물었다)/,  // Korean indirect speech
      /:\s*"[^"]*"/,  // Colon followed by dialogue
      /\s+말\s*:/,  // Korean speech indicator with colon
    ];
    
    // Weight dialogue patterns by recency and frequency
    let dialogueScore = 0;
    dialoguePatterns.forEach(pattern => {
      if (pattern.test(recentText)) dialogueScore += 2;
      else if (pattern.test(combinedText)) dialogueScore += 1;
    });
    
    // Enhanced action detection patterns
    const actionPatterns = [
      /달려|뛰어|움직|잡아|던져|밀어|당겨|부딪|넘어져|뛰어올라|달려나가/,  // Korean action verbs
      /ran|jumped|grabbed|threw|pushed|pulled|crashed|fell|leaped|rushed/,  // English action verbs
      /갑자기|순간|빠르게|급히|즉시|재빨리/,  // Sudden action indicators
      /suddenly|quickly|rapidly|instantly|immediately|swiftly/,
      /펀치|킥|공격|방어|피하|막아|치다|때리/,  // Combat actions
      /punch|kick|attack|defend|dodge|block|hit|strike/,
    ];
    
    let actionScore = 0;
    actionPatterns.forEach(pattern => {
      if (pattern.test(recentText)) actionScore += 2;
      else if (pattern.test(combinedText)) actionScore += 1;
    });
    
    // Enhanced internal thought detection patterns
    const internalPatterns = [
      /생각했다|느꼈다|깨달았다|의심했다|확신했다|고민했다|망설였다/,  // Korean thought verbs
      /thought|felt|realized|wondered|believed|pondered|hesitated/,  // English thought verbs
      /마음|생각|감정|기분|의식|무의식/,  // Mental state words
      /mind|heart|feeling|emotion|consciousness|subconscious/,
      /\(.*\)/,  // Parenthetical thoughts
      /스스로|자신에게|혼자|내심/,  // Self-directed thoughts
    ];
    
    let internalScore = 0;
    internalPatterns.forEach(pattern => {
      if (pattern.test(recentText)) internalScore += 2;
      else if (pattern.test(combinedText)) internalScore += 1;
    });
    
    // Enhanced transition detection patterns
    const transitionPatterns = [
      /그 후|한편|그러나|하지만|그런데|그러던 중|그때|그 순간/,  // Korean transitions
      /meanwhile|however|but|then|later|afterwards|at that moment/,  // English transitions
      /시간이 흘러|다음 날|그날 밤|며칠 후|잠시 후/,  // Time transitions
      /장면이|화면이|시점이/,  // Scene transitions
    ];
    
    let transitionScore = 0;
    transitionPatterns.forEach(pattern => {
      if (pattern.test(recentText)) transitionScore += 2;
      else if (pattern.test(combinedText)) transitionScore += 1;
    });
    
    // Enhanced description detection patterns
    const descriptionPatterns = [
      /보였다|느껴졌다|들렸다|냄새가|맛이|촉감이/,  // Sensory descriptions
      /looked|seemed|sounded|smelled|tasted|felt/,
      /아름다운|추한|크고|작은|밝은|어두운/,  // Descriptive adjectives
      /beautiful|ugly|large|small|bright|dark/,
      /풍경|경치|모습|모양|색깔|소리/,  // Descriptive nouns
      /landscape|scenery|appearance|shape|color|sound/,
    ];
    
    let descriptionScore = 0;
    descriptionPatterns.forEach(pattern => {
      if (pattern.test(recentText)) descriptionScore += 2;
      else if (pattern.test(combinedText)) descriptionScore += 1;
    });
    
    // Determine scene type based on highest score
    const scores = {
      dialogue: dialogueScore,
      action: actionScore,
      internal: internalScore,
      transition: transitionScore,
      description: descriptionScore
    };
    
    const maxScore = Math.max(...Object.values(scores));
    
    // If no clear winner, use contextual clues
    if (maxScore === 0) {
      // Check for incomplete sentences that might indicate dialogue
      if (currentParagraph.endsWith('"') || currentParagraph.endsWith('「')) {
        return 'dialogue';
      }
      // Check for action-indicating punctuation
      if (currentParagraph.includes('!') || currentParagraph.includes('?!')) {
        return 'action';
      }
      // Default to description
      return 'description';
    }
    
    // Return the scene type with the highest score
    const sceneType = Object.entries(scores).find(([_, score]) => score === maxScore)?.[0];
    return (sceneType as WritingContext['sceneType']) || 'description';
  }

  /**
   * Find characters that are currently active in the scene
   */
  private static findActiveCharacters(text: string, characters: Character[]): Character[] {
    const activeCharacters: Array<Character & { lastMentionIndex: number }> = [];
    const lowerText = text.toLowerCase();
    
    for (const character of characters) {
      // Check if character name or aliases appear in recent text
      const names = [character.name, ...(character.aliases || [])].map(name => name.toLowerCase());
      
      if (names.some(name => lowerText.includes(name))) {
        // Calculate recency score (more recent mentions get higher priority)
        const lastMentionIndex = Math.max(
          ...names.map(name => lowerText.lastIndexOf(name))
        );
        
        if (lastMentionIndex > -1) {
          activeCharacters.push({
            ...character,
            lastMentionIndex
          });
        }
      }
    }
    
    // Sort by recency and return top 3 most recently mentioned characters
    return activeCharacters
      .sort((a, b) => b.lastMentionIndex - a.lastMentionIndex)
      .slice(0, 3)
      .map(({ lastMentionIndex, ...character }) => character);
  }

  /**
   * Find the current location based on recent mentions
   */
  private static findCurrentLocation(text: string, locations: Location[]): Location | undefined {
    const lowerText = text.toLowerCase();
    let currentLocation: Location | undefined;
    let mostRecentIndex = -1;
    
    for (const location of locations) {
      const locationIndex = lowerText.lastIndexOf(location.name.toLowerCase());
      
      if (locationIndex > mostRecentIndex) {
        mostRecentIndex = locationIndex;
        currentLocation = location;
      }
    }
    
    return currentLocation;
  }

  /**
   * Determine user's current writing mood based on activity metrics
   */
  private static determineMood(activity: ActivityMetrics): 'creative' | 'focused' | 'struggling' {
    const { typingSpeed, pauseDuration, deletionCount, focusLevel } = activity;
    
    // High deletion count indicates struggling
    if (deletionCount > 5) {
      return 'struggling';
    }
    
    // Long pauses with low typing speed indicates struggling
    if (pauseDuration > 30000 && typingSpeed < 20) {
      return 'struggling';
    }
    
    // High focus with good typing speed indicates focused state
    if (focusLevel === 'high' && typingSpeed > 40) {
      return 'focused';
    }
    
    // Moderate activity indicates creative flow
    if (typingSpeed > 25 && pauseDuration < 10000) {
      return 'creative';
    }
    
    // Default to creative
    return 'creative';
  }

  /**
   * Extract character information from project data
   */
  static extractCharactersFromProject(projectData: any): Character[] {
    if (!projectData?.characters) return [];
    
    return projectData.characters.map((char: any) => ({
      id: char.id || char.name,
      name: char.name,
      role: char.role || 'supporting',
      description: char.description || '',
      traits: char.traits || [],
      dialogueStyle: char.dialogueStyle || char.speech_pattern || 'neutral',
      relationships: char.relationships || {}
    }));
  }

  /**
   * Extract location information from project data
   */
  static extractLocationsFromProject(projectData: any): Location[] {
    if (!projectData?.locations) return [];
    
    return projectData.locations.map((loc: any) => ({
      id: loc.id || loc.name,
      name: loc.name,
      description: loc.description || '',
      locationType: loc.type || loc.locationType || 'unknown'
    }));
  }

  /**
   * Analyze typing patterns to detect user activity
   */
  static analyzeTypingActivity(
    keystrokes: Array<{ timestamp: number; type: 'insert' | 'delete' }>,
    sessionStartTime: number
  ): ActivityMetrics {
    const now = Date.now();
    const recentKeystrokes = keystrokes.filter(k => now - k.timestamp < 60000); // Last minute
    
    // Calculate typing speed (WPM)
    const insertKeystrokes = recentKeystrokes.filter(k => k.type === 'insert');
    const timeSpanMinutes = Math.max(1, (now - (recentKeystrokes[0]?.timestamp || now)) / 60000);
    const typingSpeed = Math.round((insertKeystrokes.length / 5) / timeSpanMinutes); // Assume 5 chars per word
    
    // Calculate pause duration
    const lastKeystroke = keystrokes[keystrokes.length - 1];
    const pauseDuration = lastKeystroke ? now - lastKeystroke.timestamp : 0;
    
    // Count recent deletions
    const deletionCount = recentKeystrokes.filter(k => k.type === 'delete').length;
    
    // Calculate session duration
    const sessionDuration = now - sessionStartTime;
    
    // Determine focus level
    let focusLevel: 'high' | 'medium' | 'low' = 'medium';
    if (typingSpeed > 50 && deletionCount < 3) {
      focusLevel = 'high';
    } else if (typingSpeed < 20 || deletionCount > 10) {
      focusLevel = 'low';
    }
    
    return {
      typingSpeed,
      pauseDuration,
      lastActivity: new Date(lastKeystroke?.timestamp || now),
      sessionDuration,
      focusLevel,
      deletionCount
    };
  }
}

// Utility class for tracking user activity
export class ActivityTracker {
  private keystrokes: Array<{ timestamp: number; type: 'insert' | 'delete' }> = [];
  private sessionStartTime = Date.now();
  
  recordKeystroke(type: 'insert' | 'delete') {
    this.keystrokes.push({
      timestamp: Date.now(),
      type
    });
    
    // Keep only last 1000 keystrokes to prevent memory issues
    if (this.keystrokes.length > 1000) {
      this.keystrokes = this.keystrokes.slice(-1000);
    }
  }
  
  getActivityMetrics(): ActivityMetrics {
    return WritingContextAnalyzer.analyzeTypingActivity(
      this.keystrokes,
      this.sessionStartTime
    );
  }
  
  reset() {
    this.keystrokes = [];
    this.sessionStartTime = Date.now();
  }
}