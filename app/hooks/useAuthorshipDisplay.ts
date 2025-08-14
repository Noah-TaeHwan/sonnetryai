import { useState, useEffect, useCallback } from 'react';
import { authorshipLedger } from '~/lib/authorship-ledger';
import type { TextSegment } from '~/lib/database.types';

export interface AuthorshipDisplayOptions {
  documentId: string;
  enabled?: boolean;
  showIndicators?: boolean;
  highContrast?: boolean;
  focusMode?: boolean;
}

export interface AuthorshipDisplayState {
  showIndicators: boolean;
  highContrast: boolean;
  focusMode: boolean;
  segments: TextSegment[];
  isLoading: boolean;
  error: string | null;
}

export function useAuthorshipDisplay(options: AuthorshipDisplayOptions) {
  const { documentId, enabled = true, showIndicators = true, highContrast = false, focusMode = false } = options;
  
  const [state, setState] = useState<AuthorshipDisplayState>({
    showIndicators,
    highContrast,
    focusMode,
    segments: [],
    isLoading: false,
    error: null
  });

  // Load authorship segments
  const loadSegments = useCallback(async () => {
    if (!enabled || !documentId) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const segments = await authorshipLedger.getDocumentAuthorship(documentId);
      setState(prev => ({ ...prev, segments, isLoading: false }));
    } catch (error) {
      console.error('Failed to load authorship segments:', error);
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Failed to load authorship data',
        isLoading: false 
      }));
    }
  }, [enabled, documentId]);

  // Toggle indicators visibility
  const toggleIndicators = useCallback((show?: boolean) => {
    setState(prev => ({ 
      ...prev, 
      showIndicators: show !== undefined ? show : !prev.showIndicators 
    }));
  }, []);

  // Toggle high contrast mode
  const toggleHighContrast = useCallback((enabled?: boolean) => {
    setState(prev => ({ 
      ...prev, 
      highContrast: enabled !== undefined ? enabled : !prev.highContrast 
    }));
  }, []);

  // Toggle focus mode
  const toggleFocusMode = useCallback((enabled?: boolean) => {
    setState(prev => ({ 
      ...prev, 
      focusMode: enabled !== undefined ? enabled : !prev.focusMode 
    }));
  }, []);

  // Apply authorship classes to container
  const getContainerClasses = useCallback(() => {
    const classes = ['authorship-tracker'];
    
    if (!state.showIndicators || state.focusMode) {
      classes.push('authorship-disabled');
    }
    
    if (state.highContrast) {
      classes.push('authorship-high-contrast');
    }
    
    if (state.focusMode) {
      classes.push('focus-mode');
    }
    
    return classes.join(' ');
  }, [state.showIndicators, state.highContrast, state.focusMode]);

  // Get segment at position
  const getSegmentAtPosition = useCallback((position: number): TextSegment | null => {
    return state.segments.find(segment => 
      position >= segment.start_position && position < segment.end_position
    ) || null;
  }, [state.segments]);

  // Get segments in range
  const getSegmentsInRange = useCallback((start: number, end: number): TextSegment[] => {
    return state.segments.filter(segment => 
      segment.start_position < end && segment.end_position > start
    );
  }, [state.segments]);

  // Apply DOM attributes to text elements
  const applyAuthorshipAttributes = useCallback((container: HTMLElement) => {
    if (!enabled || !state.showIndicators || state.focusMode) {
      // Remove all authorship attributes
      const elements = container.querySelectorAll('[data-author]');
      elements.forEach(element => {
        element.removeAttribute('data-author');
        element.removeAttribute('data-ai-model');
        element.removeAttribute('data-confidence');
        element.removeAttribute('data-timestamp');
        element.classList.remove('authorship-human', 'authorship-ai_assisted', 'authorship-ai_generated');
      });
      return;
    }

    // Apply authorship attributes based on segments
    const textNodes = getTextNodes(container);
    let currentPosition = 0;
    
    textNodes.forEach(textNode => {
      const nodeLength = textNode.textContent?.length || 0;
      const nodeStart = currentPosition;
      const nodeEnd = currentPosition + nodeLength;
      
      // Find overlapping segments
      const overlappingSegments = getSegmentsInRange(nodeStart, nodeEnd);
      
      if (overlappingSegments.length > 0) {
        // Use the first segment for simplicity (could be more sophisticated)
        const segment = overlappingSegments[0];
        const element = textNode.parentElement;
        
        if (element) {
          element.setAttribute('data-author', segment.authorship_type);
          element.classList.add(`authorship-${segment.authorship_type}`);
          
          if (segment.ai_model) {
            element.setAttribute('data-ai-model', segment.ai_model);
          }
          
          if (segment.confidence_score !== null) {
            element.setAttribute('data-confidence', segment.confidence_score.toString());
          }
          
          element.setAttribute('data-timestamp', segment.created_at);
        }
      }
      
      currentPosition = nodeEnd;
    });
  }, [enabled, state.showIndicators, state.focusMode, getSegmentsInRange]);

  // Get all text nodes in an element
  const getTextNodes = (element: Element): Text[] => {
    const textNodes: Text[] = [];
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );
    
    let node;
    while (node = walker.nextNode()) {
      if (node.textContent && node.textContent.trim()) {
        textNodes.push(node as Text);
      }
    }
    
    return textNodes;
  };

  // Load segments on mount and when document changes
  useEffect(() => {
    loadSegments();
  }, [loadSegments]);

  // Update state when options change
  useEffect(() => {
    setState(prev => ({
      ...prev,
      showIndicators: showIndicators && !focusMode,
      highContrast,
      focusMode
    }));
  }, [showIndicators, highContrast, focusMode]);

  return {
    ...state,
    loadSegments,
    toggleIndicators,
    toggleHighContrast,
    toggleFocusMode,
    getContainerClasses,
    getSegmentAtPosition,
    getSegmentsInRange,
    applyAuthorshipAttributes
  };
}