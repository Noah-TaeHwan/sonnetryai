import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VirtualizedAIChat } from '../../components/editor/VirtualizedAIChat';
import type { Document, Character, Location } from '../database.types';

// Mock dependencies
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => Promise.resolve({ data: [], error: null }))
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: {}, error: null }))
        }))
      }))
    }))
  }
}));

vi.mock('../auth-context', () => ({
  useAuth: () => ({
    user: { id: 'test-user', email: 'test@example.com' }
  })
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key
  })
}));

vi.mock('../ai-chat-service', () => ({
  AIChatService: {
    getChatSessions: vi.fn(() => Promise.resolve([])),
    createChatSession: vi.fn(() => Promise.resolve({
      id: 'session-1',
      title: 'New Conversation',
      mode: 'general'
    })),
    getChatMessages: vi.fn(() => Promise.resolve([])),
    generateResponseWithCancellation: vi.fn(async function* () {
      yield {
        content: 'Test response',
        isComplete: true,
        actions: [],
        metadata: { tokensUsed: 100, processingTime: 500, confidence: 0.9 }
      };
    }),
    saveMessage: vi.fn(() => Promise.resolve({
      id: 'msg-1',
      session_id: 'session-1',
      role: 'user',
      content: 'Test message',
      context: {},
      actions: [],
      metadata: {},
      created_at: new Date().toISOString()
    }))
  }
}));

// Mock react-window
vi.mock('react-window', () => ({
  FixedSizeList: ({ children, itemData, itemCount }: any) => (
    <div data-testid="virtualized-list">
      {Array.from({ length: itemCount }, (_, index) => 
        children({ index, style: {}, data: itemData })
      )}
    </div>
  )
}));

describe('VirtualizedAIChat Integration', () => {
  const mockProps = {
    projectId: 'test-project',
    currentDocument: {
      id: 'doc-1',
      title: 'Test Document',
      content: 'Test content'
    } as Document,
    selectedText: 'Selected text',
    activeCharacters: [
      {
        id: 'char-1',
        name: 'Test Character',
        role: 'protagonist'
      }
    ] as Character[],
    currentLocation: {
      id: 'loc-1',
      name: 'Test Location'
    } as Location,
    sceneType: 'dialogue' as const,
    previousText: 'Previous text',
    onInsertText: vi.fn(),
    onReplaceSelection: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render virtualized chat interface', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    // Check for main UI elements
    expect(screen.getByText('editor.aiChatTitle')).toBeInTheDocument();
    expect(screen.getByText('일반')).toBeInTheDocument();
    expect(screen.getByText('글쓰기')).toBeInTheDocument();
    expect(screen.getByText('아이디어')).toBeInTheDocument();
    expect(screen.getByText('연구')).toBeInTheDocument();
  });

  it('should show context information', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    // Should show selected text
    expect(screen.getByText(/Selected text/)).toBeInTheDocument();
    
    // Should show active characters
    expect(screen.getByText(/Test Character/)).toBeInTheDocument();
    
    // Should show current location
    expect(screen.getByText(/Test Location/)).toBeInTheDocument();
  });

  it('should handle message input and sending', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const input = screen.getByPlaceholderText('editor.askAI');
    const sendButton = screen.getByRole('button', { name: /send/i });

    // Type a message
    fireEvent.change(input, { target: { value: 'Test message' } });
    expect(input).toHaveValue('Test message');

    // Send the message
    fireEvent.click(sendButton);

    // Input should be cleared
    await waitFor(() => {
      expect(input).toHaveValue('');
    });
  });

  it('should show loading state during message generation', async () => {
    const { AIChatService } = await import('../ai-chat-service');
    
    // Mock a slow response
    vi.mocked(AIChatService.generateResponseWithCancellation).mockImplementation(async function* () {
      await new Promise(resolve => setTimeout(resolve, 100));
      yield {
        content: 'Slow response',
        isComplete: true,
        actions: [],
        metadata: { tokensUsed: 100, processingTime: 500, confidence: 0.9 }
      };
    });

    render(<VirtualizedAIChat {...mockProps} />);

    const input = screen.getByPlaceholderText('editor.askAI');
    const sendButton = screen.getByRole('button', { name: /send/i });

    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.click(sendButton);

    // Should show loading state
    await waitFor(() => {
      expect(screen.getByText('생성 중...')).toBeInTheDocument();
    });
  });

  it('should handle streaming cancellation', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const input = screen.getByPlaceholderText('editor.askAI');
    fireEvent.change(input, { target: { value: 'Test message' } });
    
    const sendButton = screen.getByRole('button', { name: /send/i });
    fireEvent.click(sendButton);

    // Should show cancel button during generation
    await waitFor(() => {
      const cancelButton = screen.getByTitle('스트리밍 취소');
      expect(cancelButton).toBeInTheDocument();
      
      // Click cancel
      fireEvent.click(cancelButton);
    });
  });

  it('should show input queue when messages are queued', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const input = screen.getByPlaceholderText('editor.askAI');
    
    // Send multiple messages quickly
    fireEvent.change(input, { target: { value: 'Message 1' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    
    fireEvent.change(input, { target: { value: 'Message 2' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Should show queue indicator
    await waitFor(() => {
      expect(screen.getByText(/대기 중인 메시지/)).toBeInTheDocument();
    });
  });

  it('should handle mode switching', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const writingModeButton = screen.getByText('글쓰기');
    fireEvent.click(writingModeButton);

    // Should highlight the selected mode
    expect(writingModeButton).toHaveClass('bg-purple-500/20');
  });

  it('should handle quick actions', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const continueButton = screen.getByText('editor.quickActions.continue');
    fireEvent.click(continueButton);

    // Should populate input with quick action text
    const input = screen.getByPlaceholderText('editor.askAI');
    expect(input).toHaveValue('이어서 작성해줘');
  });

  it('should show session transition loading', async () => {
    const { AIChatService } = await import('../ai-chat-service');
    
    // Mock session creation
    vi.mocked(AIChatService.createChatSession).mockImplementation(
      () => new Promise(resolve => 
        setTimeout(() => resolve({
          id: 'new-session',
          title: 'New Session',
          mode: 'general'
        }), 100)
      )
    );

    render(<VirtualizedAIChat {...mockProps} />);

    const newSessionButton = screen.getByRole('button', { name: /plus/i });
    fireEvent.click(newSessionButton);

    // Should show transition loading
    await waitFor(() => {
      expect(screen.getByText('세션 전환 중...')).toBeInTheDocument();
    });
  });

  it('should handle keyboard shortcuts', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const input = screen.getByPlaceholderText('editor.askAI');
    fireEvent.change(input, { target: { value: 'Test message' } });

    // Press Enter to send
    fireEvent.keyDown(input, { key: 'Enter' });

    // Should clear input
    await waitFor(() => {
      expect(input).toHaveValue('');
    });
  });

  it('should prevent sending when input is empty', async () => {
    render(<VirtualizedAIChat {...mockProps} />);

    const sendButton = screen.getByRole('button', { name: /send/i });
    
    // Button should be disabled when input is empty
    expect(sendButton).toBeDisabled();
  });
});