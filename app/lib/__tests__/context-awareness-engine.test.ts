import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ContextAwarenessEngine } from '../context-awareness-engine';

// Mock character mention tracker
vi.mock('../character-mention-tracker', () => ({
  characterMentionTracker: {
    trackMentionInRealTime: vi.fn(() => Promise.resolve([
      { id: '1', name: 'John', role: 'protagonist' }
    ]))
  }
}));

describe('ContextAwarenessEngine', () => {
  let engine: ContextAwarenessEngine;
  const projectId = 'test-project';
  const documentId = 'test-document';

  beforeEach(() => {
    engine = ContextAwarenessEngine.getInstance();
    engine.initialize(projectId, documentId);
  });

  it('should initialize with default card states', () => {
    const cardStates = engine.getAllCardStates();
    
    expect(cardStates.has('writing')).toBe(true);
    expect(cardStates.has('story')).toBe(true);
    expect(cardStates.has('ai')).toBe(true);
    
    expect(engine.getCardState('writing')?.currentState).toBe('expanded');
    expect(engine.getCardState('story')?.currentState).toBe('expanded');
    expect(engine.getCardState('ai')?.currentState).toBe('collapsed');
  });

  it('should update typing metrics on keystroke', () => {
    const initialMetrics = engine.getTypingMetrics();
    expect(initialMetrics.wpm).toBe(0);
    
    // Simulate multiple keystrokes
    for (let i = 0; i < 10; i++) {
      engine.onKeystroke('Hello world! This is a test.', i);
    }
    
    const updatedMetrics = engine.getTypingMetrics();
    expect(updatedMetrics.wpm).toBeGreaterThan(0);
    expect(updatedMetrics.isTyping).toBe(true);
  });

  it('should allow manual card state changes', () => {
    engine.setCardState('writing', 'collapsed', true);
    
    const cardState = engine.getCardState('writing');
    expect(cardState?.currentState).toBe('collapsed');
    expect(cardState?.isUserOverride).toBe(true);
  });

  it('should track recent events', async () => {
    // Simulate character mention
    await engine.onKeystroke('John walked into the room', 20);
    
    const recentEvents = engine.getRecentEvents(5);
    expect(recentEvents.length).toBeGreaterThan(0);
    
    const hasCharacterMention = recentEvents.some(event => 
      event.type === 'character_mention'
    );
    expect(hasCharacterMention).toBe(true);
  });

  it('should reset session properly', () => {
    // Add some activity
    engine.onKeystroke('Some text', 10);
    engine.setCardState('writing', 'collapsed');
    
    // Reset session
    engine.resetSession();
    
    const metrics = engine.getTypingMetrics();
    expect(metrics.wpm).toBe(0);
    expect(metrics.isTyping).toBe(false);
    
    const events = engine.getRecentEvents();
    expect(events.length).toBe(0);
  });

  it('should calculate session duration', () => {
    const duration1 = engine.getCurrentSessionDuration();
    expect(duration1).toBeGreaterThanOrEqual(0);
    
    // Wait a bit
    setTimeout(() => {
      const duration2 = engine.getCurrentSessionDuration();
      expect(duration2).toBeGreaterThan(duration1);
    }, 10);
  });
});