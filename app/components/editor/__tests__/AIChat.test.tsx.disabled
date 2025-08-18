import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AIChat } from '../AIChat';
import { AIChatService } from '../../lib/ai-chat-service';
import { ChatManagementService } from '../../lib/chat-management-service';
import { SmartActionSystem } from '../../lib/smart-action-system';

// Mock dependencies
vi.mock('../../lib/ai-chat-service');
vi.mock('../../lib/chat-management-service');
vi.mock('../../lib/smart-action-system');
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user' } } })
    }
  }
}));

const mockAIChatService = vi.mocked(AIChatService);
const mockChatManagementService = vi.mocked(ChatManagementService);
const mockSmartActionSystem = vi.mocked(SmartActionSystem);

const mockProject = {
  id: 'test-project',
  title: 'Test Project',
  characters: [
    { id: '1', name: '김민수', role: 'protagonist', description: '주인공' }
  ],
  locations: [
    { id: '1', name: '서울', description: '대한민국 수도' }
  ]
};

const mockDocument = {
  id: 'test-doc',
  title: 'Test Document',
  content: 'Test content'
};

describe('AIChat Component', () => {
  let mockChatService: any;
  let mockManagementService: any;
  let mockActionSystem: any;

  beforeEach(() => {
    mockChatService = {
      sendMessage: vi.fn(),
      getStreamingResponse: vi.fn(),
      cancelRequest: vi.fn(),
      estimateTokens: vi.fn().mockReturnValue(100)
    };
    
    mockManagementService = {
      createSession: vi.fn().mockResolvedValue({ id: 'session-1' }),
      loadSession: vi.fn().mockResolvedValue({
        id: 'session-1',
        messages: [],
        title: 'New Chat'
      }),
      saveMessage: vi.fn(),
      searchSessions: vi.fn().mockResolvedValue([]),
      exportSession: vi.fn()
    };

    mockActionSystem = {
      executeAction: vi.fn(),
      getAvailableActions: vi.fn().mockReturnValue([])
    };

    mockAIChatService.mockImplementation(() => mockChatService);
    mockChatManagementService.mockImplementation(() => mockManagementService);
    mockSmartActionSystem.mockImplementation(() => mockActionSystem);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders chat interface correctly', () => {
    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    expect(screen.getByPlaceholderText(/메시지를 입력하세요/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /전송/ })).toBeInTheDocument();
    expect(screen.getByText(/글쓰기 지원/)).toBeInTheDocument();
    expect(screen.getByText(/브레인스토밍/)).toBeInTheDocument();
    expect(screen.getByText(/연구/)).toBeInTheDocument();
  });

  it('sends message when form is submitted', async () => {
    const mockResponse = {
      content: 'AI response',
      actions: [],
      metadata: { tokensUsed: 50, processingTime: 1000 }
    };

    mockChatService.sendMessage.mockResolvedValue(mockResponse);

    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    const sendButton = screen.getByRole('button', { name: /전송/ });

    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(mockChatService.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'Test message',
          mode: 'writing_support'
        }),
        expect.any(Object)
      );
    });
  });

  it('handles streaming responses correctly', async () => {
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'content', content: 'Streaming ' };
        yield { type: 'content', content: 'response' };
        yield { type: 'done', metadata: { tokensUsed: 75 } };
      }
    };

    mockChatService.getStreamingResponse.mockReturnValue(mockStream);

    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    fireEvent.change(input, { target: { value: 'Test streaming' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/Streaming response/)).toBeInTheDocument();
    });
  });

  it('switches between chat modes correctly', () => {
    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const brainstormingTab = screen.getByText(/브레인스토밍/);
    fireEvent.click(brainstormingTab);

    expect(screen.getByText(/아이디어 생성/)).toBeInTheDocument();
    expect(screen.getByText(/플롯 개발/)).toBeInTheDocument();
  });

  it('handles selected text context correctly', () => {
    const selectedText = '선택된 텍스트입니다.';
    
    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText={selectedText}
        onInsertText={vi.fn()}
      />
    );

    expect(screen.getByText(/선택된 텍스트에 대해 질문하기/)).toBeInTheDocument();
    expect(screen.getByText(selectedText)).toBeInTheDocument();
  });

  it('executes smart actions correctly', async () => {
    const mockAction = {
      type: 'insert_text',
      label: '에디터에 삽입',
      payload: { text: 'Inserted text' }
    };

    const onInsertText = vi.fn();
    mockActionSystem.executeAction.mockResolvedValue(true);

    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={onInsertText}
      />
    );

    // Simulate receiving a message with actions
    const mockMessage = {
      id: '1',
      type: 'assistant' as const,
      content: 'Here is some text to insert',
      actions: [mockAction],
      timestamp: new Date()
    };

    // This would normally be triggered by the AI response
    // For testing, we'll simulate the action button click
    fireEvent.click(screen.getByText(/에디터에 삽입/));

    await waitFor(() => {
      expect(mockActionSystem.executeAction).toHaveBeenCalledWith(
        mockAction,
        expect.any(Object)
      );
    });
  });

  it('handles error states gracefully', async () => {
    mockChatService.sendMessage.mockRejectedValue(new Error('Network error'));

    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    fireEvent.change(input, { target: { value: 'Test error' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/오류가 발생했습니다/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /다시 시도/ })).toBeInTheDocument();
    });
  });

  it('cancels streaming request when requested', async () => {
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'content', content: 'Starting...' };
        // Simulate long running stream
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    };

    mockChatService.getStreamingResponse.mockReturnValue(mockStream);

    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    fireEvent.change(input, { target: { value: 'Test cancel' } });
    fireEvent.submit(input.closest('form')!);

    // Wait for streaming to start
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /중단/ })).toBeInTheDocument();
    });

    // Cancel the request
    fireEvent.click(screen.getByRole('button', { name: /중단/ }));

    expect(mockChatService.cancelRequest).toHaveBeenCalled();
  });

  it('tracks usage statistics correctly', async () => {
    const mockResponse = {
      content: 'Response',
      actions: [],
      metadata: { tokensUsed: 150, processingTime: 2000 }
    };

    mockChatService.sendMessage.mockResolvedValue(mockResponse);

    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    fireEvent.change(input, { target: { value: 'Usage test' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/토큰 사용량: 150/)).toBeInTheDocument();
    });
  });

  it('handles keyboard shortcuts correctly', () => {
    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    fireEvent.change(input, { target: { value: 'Shortcut test' } });

    // Test Ctrl+Enter shortcut
    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true });

    expect(mockChatService.sendMessage).toHaveBeenCalled();
  });

  it('persists chat session correctly', async () => {
    render(
      <AIChat 
        project={mockProject}
        currentDocument={mockDocument}
        selectedText=""
        onInsertText={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/메시지를 입력하세요/);
    fireEvent.change(input, { target: { value: 'Persistence test' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(mockManagementService.saveMessage).toHaveBeenCalled();
    });
  });
});