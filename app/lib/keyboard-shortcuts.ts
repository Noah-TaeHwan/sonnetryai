import { useEffect, useCallback, useRef } from 'react';

export interface KeyboardShortcut {
  id: string;
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  description: string;
  category: 'editor' | 'navigation' | 'focus' | 'ai' | 'general';
  action: () => void;
  enabled?: boolean;
  preventDefault?: boolean;
}

export interface ShortcutCategory {
  id: string;
  name: string;
  shortcuts: KeyboardShortcut[];
}

class KeyboardShortcutManager {
  private shortcuts = new Map<string, KeyboardShortcut>();
  private listeners = new Set<(event: KeyboardEvent) => void>();
  private isEnabled = true;
  private isInitialized = false;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.init();
  }

  private init() {
    // Only initialize on client side
    if (typeof window !== 'undefined' && typeof document !== 'undefined' && !this.isInitialized) {
      document.addEventListener('keydown', this.handleKeyDown);
      this.isInitialized = true;
    }
  }

  private handleKeyDown(event: KeyboardEvent) {
    if (!this.isEnabled || typeof window === 'undefined') return;

    // Don't trigger shortcuts when typing in input fields
    const target = event.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.contentEditable === 'true'
    ) {
      // Allow some shortcuts even in input fields
      const allowedInInputs = ['Escape', 'F1'];
      if (!allowedInInputs.includes(event.key)) {
        return;
      }
    }

    const shortcutKey = this.getShortcutKey(event);
    const shortcut = this.shortcuts.get(shortcutKey);

    if (shortcut && shortcut.enabled !== false) {
      if (shortcut.preventDefault !== false) {
        event.preventDefault();
      }
      shortcut.action();
    }
  }

  private getShortcutKey(event: KeyboardEvent): string {
    const parts: string[] = [];
    
    if (event.ctrlKey || event.metaKey) parts.push('ctrl');
    if (event.shiftKey) parts.push('shift');
    if (event.altKey) parts.push('alt');
    
    parts.push(event.key.toLowerCase());
    
    return parts.join('+');
  }

  register(shortcut: KeyboardShortcut): void {
    // Ensure initialization on client side
    this.init();
    const key = this.buildShortcutKey(shortcut);
    this.shortcuts.set(key, { ...shortcut, id: shortcut.id });
  }

  unregister(shortcutId: string): void {
    for (const [key, shortcut] of this.shortcuts.entries()) {
      if (shortcut.id === shortcutId) {
        this.shortcuts.delete(key);
        break;
      }
    }
  }

  private buildShortcutKey(shortcut: KeyboardShortcut): string {
    const parts: string[] = [];
    
    if (shortcut.ctrlKey || shortcut.metaKey) parts.push('ctrl');
    if (shortcut.shiftKey) parts.push('shift');
    if (shortcut.altKey) parts.push('alt');
    
    parts.push(shortcut.key.toLowerCase());
    
    return parts.join('+');
  }

  enable(): void {
    this.isEnabled = true;
  }

  disable(): void {
    this.isEnabled = false;
  }

  getShortcuts(): KeyboardShortcut[] {
    return Array.from(this.shortcuts.values());
  }

  getShortcutsByCategory(): ShortcutCategory[] {
    const categories = new Map<string, ShortcutCategory>();
    
    for (const shortcut of this.shortcuts.values()) {
      if (!categories.has(shortcut.category)) {
        categories.set(shortcut.category, {
          id: shortcut.category,
          name: this.getCategoryName(shortcut.category),
          shortcuts: []
        });
      }
      categories.get(shortcut.category)!.shortcuts.push(shortcut);
    }
    
    return Array.from(categories.values());
  }

  private getCategoryName(category: string): string {
    const names = {
      editor: 'Editor',
      navigation: 'Navigation',
      focus: 'Focus Mode',
      ai: 'AI Assistant',
      general: 'General'
    };
    return names[category as keyof typeof names] || category;
  }

  destroy(): void {
    if (typeof document !== 'undefined' && this.isInitialized) {
      document.removeEventListener('keydown', this.handleKeyDown);
    }
    this.shortcuts.clear();
    this.listeners.clear();
    this.isInitialized = false;
  }
}

// Create manager instance only on client side
let keyboardShortcutManagerInstance: KeyboardShortcutManager | null = null;

export const keyboardShortcutManager = {
  getInstance(): KeyboardShortcutManager {
    if (!keyboardShortcutManagerInstance && typeof window !== 'undefined') {
      keyboardShortcutManagerInstance = new KeyboardShortcutManager();
    }
    return keyboardShortcutManagerInstance || new KeyboardShortcutManager();
  },
  
  register(shortcut: KeyboardShortcut): void {
    this.getInstance().register(shortcut);
  },
  
  unregister(shortcutId: string): void {
    this.getInstance().unregister(shortcutId);
  },
  
  enable(): void {
    this.getInstance().enable();
  },
  
  disable(): void {
    this.getInstance().disable();
  },
  
  getShortcuts(): KeyboardShortcut[] {
    return this.getInstance().getShortcuts();
  },
  
  getShortcutsByCategory(): ShortcutCategory[] {
    return this.getInstance().getShortcutsByCategory();
  },
  
  destroy(): void {
    if (keyboardShortcutManagerInstance) {
      keyboardShortcutManagerInstance.destroy();
      keyboardShortcutManagerInstance = null;
    }
  }
};

