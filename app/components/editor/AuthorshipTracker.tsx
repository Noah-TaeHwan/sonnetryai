import { useEffect, useRef, useCallback } from "react";
import { useAuthorshipTracking } from "~/hooks/useAuthorshipTracking";
import { useAuthorshipDisplay } from "~/hooks/useAuthorshipDisplay";

interface AuthorshipTrackerProps {
  documentId: string;
  content: string;
  onContentChange: (content: string) => void;
  children: React.ReactNode;
  enabled?: boolean;
  showIndicators?: boolean;
  highContrast?: boolean;
  focusMode?: boolean;
}

export function AuthorshipTracker({
  documentId,
  content,
  onContentChange,
  children,
  enabled = true,
  showIndicators = true,
  highContrast = false,
  focusMode = false,
}: AuthorshipTrackerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastContent = useRef<string>(content);
  const isUpdatingDOM = useRef<boolean>(false);

  const {
    trackHumanInput,
    trackAIAssisted,
    trackAIGenerated,
    trackPastedText,
    updateSegmentPositions,
    cleanupSegments,
  } = useAuthorshipTracking({ documentId, enabled });

  const { loadSegments, getContainerClasses, applyAuthorshipAttributes } =
    useAuthorshipDisplay({
      documentId,
      enabled,
      showIndicators,
      highContrast,
      focusMode,
    });

  /**
   * Apply authorship data attributes to DOM elements
   */
  const refreshAuthorshipDisplay = useCallback(async () => {
    if (!containerRef.current || isUpdatingDOM.current || !enabled) return;

    isUpdatingDOM.current = true;

    try {
      await loadSegments();
      applyAuthorshipAttributes(containerRef.current);
    } catch (error) {
      console.error("Error refreshing authorship display:", error);
    } finally {
      isUpdatingDOM.current = false;
    }
  }, [enabled, loadSegments, applyAuthorshipAttributes]);

  /**
   * Handle content changes and track authorship
   */
  const handleContentChange = useCallback(
    async (newContent: string) => {
      if (!enabled || isUpdatingDOM.current) return;

      const oldContent = lastContent.current;

      // Track human input if content changed
      if (newContent !== oldContent) {
        await trackHumanInput(newContent, oldContent);

        // Update segment positions if needed
        const lengthDelta = newContent.length - oldContent.length;
        if (lengthDelta !== 0) {
          // Find change position (simplified - could be more sophisticated)
          let changePosition = 0;
          while (
            changePosition < Math.min(oldContent.length, newContent.length) &&
            oldContent[changePosition] === newContent[changePosition]
          ) {
            changePosition++;
          }

          await updateSegmentPositions(changePosition, lengthDelta);
        }

        // Clean up invalid segments
        await cleanupSegments(newContent);
      }

      lastContent.current = newContent;
      onContentChange(newContent);

      // Refresh authorship display
      await refreshAuthorshipDisplay();
    },
    [
      enabled,
      trackHumanInput,
      updateSegmentPositions,
      cleanupSegments,
      onContentChange,
      refreshAuthorshipDisplay,
    ]
  );

  /**
   * Handle paste events
   */
  const handlePaste = useCallback(
    async (event: ClipboardEvent) => {
      if (!enabled || typeof window === 'undefined') return;

      const pastedText = event.clipboardData?.getData("text") || "";
      if (pastedText) {
        // Get cursor position (simplified)
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const startPosition = getTextPosition(
            containerRef.current!,
            range.startContainer,
            range.startOffset
          );

          await trackPastedText(startPosition, pastedText);
        }
      }
    },
    [enabled, trackPastedText]
  );

  /**
   * Get text position within the container
   */
  const getTextPosition = (
    container: Element,
    node: Node,
    offset: number
  ): number => {
    if (typeof document === 'undefined') return 0;
    
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      null
    );

    let position = 0;
    let currentNode;

    while ((currentNode = walker.nextNode())) {
      if (currentNode === node) {
        return position + offset;
      }
      position += currentNode.textContent?.length || 0;
    }

    return position;
  };

  // Set up event listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled) return;

    container.addEventListener("paste", handlePaste);

    return () => {
      container.removeEventListener("paste", handlePaste);
    };
  }, [enabled, handlePaste]);

  // Initial authorship display and refresh when display options change
  useEffect(() => {
    if (enabled) {
      refreshAuthorshipDisplay();
    }
  }, [
    enabled,
    showIndicators,
    highContrast,
    focusMode,
    refreshAuthorshipDisplay,
  ]);

  // Expose methods for external use (Ghost Text, AI Chat)
  useEffect(() => {
    if (containerRef.current) {
      // Add methods to the container for external access
      (containerRef.current as any).trackAIAssisted = trackAIAssisted;
      (containerRef.current as any).trackAIGenerated = trackAIGenerated;
      (containerRef.current as any).refreshAuthorshipDisplay =
        refreshAuthorshipDisplay;
      (containerRef.current as any).handleContentChange = handleContentChange;
    }
  }, [
    trackAIAssisted,
    trackAIGenerated,
    refreshAuthorshipDisplay,
    handleContentChange,
  ]);

  return (
    <div
      ref={containerRef}
      className={getContainerClasses()}
      data-document-id={documentId}
      data-authorship-enabled={enabled}
      data-show-indicators={showIndicators}
      data-high-contrast={highContrast}
      data-focus-mode={focusMode}
    >
      {children}
    </div>
  );
}
