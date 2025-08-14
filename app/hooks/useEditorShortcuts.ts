import { useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useKeyboardShortcuts, defaultShortcuts } from '~/lib/keyboard-shortcuts';

interface UseEditorShortcutsProps {
  onSave?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onFind?: () => void;
  onReplace?: () => void;
  onToggleFocusMode?: () => void;
  onExitFocusMode?: () => void;
  onFocusLeftPanel?: () => void;
  onFocusCenterPanel?: () => void;
  onFocusRightPanel?: () => void;
  onOpenAIChat?: () => void;
  onToggleLanguage?: () => void;
  onShowShortcuts?: () => void;
  onAcceptGhostText?: () => void;
  focusMode?: boolean;
}

export function useEditorShortcuts({
  onSave,
  onUndo,
  onRedo,
  onFind,
  onReplace,
  onToggleFocusMode,
  onExitFocusMode,
  onFocusLeftPanel,
  onFocusCenterPanel,
  onFocusRightPanel,
  onOpenAIChat,
  onToggleLanguage,
  onShowShortcuts,
  onAcceptGhostText,
  focusMode = false
}: UseEditorShortcutsProps) {
  const { i18n } = useTranslation();

  // Handle language toggle
  const handleToggleLanguage = useCallback(() => {
    if (onToggleLanguage) {
      onToggleLanguage();
    } else {
      // Default language toggle behavior
      const currentLang = i18n.language;
      const newLang = currentLang === 'ko' ? 'en' : 'ko';
      i18n.changeLanguage(newLang);
    }
  }, [i18n, onToggleLanguage]);

  // Handle focus mode shortcuts
  const handleToggleFocusMode = useCallback(() => {
    if (focusMode && onExitFocusMode) {
      onExitFocusMode();
    } else if (!focusMode && onToggleFocusMode) {
      onToggleFocusMode();
    }
  }, [focusMode, onToggleFocusMode, onExitFocusMode]);

  const handleEscapeKey = useCallback(() => {
    if (focusMode && onExitFocusMode) {
      onExitFocusMode();
    }
  }, [focusMode, onExitFocusMode]);

  // Define shortcuts
  const shortcuts = [
    // Editor shortcuts
    ...(onSave ? [{
      ...defaultShortcuts.save,
      action: onSave
    }] : []),
    
    ...(onUndo ? [{
      ...defaultShortcuts.undo,
      action: onUndo
    }] : []),
    
    ...(onRedo ? [{
      ...defaultShortcuts.redo,
      action: onRedo
    }] : []),
    
    ...(onFind ? [{
      ...defaultShortcuts.find,
      action: onFind
    }] : []),
    
    ...(onReplace ? [{
      ...defaultShortcuts.replace,
      action: onReplace
    }] : []),

    // Navigation shortcuts
    ...(onFocusLeftPanel ? [{
      ...defaultShortcuts.focusLeftPanel,
      action: onFocusLeftPanel,
      enabled: !focusMode // Disable in focus mode
    }] : []),
    
    ...(onFocusCenterPanel ? [{
      ...defaultShortcuts.focusCenterPanel,
      action: onFocusCenterPanel
    }] : []),
    
    ...(onFocusRightPanel ? [{
      ...defaultShortcuts.focusRightPanel,
      action: onFocusRightPanel,
      enabled: !focusMode // Disable in focus mode
    }] : []),

    // Focus mode shortcuts
    ...(onToggleFocusMode || onExitFocusMode ? [{
      ...defaultShortcuts.toggleFocusMode,
      action: handleToggleFocusMode
    }] : []),
    
    {
      ...defaultShortcuts.exitFocusMode,
      action: handleEscapeKey,
      enabled: focusMode
    },

    // AI shortcuts
    ...(onOpenAIChat ? [{
      ...defaultShortcuts.openAIChat,
      action: onOpenAIChat,
      enabled: !focusMode // Disable in focus mode
    }] : []),
    
    ...(onAcceptGhostText ? [{
      ...defaultShortcuts.acceptGhostText,
      action: onAcceptGhostText
    }] : []),

    // General shortcuts
    {
      ...defaultShortcuts.toggleLanguage,
      action: handleToggleLanguage
    },
    
    ...(onShowShortcuts ? [{
      ...defaultShortcuts.showShortcuts,
      action: onShowShortcuts
    }] : [])
  ];

  // Register shortcuts
  useKeyboardShortcuts(shortcuts, [
    onSave,
    onUndo,
    onRedo,
    onFind,
    onReplace,
    onToggleFocusMode,
    onExitFocusMode,
    onFocusLeftPanel,
    onFocusCenterPanel,
    onFocusRightPanel,
    onOpenAIChat,
    onToggleLanguage,
    onShowShortcuts,
    onAcceptGhostText,
    focusMode,
    handleToggleLanguage,
    handleToggleFocusMode,
    handleEscapeKey
  ]);

  return {
    shortcuts,
    handleToggleLanguage
  };
}

// Hook for panel focus management
export function usePanelFocus() {
  const focusPanel = useCallback((panelId: 'left' | 'center' | 'right') => {
    if (typeof document === 'undefined') return;
    
    // Find the panel element and focus it
    const panelSelectors = {
      left: '[data-panel="left"]',
      center: '[data-panel="center"]',
      right: '[data-panel="right"]'
    };

    const panel = document.querySelector(panelSelectors[panelId]) as HTMLElement;
    if (panel) {
      // Find the first focusable element in the panel
      const focusableElements = panel.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      
      if (focusableElements.length > 0) {
        (focusableElements[0] as HTMLElement).focus();
      } else {
        // If no focusable elements, focus the panel itself
        panel.setAttribute('tabindex', '-1');
        panel.focus();
        panel.removeAttribute('tabindex');
      }
    }
  }, []);

  return { focusPanel };
}

// Hook for find and replace functionality
export function useFindReplace() {
  const showFindDialog = useCallback(() => {
    // Implementation would depend on your find dialog component
    console.log('Show find dialog');
  }, []);

  const showReplaceDialog = useCallback(() => {
    // Implementation would depend on your replace dialog component
    console.log('Show replace dialog');
  }, []);

  return {
    showFindDialog,
    showReplaceDialog
  };
}