// Hook for using keyboard shortcuts in components
export function useKeyboardShortcuts(shortcuts: Omit<KeyboardShortcut, 'id'>[], deps: any[] = []) {
  const shortcutIds = useRef<string[]>([]);

  useEffect(() => {
    // Unregister previous shortcuts
    shortcutIds.current.forEach(id => {
      keyboardShortcutManager.unregister(id);
    });
    shortcutIds.current = [];

    // Register new shortcuts
    shortcuts.forEach((shortcut, index) => {
      const id = `${shortcut.key}-${index}-${Date.now()}`;
      keyboardShortcutManager.register({ ...shortcut, id });
      shortcutIds.current.push(id);
    });

    return () => {
      shortcutIds.current.forEach(id => {
        keyboardShortcutManager.unregister(id);
      });
    };
  }, deps);
}

// Hook for global keyboard shortcuts
export function useGlobalShortcuts() {
  const registerShortcut = useCallback((shortcut: Omit<KeyboardShortcut, 'id'>) => {
    const id = `global-${shortcut.key}-${Date.now()}`;
    keyboardShortcutManager.register({ ...shortcut, id });
    return id;
  }, []);

  const unregisterShortcut = useCallback((id: string) => {
    keyboardShortcutManager.unregister(id);
  }, []);

  const enableShortcuts = useCallback(() => {
    keyboardShortcutManager.enable();
  }, []);

  const disableShortcuts = useCallback(() => {
    keyboardShortcutManager.disable();
  }, []);

  return {
    registerShortcut,
    unregisterShortcut,
    enableShortcuts,
    disableShortcuts
  };
}

// Default shortcuts configuration
export const defaultShortcuts = {
  // Editor shortcuts
  save: {
    key: 's',
    ctrlKey: true,
    description: 'Save document',
    category: 'editor' as const
  },
  undo: {
    key: 'z',
    ctrlKey: true,
    description: 'Undo',
    category: 'editor' as const
  },
  redo: {
    key: 'z',
    ctrlKey: true,
    shiftKey: true,
    description: 'Redo',
    category: 'editor' as const
  },
  find: {
    key: 'f',
    ctrlKey: true,
    description: 'Find in document',
    category: 'editor' as const
  },
  replace: {
    key: 'h',
    ctrlKey: true,
    description: 'Find and replace',
    category: 'editor' as const
  },
  
  // Navigation shortcuts
  focusLeftPanel: {
    key: '1',
    ctrlKey: true,
    description: 'Focus left panel',
    category: 'navigation' as const
  },
  focusCenterPanel: {
    key: '2',
    ctrlKey: true,
    description: 'Focus center panel',
    category: 'navigation' as const
  },
  focusRightPanel: {
    key: '3',
    ctrlKey: true,
    description: 'Focus right panel',
    category: 'navigation' as const
  },
  
  // Focus mode shortcuts
  toggleFocusMode: {
    key: 'F11',
    description: 'Toggle focus mode',
    category: 'focus' as const
  },
  exitFocusMode: {
    key: 'Escape',
    description: 'Exit focus mode',
    category: 'focus' as const
  },
  
  // AI shortcuts
  openAIChat: {
    key: 'k',
    ctrlKey: true,
    description: 'Open AI chat',
    category: 'ai' as const
  },
  acceptGhostText: {
    key: 'Tab',
    description: 'Accept Ghost Text suggestion',
    category: 'ai' as const,
    preventDefault: false
  },
  
  // General shortcuts
  toggleLanguage: {
    key: 'l',
    ctrlKey: true,
    shiftKey: true,
    description: 'Toggle language (언어 전환)',
    category: 'general' as const
  },
  showShortcuts: {
    key: 'F1',
    description: 'Show keyboard shortcuts',
    category: 'general' as const
  }
};

// Utility function to format shortcut display
export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];
  
  // Check if we're on client side before accessing navigator
  const isMac = typeof navigator !== 'undefined' && 
    (navigator.userAgent.includes('Mac') || navigator.userAgent.includes('macOS'));
  
  if (shortcut.ctrlKey || shortcut.metaKey) {
    parts.push(isMac ? '⌘' : 'Ctrl');
  }
  if (shortcut.shiftKey) {
    parts.push('Shift');
  }
  if (shortcut.altKey) {
    parts.push(isMac ? '⌥' : 'Alt');
  }
  
  // Format special keys
  const keyMap: Record<string, string> = {
    'Escape': 'Esc',
    'ArrowUp': '↑',
    'ArrowDown': '↓',
    'ArrowLeft': '←',
    'ArrowRight': '→',
    'Enter': '↵',
    'Tab': '⇥',
    'Backspace': '⌫',
    'Delete': '⌦',
    ' ': 'Space'
  };
  
  const key = keyMap[shortcut.key] || shortcut.key.toUpperCase();
  parts.push(key);
  
  return parts.join(' + ');
}