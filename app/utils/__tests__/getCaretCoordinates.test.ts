import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getCaretCoordinates } from '../getCaretCoordinates';

// Mock DOM methods
const mockGetComputedStyle = vi.fn();
const mockCreateElement = vi.fn();
const mockAppendChild = vi.fn();
const mockRemoveChild = vi.fn();

// Mock element
const createMockElement = (overrides = {}) => ({
  nodeName: 'TEXTAREA',
  value: 'Hello world!\nThis is a test.',
  style: {},
  offsetTop: 20,
  offsetLeft: 10,
  ...overrides
});

const createMockSpan = (overrides = {}) => ({
  textContent: '',
  style: {},
  offsetTop: 20,
  offsetLeft: 50,
  ...overrides
});

describe('getCaretCoordinates', () => {
  beforeEach(() => {
    // Mock window.getComputedStyle
    Object.defineProperty(window, 'getComputedStyle', {
      value: mockGetComputedStyle.mockReturnValue({
        direction: 'ltr',
        boxSizing: 'content-box',
        width: '300px',
        height: '100px',
        overflowX: 'visible',
        overflowY: 'visible',
        borderTopWidth: '1px',
        borderRightWidth: '1px',
        borderBottomWidth: '1px',
        borderLeftWidth: '1px',
        borderStyle: 'solid',
        paddingTop: '4px',
        paddingRight: '8px',
        paddingBottom: '4px',
        paddingLeft: '8px',
        fontStyle: 'normal',
        fontVariant: 'normal',
        fontWeight: '400',
        fontStretch: 'normal',
        fontSize: '14px',
        fontSizeAdjust: 'none',
        lineHeight: '20px',
        fontFamily: 'Arial, sans-serif',
        textAlign: 'left',
        textTransform: 'none',
        textIndent: '0px',
        textDecoration: 'none',
        letterSpacing: 'normal',
        wordSpacing: 'normal',
        tabSize: '8',
        MozTabSize: '8'
      }),
      writable: true
    });

    // Mock document.createElement
    Object.defineProperty(document, 'createElement', {
      value: mockCreateElement.mockImplementation((tagName) => {
        if (tagName === 'div') {
          return {
            id: '',
            style: {},
            textContent: '',
            appendChild: mockAppendChild
          };
        }
        if (tagName === 'span') {
          return createMockSpan();
        }
        return {};
      }),
      writable: true
    });

    // Mock document.body
    Object.defineProperty(document, 'body', {
      value: {
        appendChild: mockAppendChild,
        removeChild: mockRemoveChild
      },
      writable: true
    });

    // Mock window.mozInnerScreenX for Firefox detection
    Object.defineProperty(window, 'mozInnerScreenX', {
      value: undefined,
      writable: true
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should calculate caret coordinates for textarea', () => {
    const textarea = createMockElement() as HTMLTextAreaElement;
    const position = 5; // Position after "Hello"
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates).toHaveProperty('top');
    expect(coordinates).toHaveProperty('left');
    expect(coordinates).toHaveProperty('height');
    expect(typeof coordinates.top).toBe('number');
    expect(typeof coordinates.left).toBe('number');
    expect(typeof coordinates.height).toBe('number');
  });

  it('should handle input elements', () => {
    const input = createMockElement({
      nodeName: 'INPUT',
      value: 'Hello world!'
    }) as HTMLInputElement;
    const position = 5;
    
    const coordinates = getCaretCoordinates(input, position);
    
    expect(coordinates).toHaveProperty('top');
    expect(coordinates).toHaveProperty('left');
    expect(coordinates).toHaveProperty('height');
  });

  it('should handle position at start of text', () => {
    const textarea = createMockElement() as HTMLTextAreaElement;
    const position = 0;
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates.top).toBeGreaterThanOrEqual(0);
    expect(coordinates.left).toBeGreaterThanOrEqual(0);
  });

  it('should handle position at end of text', () => {
    const textarea = createMockElement() as HTMLTextAreaElement;
    const position = textarea.value.length;
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates.top).toBeGreaterThanOrEqual(0);
    expect(coordinates.left).toBeGreaterThanOrEqual(0);
  });

  it('should handle position beyond text length', () => {
    const textarea = createMockElement() as HTMLTextAreaElement;
    const position = textarea.value.length + 10;
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates.top).toBeGreaterThanOrEqual(0);
    expect(coordinates.left).toBeGreaterThanOrEqual(0);
  });

  it('should handle multiline text', () => {
    const textarea = createMockElement({
      value: 'Line 1\nLine 2\nLine 3'
    }) as HTMLTextAreaElement;
    const position = 10; // Position in second line
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates.top).toBeGreaterThanOrEqual(0);
    expect(coordinates.left).toBeGreaterThanOrEqual(0);
  });

  it('should handle empty text', () => {
    const textarea = createMockElement({
      value: ''
    }) as HTMLTextAreaElement;
    const position = 0;
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates.top).toBeGreaterThanOrEqual(0);
    expect(coordinates.left).toBeGreaterThanOrEqual(0);
  });

  it('should handle special characters', () => {
    const textarea = createMockElement({
      value: 'Hello 안녕하세요 🌟'
    }) as HTMLTextAreaElement;
    const position = 8; // Position after Korean text
    
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates.top).toBeGreaterThanOrEqual(0);
    expect(coordinates.left).toBeGreaterThanOrEqual(0);
  });

  it('should clean up DOM elements', () => {
    const textarea = createMockElement() as HTMLTextAreaElement;
    const position = 5;
    
    getCaretCoordinates(textarea, position);
    
    // Should have called appendChild to add the mirror div
    expect(mockAppendChild).toHaveBeenCalled();
    
    // Should have called removeChild to clean up
    expect(mockRemoveChild).toHaveBeenCalled();
  });

  it('should handle Firefox-specific behavior', () => {
    // Mock Firefox environment
    Object.defineProperty(window, 'mozInnerScreenX', {
      value: 0,
      writable: true
    });

    mockGetComputedStyle.mockReturnValue({
      ...mockGetComputedStyle.mock.results[0].value,
      height: '100px',
      scrollHeight: 150 // Simulate scrollable content
    });

    const textarea = createMockElement() as HTMLTextAreaElement;
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 150,
      writable: true
    });

    const position = 5;
    const coordinates = getCaretCoordinates(textarea, position);
    
    expect(coordinates).toHaveProperty('top');
    expect(coordinates).toHaveProperty('left');
    expect(coordinates).toHaveProperty('height');
  });

  it('should handle border-box sizing for inputs', () => {
    mockGetComputedStyle.mockReturnValue({
      ...mockGetComputedStyle.mock.results[0].value,
      boxSizing: 'border-box',
      height: '40px',
      paddingTop: '8px',
      paddingBottom: '8px',
      borderTopWidth: '2px',
      borderBottomWidth: '2px',
      lineHeight: '20px'
    });

    const input = createMockElement({
      nodeName: 'INPUT',
      value: 'Test input'
    }) as HTMLInputElement;
    const position = 4;
    
    const coordinates = getCaretCoordinates(input, position);
    
    expect(coordinates).toHaveProperty('top');
    expect(coordinates).toHaveProperty('left');
    expect(coordinates).toHaveProperty('height');
  });
});