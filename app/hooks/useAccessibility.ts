import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

export interface AccessibilitySettings {
  highContrast: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  reducedMotion: boolean;
  screenReaderMode: boolean;
}

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  description: string;
  action: () => void;
  category: 'chat' | 'editor' | 'navigation' | 'general';
}

const DEFAULT_SETTINGS: AccessibilitySettings = {
  highContrast: false,
  fontSize: 'medium',
  reducedMotion: false,
  screenReaderMode: false,
};

const FONT_SIZE_MAP = {
  small: '14px',
  medium: '16px',
  large: '18px',
  'extra-large': '20px',
};

export function useAccessibility() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<AccessibilitySettings>(DEFAULT_SETTINGS);
  const [shortcuts, setShortcuts] = useState<KeyboardShortcut[]>([]);
  const [helpVisible, setHelpVisible] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('accessibility-settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      } catch (error) {
        console.warn('Failed to parse accessibility settings:', error);
      }
    }

    // Detect system preferences
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prefersHighContrast = window.matchMedia('(prefers-contrast: high)').matches;
    
    if (prefersReducedMotion || prefersHighContrast) {
      setSettings(prev => ({
        ...prev,
        reducedMotion: prefersReducedMotion,
        highContrast: prefersHighContrast,
      }));
    }
  }, []);

  // Save settings to localStorage when changed
  useEffect(() => {
    localStorage.setItem('accessibility-settings', JSON.stringify(settings));
    applyAccessibilitySettings(settings);
  }, [settings]);

  // Apply settings to document
  const applyAccessibilitySettings = useCallback((settings: AccessibilitySettings) => {
    const root = document.documentElement;
    
    // High contrast mode
    if (settings.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    // Font size
    root.style.setProperty('--accessibility-font-size', FONT_SIZE_MAP[settings.fontSize]);

    // Reduced motion
    if (settings.reducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }

    // Screen reader mode
    if (settings.screenReaderMode) {
      root.classList.add('screen-reader-mode');
    } else {
      root.classList.remove('screen-reader-mode');
    }
  }, []);

  // Register keyboard shortcut
  const registerShortcut = useCallback((shortcut: KeyboardShortcut) => {
    setShortcuts(prev => {
      const existing = prev.find(s => 
        s.key === shortcut.key && 
        s.ctrlKey === shortcut.ctrlKey && 
        s.shiftKey === shortcut.shiftKey && 
        s.altKey === shortcut.altKey
      );
      
      if (existing) {
        return prev.map(s => s === existing ? shortcut : s);
      }
      
      return [...prev, shortcut];
    });
  }, []);

  // Unregister keyboard shortcut
  const unregisterShortcut = useCallback((key: string, modifiers?: { ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean }) => {
    setShortcuts(prev => prev.filter(s => 
      !(s.key === key && 
        s.ctrlKey === modifiers?.ctrlKey && 
        s.shiftKey === modifiers?.shiftKey && 
        s.altKey === modifiers?.altKey)
    ));
  }, []);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Toggle help with Ctrl+/
      if (event.ctrlKey && event.key === '/') {
        event.preventDefault();
        setHelpVisible(prev => !prev);
        return;
      }

      // Find matching shortcut
      const shortcut = shortcuts.find(s => 
        s.key === event.key &&
        !!s.ctrlKey === event.ctrlKey &&
        !!s.shiftKey === event.shiftKey &&
        !!s.altKey === event.altKey
      );

      if (shortcut) {
        event.preventDefault();
        shortcut.action();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);

  // Update setting
  const updateSetting = useCallback(<K extends keyof AccessibilitySettings>(
    key: K, 
    value: AccessibilitySettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  // Toggle help visibility
  const toggleHelp = useCallback(() => {
    setHelpVisible(prev => !prev);
  }, []);

  // Get ARIA attributes for elements
  const getAriaAttributes = useCallback((role: string, label?: string, describedBy?: string) => {
    const attributes: Record<string, string> = {
      role,
    };

    if (label) {
      attributes['aria-label'] = label;
    }

    if (describedBy) {
      attributes['aria-describedby'] = describedBy;
    }

    if (settings.screenReaderMode) {
      attributes['aria-live'] = 'polite';
    }

    return attributes;
  }, [settings.screenReaderMode]);

  // Announce to screen readers
  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, []);

  return {
    settings,
    shortcuts,
    helpVisible,
    updateSetting,
    registerShortcut,
    unregisterShortcut,
    toggleHelp,
    getAriaAttributes,
    announce,
    applyAccessibilitySettings,
  };
}

// Screen reader only utility class
export const srOnly = 'absolute w-px h-px p-0 -m-px overflow-hidden whitespace-nowrap border-0';