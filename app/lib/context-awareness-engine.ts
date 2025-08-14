import { characterMentionTracker } from './character-mention-tracker';
import type { Character } from './database.types';

export interface TypingMetrics {
  wpm: number;
  averageWPM: number;
  lastKeystroke: Date;
  pauseDuration: number;
  isTyping: boolean;
  sessionStartTime: Date;
}

export interface ContextEvent {
  type: 'character_mention' | 'typing_speed_change' | 'pause_detected' | 'location_change';
  timestamp: Date;
  data: any;
  confidence: number;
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
  private cardStates = new Map<string, CardState>();
  private expansionRules: CardExpansionRule[] = [];
  private eventHistory: ContextEvent[] = [];
  private keystrokeBuffer: Date[] = [];
  private lastTextContent = '';
  private projectId: string | null = null;
  private documentId: string | null = null;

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
      isTyping: false,
      sessionStartTime: new Date()
    };

    this.setupDefaultRules();
  }

  // Initialize with project context
  initialize(projectId: string, documentId: string, onCardStateChange?: (cardId: string, newState: CardState) => void) {
    this.projectId = projectId;
    this.documentId = documentId;
    this.onCardStateChange = onCardStateChange;
    
    // Initialize default card states
    this.initializeCardStates();
  }

  // Set up default expansion rules
  private setupDefaultRules() {
    this.expansionRules = [
      // Character mention triggers story card expansion
      {
        cardId: 'story',
        trigger: 'character_mention',
        condition: (event) => event.confidence > 0.8,
        action: 'expand',
        duration: 30000, // 30 seconds
        priority: 'high'
      },
      
      // Fast typing minimizes all cards
      {
        cardId: 'all',
        trigger: 'typing_speed_change',
        condition: (event, metrics) => metrics.wpm > 40,
        action: 'minimize',
        priority: 'medium'
      },
      
      // Long pause shows AI assistant peek
      {
        cardId: 'ai',
        trigger: 'pause_detected',
        condition: (event, metrics) => metrics.pauseDuration > 30000, // 30 seconds
        action: 'peek',
        duration: 15000, // 15 seconds
        priority: 'low'
      },
      
      // Restore cards after typing slows down
      {
        cardId: 'all',
        trigger: 'typing_speed_change',
        condition: (event, metrics) => metrics.wpm <= 40 && metrics.pauseDuration > 5000,
        action: 'expand',
        priority: 'low'
      }
    ];
  }

  // Initialize default card states
  private initializeCardStates() {
    const defaultCards = ['writing', 'story', 'ai'];
    
    for (const cardId of defaultCards) {
      if (!this.cardStates.has(cardId)) {
        this.cardStates.set(cardId, {
          id: cardId,
          currentState: cardId === 'ai' ? 'collapsed' : 'expanded',
          targetState: cardId === 'ai' ? 'collapsed' : 'expanded',
          lastChanged: new Date(),
          isUserOverride: false
        });
      }
    }
  }

  // Process keystroke and update metrics
  onKeystroke(textContent: string, cursorPosition: number) {
    const now = new Date();
    this.keystrokeBuffer.push(now);
    
    // Keep only last 60 seconds of keystrokes for WPM calculation
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    this.keystrokeBuffer = this.keystrokeBuffer.filter(time => time > oneMinuteAgo);
    
    // Update typing metrics
    this.updateTypingMetrics(now);
    
    // Detect character mentions if text changed significantly
    if (this.hasSignificantTextChange(textContent)) {
      this.detectCharacterMentions(textContent, cursorPosition);
      this.lastTextContent = textContent;
    }
    
    // Process context events
    this.processContextEvents();
  }

  // Update typing metrics
  private updateTypingMetrics(now: Date) {
    const timeSinceLastKeystroke = now.getTime() - this.typingMetrics.lastKeystroke.getTime();
    
    // Calculate current WPM (words per minute)
    // Assuming average word length of 5 characters
    const recentKeystrokes = this.keystrokeBuffer.length;
    const currentWPM = (recentKeystrokes / 5) * (60000 / Math.max(60000, now.getTime() - this.keystrokeBuffer[0]?.getTime() || now.getTime()));
    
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

  // Process context events and apply rules
  private processContextEvents() {
    const recentEvents = this.eventHistory.slice(0, 5); // Process last 5 events
    
    for (const event of recentEvents) {
      for (const rule of this.expansionRules) {
        if (rule.trigger === event.type && rule.condition(event, this.typingMetrics)) {
          this.applyRule(rule, event);
        }
      }
    }
  }

  // Apply an expansion rule
  private applyRule(rule: CardExpansionRule, event: ContextEvent) {
    const cardIds = rule.cardId === 'all' ? Array.from(this.cardStates.keys()) : [rule.cardId];
    
    for (const cardId of cardIds) {
      const cardState = this.cardStates.get(cardId);
      if (!cardState || cardState.isUserOverride) continue;
      
      // Don't override higher priority rules
      const existingRule = this.findActiveRule(cardId);
      if (existingRule && existingRule.priority === 'high' && rule.priority !== 'high') {
        continue;
      }
      
      // Apply the rule
      this.updateCardState(cardId, rule.action, rule.duration);
    }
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
    this.keystrokeBuffer = [];
    this.eventHistory = [];
    this.lastTextContent = '';
    this.typingMetrics = {
      wpm: 0,
      averageWPM: 0,
      lastKeystroke: new Date(),
      pauseDuration: 0,
      isTyping: false,
      sessionStartTime: new Date()
    };
    
    // Reset card states to defaults
    this.initializeCardStates();
  }

  // Cleanup
  destroy() {
    // Clear all timers
    for (const cardState of this.cardStates.values()) {
      if (cardState.autoRevertTimer) {
        clearTimeout(cardState.autoRevertTimer);
      }
    }
    
    this.cardStates.clear();
    this.eventHistory = [];
    this.keystrokeBuffer = [];
  }
}

// Export singleton instance
export const contextAwarenessEngine = ContextAwarenessEngine.getInstance();