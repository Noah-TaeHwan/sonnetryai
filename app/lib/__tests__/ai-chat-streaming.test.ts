import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIChatService } from '../ai-chat-service';
import { ClaudeAPIClient } from '../claude-api';

// Mock Claude API
vi.mock('../claude-api');
const mockClaudeAPI = vi.mocked(ClaudeAPIClient);

describe('AI Chat Streaming', () => {
  let chatService: AIChatService;
  let mockClaudeClient: any;

  beforeEach(() => {
    mockClaudeClient = {
      streamMessage: vi.fn(),
      cancelStream: vi.fn(),
      estimateTokens: vi.fn().mockReturnValue(100)
    };
    
    mockClaudeAPI.mockImplementation(() => mockClaudeClient);
    chatService = new AIChatService();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('handles streaming response correctly', async () => {
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'message_start', message: { id: 'msg-1' } };
        yield { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } };
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello' } };
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: ' world' } };
        yield { type: 'content_block_stop', index: 0 };
        yield { 
          type: 'message_delta', 
          delta: { stop_reason: 'end_turn' },
          usage: { input_tokens: 50, output_tokens: 25 }
        };
        yield { type: 'message_stop' };
      }
    };

    mockClaudeClient.streamMessage.mockReturnValue(mockStream);

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message = {
      content: 'Test streaming message',
      mode: 'writing_support' as const
    };

    const streamResponse = chatService.getStreamingResponse(message, context);
    const chunks: any[] = [];

    for await (const chunk of streamResponse) {
      chunks.push(chunk);
    }

    expect(chunks).toHaveLength(3); // content chunks + done
    expect(chunks[0]).toEqual({ type: 'content', content: 'Hello' });
    expect(chunks[1]).toEqual({ type: 'content', content: ' world' });
    expect(chunks[2]).toEqual({
      type: 'done',
      metadata: {
        tokensUsed: 75,
        inputTokens: 50,
        outputTokens: 25,
        processingTime: expect.any(Number)
      }
    });
  });

  it('handles streaming errors gracefully', async () => {
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Start' } };
        throw new Error('Stream interrupted');
      }
    };

    mockClaudeClient.streamMessage.mockReturnValue(mockStream);

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message = {
      content: 'Test error handling',
      mode: 'writing_support' as const
    };

    const streamResponse = chatService.getStreamingResponse(message, context);
    const chunks: any[] = [];

    try {
      for await (const chunk of streamResponse) {
        chunks.push(chunk);
      }
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('Stream interrupted');
    }

    expect(chunks).toHaveLength(1); // Only the first chunk before error
    expect(chunks[0]).toEqual({ type: 'content', content: 'Start' });
  });

  it('cancels streaming request correctly', async () => {
    const abortController = new AbortController();
    let streamCancelled = false;

    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        try {
          yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Start' } };
          
          // Simulate long running operation
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(resolve, 1000);
            abortController.signal.addEventListener('abort', () => {
              clearTimeout(timeout);
              streamCancelled = true;
              reject(new Error('Stream cancelled'));
            });
          });
          
          yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'End' } };
        } catch (error) {
          if (error.message === 'Stream cancelled') {
            throw error;
          }
        }
      }
    };

    mockClaudeClient.streamMessage.mockReturnValue(mockStream);

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message = {
      content: 'Test cancellation',
      mode: 'writing_support' as const
    };

    const streamResponse = chatService.getStreamingResponse(message, context);
    const chunks: any[] = [];

    // Start consuming stream
    const streamPromise = (async () => {
      try {
        for await (const chunk of streamResponse) {
          chunks.push(chunk);
        }
      } catch (error) {
        if (error.message !== 'Stream cancelled') {
          throw error;
        }
      }
    })();

    // Cancel after a short delay
    setTimeout(() => {
      chatService.cancelRequest();
      abortController.abort();
    }, 100);

    await streamPromise;

    expect(streamCancelled).toBe(true);
    expect(chunks).toHaveLength(1); // Only first chunk before cancellation
    expect(mockClaudeClient.cancelStream).toHaveBeenCalled();
  });

  it('handles malformed streaming data', async () => {
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'invalid_type', data: 'malformed' };
        yield { type: 'content_block_delta', index: 0 }; // Missing delta
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Valid' } };
      }
    };

    mockClaudeClient.streamMessage.mockReturnValue(mockStream);

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message = {
      content: 'Test malformed data',
      mode: 'writing_support' as const
    };

    const streamResponse = chatService.getStreamingResponse(message, context);
    const chunks: any[] = [];

    for await (const chunk of streamResponse) {
      chunks.push(chunk);
    }

    // Should only process valid chunks
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toEqual({ type: 'content', content: 'Valid' });
  });

  it('tracks streaming performance metrics', async () => {
    const startTime = Date.now();
    
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Performance' } };
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: ' test' } };
        yield { 
          type: 'message_delta', 
          delta: { stop_reason: 'end_turn' },
          usage: { input_tokens: 100, output_tokens: 50 }
        };
      }
    };

    mockClaudeClient.streamMessage.mockReturnValue(mockStream);

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message = {
      content: 'Performance test',
      mode: 'writing_support' as const
    };

    const streamResponse = chatService.getStreamingResponse(message, context);
    const chunks: any[] = [];

    for await (const chunk of streamResponse) {
      chunks.push(chunk);
    }

    const doneChunk = chunks.find(chunk => chunk.type === 'done');
    expect(doneChunk).toBeDefined();
    expect(doneChunk.metadata.processingTime).toBeGreaterThan(0);
    expect(doneChunk.metadata.processingTime).toBeLessThan(Date.now() - startTime + 100);
    expect(doneChunk.metadata.tokensUsed).toBe(150);
    expect(doneChunk.metadata.inputTokens).toBe(100);
    expect(doneChunk.metadata.outputTokens).toBe(50);
  });

  it('handles concurrent streaming requests', async () => {
    const createMockStream = (id: string) => ({
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: `Stream ${id}` } };
        yield { 
          type: 'message_delta', 
          delta: { stop_reason: 'end_turn' },
          usage: { input_tokens: 50, output_tokens: 25 }
        };
      }
    });

    mockClaudeClient.streamMessage
      .mockReturnValueOnce(createMockStream('1'))
      .mockReturnValueOnce(createMockStream('2'));

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message1 = { content: 'First request', mode: 'writing_support' as const };
    const message2 = { content: 'Second request', mode: 'writing_support' as const };

    const [stream1, stream2] = await Promise.all([
      chatService.getStreamingResponse(message1, context),
      chatService.getStreamingResponse(message2, context)
    ]);

    const chunks1: any[] = [];
    const chunks2: any[] = [];

    const [result1, result2] = await Promise.all([
      (async () => {
        for await (const chunk of stream1) {
          chunks1.push(chunk);
        }
      })(),
      (async () => {
        for await (const chunk of stream2) {
          chunks2.push(chunk);
        }
      })()
    ]);

    expect(chunks1.find(c => c.type === 'content')?.content).toBe('Stream 1');
    expect(chunks2.find(c => c.type === 'content')?.content).toBe('Stream 2');
    expect(mockClaudeClient.streamMessage).toHaveBeenCalledTimes(2);
  });

  it('handles network interruption during streaming', async () => {
    const mockStream = {
      [Symbol.asyncIterator]: async function* () {
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Before' } };
        
        // Simulate network interruption
        throw new Error('NETWORK_ERROR: Connection lost');
      }
    };

    mockClaudeClient.streamMessage.mockReturnValue(mockStream);

    const context = {
      project: { id: 'test-project', characters: [], locations: [] },
      currentDocument: { id: 'test-doc', content: 'Test content' },
      selectedText: '',
      mode: 'writing_support' as const
    };

    const message = {
      content: 'Network interruption test',
      mode: 'writing_support' as const
    };

    const streamResponse = chatService.getStreamingResponse(message, context);
    const chunks: any[] = [];

    try {
      for await (const chunk of streamResponse) {
        chunks.push(chunk);
      }
    } catch (error) {
      expect(error.message).toContain('NETWORK_ERROR');
    }

    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe('Before');
  });
});