import { useState, useEffect, useCallback } from 'react';
import { contextAwarenessEngine, type CardState, type TypingMetrics } from '~/lib/context-awareness-engine';

export interface UseContextAwarenessProps {
  projectId: string;
  documentId: string;
  enabled?: boolean;
}

export interface UseContextAwarenessReturn {
  cardStates: Map<string, CardState>;
  typingMetrics: TypingMetrics;
  onKeystroke: (textContent: string, cursorPosition: number) => void;
  setCardState: (cardId: string, state: CardState['currentState'], isUserOverride?: boolean) => void;
  getCardState: (cardId: string) => CardState | null;
  isCardExpanded: (cardId: string) => boolean;
  isCardMinimized: (cardId: string) => boolean;
  resetSession: () => void;
}

export function useContextAwareness({
  projectId,
  documentId,
  enabled = true
}: UseContextAwarenessProps): UseContextAwarenessReturn {
  const [cardStates, setCardStates] = useState<Map<string, CardState>>(new Map());
  const [typingMetrics, setTypingMetrics] = useState<TypingMetrics>({
    wpm: 0,
    averageWPM: 0,
    lastKeystroke: new Date(),
    pauseDuration: 0,
    isTyping: false,
    sessionStartTime: new Date()
  });

  // Initialize context awareness engine
  useEffect(() => {
    if (!enabled || !projectId || !documentId) return;

    const handleCardStateChange = (cardId: string, newState: CardState) => {
      setCardStates(prev => {
        const newMap = new Map(prev);
        newMap.set(cardId, newState);
        return newMap;
      });
    };

    contextAwarenessEngine.initialize(projectId, documentId, handleCardStateChange);
    
    // Load initial states
    setCardStates(contextAwarenessEngine.getAllCardStates());
    setTypingMetrics(contextAwarenessEngine.getTypingMetrics());

    return () => {
      // Cleanup is handled by the singleton, but we can reset session
      contextAwarenessEngine.resetSession();
    };
  }, [projectId, documentId, enabled]);

  // Update typing metrics periodically
  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(() => {
      setTypingMetrics(contextAwarenessEngine.getTypingMetrics());
    }, 1000);

    return () => clearInterval(interval);
  }, [enabled]);

  // Handle keystroke events
  const onKeystroke = useCallback((textContent: string, cursorPosition: number) => {
    if (!enabled) return;
    
    contextAwarenessEngine.onKeystroke(textContent, cursorPosition);
    setTypingMetrics(contextAwarenessEngine.getTypingMetrics());
  }, [enabled]);

  // Set card state manually
  const setCardState = useCallback((
    cardId: string, 
    state: CardState['currentState'], 
    isUserOverride = true
  ) => {
    if (!enabled) return;
    
    contextAwarenessEngine.setCardState(cardId, state, isUserOverride);
    setCardStates(contextAwarenessEngine.getAllCardStates());
  }, [enabled]);

  // Get specific card state
  const getCardState = useCallback((cardId: string): CardState | null => {
    return cardStates.get(cardId) || null;
  }, [cardStates]);

  // Check if card is expanded
  const isCardExpanded = useCallback((cardId: string): boolean => {
    const state = getCardState(cardId);
    return state?.currentState === 'expanded';
  }, [getCardState]);

  // Check if card is minimized
  const isCardMinimized = useCallback((cardId: string): boolean => {
    const state = getCardState(cardId);
    return state?.currentState === 'minimized';
  }, [getCardState]);

  // Reset session
  const resetSession = useCallback(() => {
    if (!enabled) return;
    
    contextAwarenessEngine.resetSession();
    setCardStates(contextAwarenessEngine.getAllCardStates());
    setTypingMetrics(contextAwarenessEngine.getTypingMetrics());
  }, [enabled]);

  return {
    cardStates,
    typingMetrics,
    onKeystroke,
    setCardState,
    getCardState,
    isCardExpanded,
    isCardMinimized,
    resetSession
  };
}