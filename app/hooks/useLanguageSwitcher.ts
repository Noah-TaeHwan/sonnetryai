import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { keyboardShortcutManager } from '~/lib/keyboard-shortcuts';
// Re-export from multilingual engine to avoid circular imports
export type { SupportedLanguage } from '~/lib/multilingual-ghost-text-engine';
import type { SupportedLanguage } from '~/lib/multilingual-ghost-text-engine';

export interface LanguageSwitcherState {
  currentLanguage: SupportedLanguage;
  isTransitioning: boolean;
  availableLanguages: Array<{
    code: SupportedLanguage;
    name: string;
    nativeName: string;
  }>;
}

export function useLanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  const availableLanguages = [
    { code: 'ko' as const, name: 'Korean', nativeName: '한국어' },
    { code: 'en' as const, name: 'English', nativeName: 'English' }
  ];

  const currentLanguage = i18n.language as SupportedLanguage;

  // Save user state (cursor position, selection, etc.)
  const saveUserState = useCallback(() => {
    if (typeof window === 'undefined') return null;

    const activeElement = document.activeElement;
    let state = null;

    if (activeElement) {
      if (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT') {
        const input = activeElement as HTMLInputElement | HTMLTextAreaElement;
        state = {
          elementId: activeElement.id,
          selectionStart: input.selectionStart,
          selectionEnd: input.selectionEnd,
          scrollTop: input.scrollTop
        };
      } else if ((activeElement as HTMLElement).contentEditable === 'true') {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          state = {
            elementId: activeElement.id,
            startOffset: range.startOffset,
            endOffset: range.endOffset,
            scrollTop: activeElement.scrollTop
          };
        }
      }
    }

    return state;
  }, []);

  // Restore user state after language change
  const restoreUserState = useCallback((state: any) => {
    if (!state || typeof window === 'undefined') return;

    // Use setTimeout to ensure DOM has updated
    setTimeout(() => {
      const element = document.getElementById(state.elementId);
      if (!element) return;

      if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        const input = element as HTMLInputElement | HTMLTextAreaElement;
        input.focus();
        if (state.selectionStart !== null && state.selectionEnd !== null) {
          input.setSelectionRange(state.selectionStart, state.selectionEnd);
        }
        if (state.scrollTop !== null) {
          input.scrollTop = state.scrollTop;
        }
      } else if ((element as HTMLElement).contentEditable === 'true') {
        element.focus();
        if (state.startOffset !== null && state.endOffset !== null) {
          const selection = window.getSelection();
          const range = document.createRange();
          try {
            range.setStart(element.firstChild || element, state.startOffset);
            range.setEnd(element.firstChild || element, state.endOffset);
            selection?.removeAllRanges();
            selection?.addRange(range);
          } catch (e) {
            // Ignore range errors
          }
        }
        if (state.scrollTop !== null) {
          element.scrollTop = state.scrollTop;
        }
      }
    }, 100);
  }, []);

  // Show language change notification
  const showLanguageNotification = useCallback((_newLanguage: SupportedLanguage) => {
    setShowNotification(true);
    
    // Auto-hide notification after 3 seconds
    setTimeout(() => {
      setShowNotification(false);
    }, 3000);
  }, []);

  // Switch language with animation and state preservation
  const switchLanguage = useCallback(async (newLanguage: SupportedLanguage) => {
    if (newLanguage === currentLanguage || isTransitioning) return;

    setIsTransitioning(true);
    
    // Save current user state
    const userState = saveUserState();

    try {
      // Change language
      await i18n.changeLanguage(newLanguage);
      
      // Show notification
      showLanguageNotification(newLanguage);
      
      // Restore user state after a brief delay for DOM updates
      setTimeout(() => {
        restoreUserState(userState);
        setIsTransitioning(false);
      }, 300);
      
    } catch (error) {
      console.error('Failed to switch language:', error);
      setIsTransitioning(false);
    }
  }, [currentLanguage, isTransitioning, i18n, saveUserState, restoreUserState, showLanguageNotification]);

  // Toggle between available languages
  const toggleLanguage = useCallback(() => {
    const currentIndex = availableLanguages.findIndex(lang => lang.code === currentLanguage);
    const nextIndex = (currentIndex + 1) % availableLanguages.length;
    const nextLanguage = availableLanguages[nextIndex].code;
    switchLanguage(nextLanguage);
  }, [currentLanguage, availableLanguages, switchLanguage]);

  // Register keyboard shortcut
  useEffect(() => {
    keyboardShortcutManager.register({
      id: 'toggle-language',
      key: 'l',
      ctrlKey: true,
      shiftKey: true,
      description: t('common.toggleLanguage', 'Toggle Language'),
      category: 'general',
      action: toggleLanguage,
      enabled: true
    });

    return () => {
      keyboardShortcutManager.unregister('toggle-language');
    };
  }, [toggleLanguage, t]);

  // Get language display info
  const getLanguageInfo = useCallback((code: SupportedLanguage) => {
    return availableLanguages.find(lang => lang.code === code);
  }, [availableLanguages]);

  const state: LanguageSwitcherState = {
    currentLanguage,
    isTransitioning,
    availableLanguages
  };

  return {
    ...state,
    switchLanguage,
    toggleLanguage,
    getLanguageInfo,
    showNotification,
    hideNotification: () => setShowNotification(false)
  };
}