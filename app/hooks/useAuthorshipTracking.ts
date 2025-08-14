import { useCallback, useRef, useEffect } from 'react';
import { authorshipLedger, type AuthorshipMetadata } from '~/lib/authorship-ledger';

export interface AuthorshipTrackingOptions {
  documentId: string;
  enabled?: boolean;
  trackTypingSpeed?: boolean;
  batchDelay?: number;
}

export interface TextChange {
  startPosition: number;
  endPosition: number;
  insertedText: string;
  deletedText: string;
  changeType: 'insert' | 'delete' | 'replace';
}

export function useAuthorshipTracking(options: AuthorshipTrackingOptions) {
  const { documentId, enabled = true, trackTypingSpeed = true } = options;
  
  const lastChangeTime = useRef<number>(Date.now());
  const typingSpeedBuffer = useRef<number[]>([]);
  const sessionId = useRef<string>(crypto.randomUUID());
  const lastContent = useRef<string>('');
  const changeBuffer = useRef<TextChange[]>([]);

  /**
   * Calculate current typing speed in WPM
   */
  const calculateTypingSpeed = useCallback((): number => {
    if (!trackTypingSpeed || typingSpeedBuffer.current.length < 2) return 0;
    
    const recentSpeeds = typingSpeedBuffer.current.slice(-10); // Last 10 measurements
    const avgSpeed = recentSpeeds.reduce((sum, speed) => sum + speed, 0) / recentSpeeds.length;
    return Math.round(avgSpeed);
  }, [trackTypingSpeed]);

  /**
   * Update typing speed measurement
   */
  const updateTypingSpeed = useCallback((charactersTyped: number): void => {
    if (!trackTypingSpeed) return;
    
    const now = Date.now();
    const timeDelta = now - lastChangeTime.current;
    
    if (timeDelta > 0 && charactersTyped > 0) {
      // Calculate WPM (assuming 5 characters per word)
      const wpm = (charactersTyped / 5) / (timeDelta / 60000);
      typingSpeedBuffer.current.push(wpm);
      
      // Keep only recent measurements
      if (typingSpeedBuffer.current.length > 20) {
        typingSpeedBuffer.current = typingSpeedBuffer.current.slice(-20);
      }
    }
    
    lastChangeTime.current = now;
  }, [trackTypingSpeed]);

  /**
   * Detect text changes and determine change type
   */
  const detectTextChange = useCallback((oldText: string, newText: string): TextChange | null => {
    if (oldText === newText) return null;

    // Find the first difference
    let startPos = 0;
    while (startPos < Math.min(oldText.length, newText.length) && 
           oldText[startPos] === newText[startPos]) {
      startPos++;
    }

    // Find the last difference
    let oldEndPos = oldText.length;
    let newEndPos = newText.length;
    while (oldEndPos > startPos && newEndPos > startPos && 
           oldText[oldEndPos - 1] === newText[newEndPos - 1]) {
      oldEndPos--;
      newEndPos--;
    }

    const deletedText = oldText.substring(startPos, oldEndPos);
    const insertedText = newText.substring(startPos, newEndPos);

    let changeType: 'insert' | 'delete' | 'replace';
    if (deletedText.length === 0) {
      changeType = 'insert';
    } else if (insertedText.length === 0) {
      changeType = 'delete';
    } else {
      changeType = 'replace';
    }

    return {
      startPosition: startPos,
      endPosition: startPos + insertedText.length,
      insertedText,
      deletedText,
      changeType
    };
  }, []);

  /**
   * Track human text input
   */
  const trackHumanInput = useCallback(async (
    content: string,
    previousContent?: string
  ): Promise<void> => {
    if (!enabled) return;

    const oldContent = previousContent || lastContent.current;
    const change = detectTextChange(oldContent, content);
    
    if (!change || change.changeType === 'delete') {
      lastContent.current = content;
      return;
    }

    // Update typing speed
    updateTypingSpeed(change.insertedText.length);

    // Create metadata
    const metadata: AuthorshipMetadata = {
      typingSpeed: calculateTypingSpeed(),
      sessionId: sessionId.current,
      timestamp: new Date(),
      inputMethod: 'keyboard',
      userAgent: navigator.userAgent
    };

    // Track the segment
    await authorshipLedger.trackHumanText(
      documentId,
      change.startPosition,
      change.endPosition,
      change.insertedText,
      metadata
    );

    lastContent.current = content;
  }, [enabled, documentId, updateTypingSpeed, calculateTypingSpeed, detectTextChange]);

  /**
   * Track AI-assisted text (Ghost Text acceptance)
   */
  const trackAIAssisted = useCallback(async (
    startPosition: number,
    insertedText: string,
    aiModel: string,
    aiPrompt?: string,
    confidenceScore?: number
  ): Promise<void> => {
    if (!enabled) return;

    const metadata: AuthorshipMetadata = {
      typingSpeed: calculateTypingSpeed(),
      sessionId: sessionId.current,
      timestamp: new Date(),
      inputMethod: 'ghost_text',
      userAgent: navigator.userAgent
    };

    await authorshipLedger.trackAIAssistedText(
      documentId,
      startPosition,
      startPosition + insertedText.length,
      insertedText,
      aiModel,
      aiPrompt,
      confidenceScore,
      metadata
    );
  }, [enabled, documentId, calculateTypingSpeed]);

  /**
   * Track AI-generated text (from AI chat)
   */
  const trackAIGenerated = useCallback(async (
    startPosition: number,
    insertedText: string,
    aiModel: string,
    aiPrompt: string,
    confidenceScore?: number
  ): Promise<void> => {
    if (!enabled) return;

    const metadata: AuthorshipMetadata = {
      sessionId: sessionId.current,
      timestamp: new Date(),
      inputMethod: 'ai_chat',
      userAgent: navigator.userAgent
    };

    await authorshipLedger.trackAIGeneratedText(
      documentId,
      startPosition,
      startPosition + insertedText.length,
      insertedText,
      aiModel,
      aiPrompt,
      confidenceScore,
      metadata
    );
  }, [enabled, documentId]);

  /**
   * Handle text paste operations
   */
  const trackPastedText = useCallback(async (
    startPosition: number,
    insertedText: string
  ): Promise<void> => {
    if (!enabled) return;

    const metadata: AuthorshipMetadata = {
      sessionId: sessionId.current,
      timestamp: new Date(),
      inputMethod: 'paste',
      userAgent: navigator.userAgent
    };

    await authorshipLedger.trackHumanText(
      documentId,
      startPosition,
      startPosition + insertedText.length,
      insertedText,
      metadata
    );
  }, [enabled, documentId]);

  /**
   * Update segment positions after content changes
   */
  const updateSegmentPositions = useCallback(async (
    changePosition: number,
    lengthDelta: number
  ): Promise<void> => {
    if (!enabled) return;
    
    await authorshipLedger.updateSegmentPositions(
      documentId,
      changePosition,
      lengthDelta
    );
  }, [enabled, documentId]);

  /**
   * Clean up invalid segments
   */
  const cleanupSegments = useCallback(async (content: string): Promise<void> => {
    if (!enabled) return;
    
    await authorshipLedger.cleanupInvalidSegments(documentId, content);
  }, [enabled, documentId]);

  /**
   * Get authorship statistics
   */
  const getAuthorshipStats = useCallback(async () => {
    if (!enabled) return null;
    
    return await authorshipLedger.getAuthorshipStats(documentId);
  }, [enabled, documentId]);

  /**
   * Flush any pending segments
   */
  const flushPendingSegments = useCallback(async (): Promise<void> => {
    if (!enabled) return;
    
    await authorshipLedger.flushPendingSegments();
  }, [enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      flushPendingSegments();
    };
  }, [flushPendingSegments]);

  return {
    trackHumanInput,
    trackAIAssisted,
    trackAIGenerated,
    trackPastedText,
    updateSegmentPositions,
    cleanupSegments,
    getAuthorshipStats,
    flushPendingSegments,
    currentTypingSpeed: calculateTypingSpeed(),
    sessionId: sessionId.current
  };
}