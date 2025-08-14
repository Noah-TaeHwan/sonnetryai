import { renderHook, act } from '@testing-library/react';
import { vi } from 'vitest';
import { useAccessibility } from '../useAccessibility';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock document methods
const mockAddEventListener = vi.fn();
const mockRemoveEventListener = vi.fn();
Object.defineProperty(document, 'addEventListener', {
  value: mockAddEventListener,
});
Object.defineProperty(document, 'removeEventListener', {
  value: mockRemoveEventListener,
});

describe('useAccessibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('should initialize with default settings', () => {
    const { result } = renderHook(() => useAccessibility());

    expect(result.current.settings).toEqual({
      highContrast: false,
      fontSize: 'medium',
      reducedMotion: false,
      screenReaderMode: false,
    });
  });

  it('should load settings from localStorage', () => {
    const savedSettings = {
      highContrast: true,
      fontSize: 'large',
      reducedMotion: true,
      screenReaderMode: false,
    };
    localStorageMock.getItem.mockReturnValue(JSON.stringify(savedSettings));

    const { result } = renderHook(() => useAccessibility());

    expect(result.current.settings).toEqual(savedSettings);
  });

  it('should update settings and save to localStorage', () => {
    const { result } = renderHook(() => useAccessibility());

    act(() => {
      result.current.updateSetting('highContrast', true);
    });

    expect(result.current.settings.highContrast).toBe(true);
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'accessibility-settings',
      JSON.stringify({
        highContrast: true,
        fontSize: 'medium',
        reducedMotion: false,
        screenReaderMode: false,
      })
    );
  });

  it('should register keyboard shortcuts', () => {
    const { result } = renderHook(() => useAccessibility());
    const mockAction = vi.fn();

    act(() => {
      result.current.registerShortcut({
        key: 'Enter',
        ctrlKey: true,
        description: 'Test shortcut',
        action: mockAction,
        category: 'general',
      });
    });

    expect(result.current.shortcuts).toHaveLength(1);
    expect(result.current.shortcuts[0]).toEqual({
      key: 'Enter',
      ctrlKey: true,
      description: 'Test shortcut',
      action: mockAction,
      category: 'general',
    });
  });

  it('should unregister keyboard shortcuts', () => {
    const { result } = renderHook(() => useAccessibility());
    const mockAction = vi.fn();

    act(() => {
      result.current.registerShortcut({
        key: 'Enter',
        ctrlKey: true,
        description: 'Test shortcut',
        action: mockAction,
        category: 'general',
      });
    });

    expect(result.current.shortcuts).toHaveLength(1);

    act(() => {
      result.current.unregisterShortcut('Enter', { ctrlKey: true });
    });

    expect(result.current.shortcuts).toHaveLength(0);
  });

  it('should generate correct ARIA attributes', () => {
    const { result } = renderHook(() => useAccessibility());

    const attributes = result.current.getAriaAttributes('button', 'Test button', 'help-text');

    expect(attributes).toEqual({
      role: 'button',
      'aria-label': 'Test button',
      'aria-describedby': 'help-text',
    });
  });

  it('should add aria-live when in screen reader mode', () => {
    const savedSettings = {
      highContrast: false,
      fontSize: 'medium',
      reducedMotion: false,
      screenReaderMode: true,
    };
    localStorageMock.getItem.mockReturnValue(JSON.stringify(savedSettings));

    const { result } = renderHook(() => useAccessibility());

    const attributes = result.current.getAriaAttributes('button', 'Test button');

    expect(attributes).toEqual({
      role: 'button',
      'aria-label': 'Test button',
      'aria-live': 'polite',
    });
  });

  it('should announce messages to screen readers', () => {
    const { result } = renderHook(() => useAccessibility());
    const mockAppendChild = vi.fn();
    const mockRemoveChild = vi.fn();
    const mockCreateElement = vi.fn().mockReturnValue({
      setAttribute: vi.fn(),
      textContent: '',
      className: '',
    });

    Object.defineProperty(document, 'createElement', {
      value: mockCreateElement,
    });
    Object.defineProperty(document.body, 'appendChild', {
      value: mockAppendChild,
    });
    Object.defineProperty(document.body, 'removeChild', {
      value: mockRemoveChild,
    });

    act(() => {
      result.current.announce('Test message');
    });

    expect(mockCreateElement).toHaveBeenCalledWith('div');
    expect(mockAppendChild).toHaveBeenCalled();
  });

  it('should handle keyboard events', () => {
    const { result } = renderHook(() => useAccessibility());
    const mockAction = vi.fn();

    act(() => {
      result.current.registerShortcut({
        key: 'Enter',
        ctrlKey: true,
        description: 'Test shortcut',
        action: mockAction,
        category: 'general',
      });
    });

    // Simulate keyboard event
    const keyboardEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      ctrlKey: true,
    });

    act(() => {
      document.dispatchEvent(keyboardEvent);
    });

    // The event listener should be registered
    expect(mockAddEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('should detect system preferences', () => {
    // Mock system preferences
    window.matchMedia = vi.fn().mockImplementation(query => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { result } = renderHook(() => useAccessibility());

    expect(result.current.settings.reducedMotion).toBe(true);
  });
});