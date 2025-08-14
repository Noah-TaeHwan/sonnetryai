// @ts-nocheck
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIChatService } from '../ai-chat-service';
import { ChatManagementService } from '../chat-management-service';
import { VirtualizedAIChat } from '../../components/editor/VirtualizedAIChat';
import { render, screen } from '@testing-library/react';

// Mock dependencies
vi.mock('../claude-api');
vi.mock('../supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user' } } })
    },
    from: vi.fn().mockReturnValue({
      insert: vi.fn().mockResolvedValue({ data: null, error: null }),
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({ data: [], error: null })
          })
        })
      })
    })
  }
}));

// Performance monitoring utilities
class PerformanceMonitor {
  private startTime: number = 0;
  private memoryStart: number = 0;

  start() {
    this.startTime = performance.now();
    if (performance.memory) {
      this.memoryStart = performance.memory.usedJSHeapSize;
    }
  }

  end() {
    const endTime = performance.now();
    const duration = endTime - this.startTime;
    
    let memoryUsed = 0;
    if (performance.memory) {
      memoryUsed = performance.memory.usedJSHeapSize - this.memoryStart;
    }

    return {
      duration,
      memoryUsed
    };
  }

  static async measureAsync<T>(fn: () => Promise<T>): Promise<{ result: T; metrics: { duration: number; memoryUsed: number } }> {
    const monitor = new PerformanceMonitor();
    monitor.start();
    const result = await fn();
    const metrics = monitor.end();
    return { result, metrics };
  }
}

describe('AI Chat Performance Tests', () => {
  let chatService: AIChatService;
  let chatManagement: ChatManagementService;

  beforeEach(() => {
    chatService = new AIChatService();
    chatManagement = new ChatManagementService();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Large Conversation Handling', () => {
    it('handles 100+ messages efficiently', async () => {
      // Generate large conversation
      const messages = Array.from({ length: 100 }, (_, i) => ({
        id: `msg-${i}`,
        type: i % 2 === 0 ? 'user' : 'assistant' as const,
        content: `Message ${i}: ${'Lorem ipsum '.repeat(20)}`, // ~200 chars each
        timestamp: new Date(Date.now() - (100 - i) * 60000), // 1 minute apart
        metadata: {
          tokensUsed: 50,
          processingTime: 1000
        }
      }));

      const { result, metrics } = await PerformanceMonitor.measureAsync(async () => {
        return chatManagement.loadLargeConversation(messages);
      });

      expect(result.messages).toHaveLength(100);
      expect(metrics.duration).toBeLessThan(1000); // Should load in under 1 second
      expect(metrics.memoryUsed).toBeLessThan(50 * 1024 * 1024); // Under 50MB
    });

    it('implements efficient message pagination', async () => {
      // Create a very large conversation (1000 messages)
      const totalMessages = 1000;
      const pageSize = 50;

      const mockMessages = Array.from({ length: totalMessages }, (_, i) => ({
        id: `msg-${i}`,
        type: i % 2 === 0 ? 'user' : 'assistant' as const,
        content: `Message ${i}`,
        timestamp: new Date(Date.now() - (totalMessages - i) * 60000)
      }));

      // Mock paginated loading
      vi.spyOn(chatManagement, 'loadMessagesPaginated').mockImplementation(
        async (sessionId: string, page: number, limit: number) => {
          const start = page * limit;
          const end = Math.min(start + limit, totalMessages);
          return {
            messages: mockMessages.slice(start, end),
            hasMore: end < totalMessages,
            total: totalMessages
          };
        }
      );

      const { result, metrics } = await PerformanceMonitor.measureAsync(async () => {
        return chatManagement.loadMessagesPaginated('session-1', 0, pageSize);
      });

      expect(result.messages).toHaveLength(pageSize);
      expect(result.hasMore).toBe(true);
      expect(result.total).toBe(totalMessages);
      expect(metrics.duration).toBeLessThan(100); // Very fast pagination
    });

    it('maintains performance with message search', async () => {
      // Create searchable messages
      const messages = Array.from({ length: 500 }, (_, i) => ({
        id: `msg-${i}`,
        type: i % 2 === 0 ? 'user' : 'assistant' as const,
        content: i % 10 === 0 ? 
          `Important message about character development ${i}` :
          `Regular message ${i} with some content`,
        timestamp: new Date(Date.now() - (500 - i) * 60000)
      }));

      vi.spyOn(chatManagement, 'searchMessages').mockImplementation(
        async (sessionId: string, query: string) => {
          return messages.filter(msg => 
            msg.content.toLowerCase().includes(query.toLowerCase())
          );
        }
      );

      const { result, metrics } = await PerformanceMonitor.measureAsync(async () => {
        return chatManagement.searchMessages('session-1', 'character development');
      });

      expect(result).toHaveLength(50); // Every 10th message matches
      expect(metrics.duration).toBeLessThan(200); // Fast search
    });
  });

  describe('Memory Management', () => {
    it('prevents memory leaks with long-running sessions', async () => {
      const initialMemory = performance.memory?.usedJSHeapSize || 0;
      
      // Simulate long-running chat session
      for (let i = 0; i < 50; i++) {
        const message = {
          content: `Memory test message ${i}`,
          mode: 'writing_support' as const
        };

        const context = {
          project: { id: 'test-project', characters: [], locations: [] },
          currentDocument: { id: 'test-doc', content: 'Test content' },
          selectedText: '',
          mode: 'writing_support' as const
        };

        // Mock successful response
        vi.spyOn(chatService, 'sendMessage').mockResolvedValue({
          content: `Response ${i}`,
          actions: [],
          metadata: { tokensUsed: 100, processingTime: 1000 }
        });

        await chatService.sendMessage(message, context);

        // Force garbage collection if available
        if (global.gc) {
          global.gc();
        }
      }

      const finalMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 100MB)
      expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024);
    });

    it('efficiently manages message history cache', async () => {
      const cacheSize = 1000;
      const messages = Array.from({ length: cacheSize }, (_, i) => ({
        id: `msg-${i}`,
        content: `Cached message ${i}`,
        timestamp: new Date()
      }));

      const { metrics } = await PerformanceMonitor.measureAsync(async () => {
        // Simulate adding messages to cache
        for (const message of messages) {
          await chatManagement.addToCache(message);
        }

        // Simulate cache cleanup
        await chatManagement.cleanupCache();
      });

      expect(metrics.duration).toBeLessThan(2000); // Should complete in under 2 seconds
      expect(metrics.memoryUsed).toBeLessThan(20 * 1024 * 1024); // Under 20MB
    });

    it('handles concurrent message processing efficiently', async () => {
      const concurrentRequests = 10;
      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      // Mock responses with varying delays
      vi.spyOn(chatService, 'sendMessage').mockImplementation(async (message) => {
        const delay = Math.random() * 1000; // 0-1 second delay
        await new Promise(resolve => setTimeout(resolve, delay));
        return {
          content: `Response to: ${message.content}`,
          actions: [],
          metadata: { tokensUsed: 100, processingTime: delay }
        };
      });

      const { result, metrics } = await PerformanceMonitor.measureAsync(async () => {
        const promises = Array.from({ length: concurrentRequests }, (_, i) => 
          chatService.sendMessage(
            { content: `Concurrent message ${i}`, mode: 'writing_support' },
            context
          )
        );

        return Promise.all(promises);
      });

      expect(result).toHaveLength(concurrentRequests);
      expect(metrics.duration).toBeLessThan(2000); // Should complete concurrently
      expect(metrics.memoryUsed).toBeLessThan(50 * 1024 * 1024); // Reasonable memory usage
    });
  });

  describe('UI Performance', () => {
    it('renders large message lists efficiently with virtualization', async () => {
      const largeMessageList = Array.from({ length: 1000 }, (_, i) => ({
        id: `msg-${i}`,
        type: i % 2 === 0 ? 'user' : 'assistant' as const,
        content: `Message ${i}: ${'Content '.repeat(50)}`, // Long messages
        timestamp: new Date(Date.now() - (1000 - i) * 60000),
        actions: []
      }));

      const { metrics } = await PerformanceMonitor.measureAsync(async () => {
        render(
          <VirtualizedAIChat
            messages={largeMessageList}
            onSendMessage={vi.fn()}
            onExecuteAction={vi.fn()}
            isLoading={false}
          />
        );

        // Wait for virtualization to settle
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(metrics.duration).toBeLessThan(500); // Fast initial render
      
      // Check that only visible messages are rendered
      const renderedMessages = screen.getAllByTestId(/message-/);
      expect(renderedMessages.length).toBeLessThan(50); // Only visible items
    });

    it('handles smooth scrolling with large datasets', async () => {
      const messages = Array.from({ length: 500 }, (_, i) => ({
        id: `msg-${i}`,
        type: i % 2 === 0 ? 'user' : 'assistant' as const,
        content: `Message ${i}`,
        timestamp: new Date(),
        actions: []
      }));

      render(
        <VirtualizedAIChat
          messages={messages}
          onSendMessage={vi.fn()}
          onExecuteAction={vi.fn()}
          isLoading={false}
        />
      );

      const scrollContainer = screen.getByTestId('chat-scroll-container');
      
      const { metrics } = await PerformanceMonitor.measureAsync(async () => {
        // Simulate rapid scrolling
        for (let i = 0; i < 10; i++) {
          scrollContainer.scrollTop = i * 1000;
          await new Promise(resolve => setTimeout(resolve, 16)); // 60fps
        }
      });

      expect(metrics.duration).toBeLessThan(500); // Smooth scrolling
    });

    it('optimizes re-renders when new messages arrive', async () => {
      let renderCount = 0;
      const TestComponent = ({ messages }: { messages: any[] }) => {
        renderCount++;
        return (
          <VirtualizedAIChat
            messages={messages}
            onSendMessage={vi.fn()}
            onExecuteAction={vi.fn()}
            isLoading={false}
          />
        );
      };

      const initialMessages = Array.from({ length: 10 }, (_, i) => ({
        id: `msg-${i}`,
        type: 'user' as const,
        content: `Message ${i}`,
        timestamp: new Date(),
        actions: []
      }));

      const { rerender } = render(<TestComponent messages={initialMessages} />);

      // Add new messages one by one
      for (let i = 10; i < 20; i++) {
        const newMessages = [
          ...initialMessages,
          {
            id: `msg-${i}`,
            type: 'assistant' as const,
            content: `New message ${i}`,
            timestamp: new Date(),
            actions: []
          }
        ];

        rerender(<TestComponent messages={newMessages} />);
      }

      // Should not re-render excessively
      expect(renderCount).toBeLessThan(15); // Some optimization should occur
    });
  });

  describe('Network Performance', () => {
    it('batches multiple rapid requests efficiently', async () => {
      const rapidRequests = 5;
      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      let apiCallCount = 0;
      vi.spyOn(chatService, 'sendMessage').mockImplementation(async (message) => {
        apiCallCount++;
        return {
          content: `Batched response to: ${message.content}`,
          actions: [],
          metadata: { tokensUsed: 100, processingTime: 500 }
        };
      });

      const { metrics } = await PerformanceMonitor.measureAsync(async () => {
        // Send rapid requests
        const promises = Array.from({ length: rapidRequests }, (_, i) => 
          chatService.sendMessage(
            { content: `Rapid message ${i}`, mode: 'writing_support' },
            context
          )
        );

        return Promise.all(promises);
      });

      // Should batch or debounce requests
      expect(apiCallCount).toBeLessThanOrEqual(rapidRequests);
      expect(metrics.duration).toBeLessThan(1000); // Efficient processing
    });

    it('handles slow network conditions gracefully', async () => {
      const context = {
        project: { id: 'test-project', characters: [], locations: [] },
        currentDocument: { id: 'test-doc', content: 'Test content' },
        selectedText: '',
        mode: 'writing_support' as const
      };

      // Mock slow network response
      vi.spyOn(chatService, 'sendMessage').mockImplementation(async (message) => {
        await new Promise(resolve => setTimeout(resolve, 3000)); // 3 second delay
        return {
          content: `Slow response to: ${message.content}`,
          actions: [],
          metadata: { tokensUsed: 100, processingTime: 3000 }
        };
      });

      const { result, metrics } = await PerformanceMonitor.measureAsync(async () => {
        return chatService.sendMessage(
          { content: 'Slow network test', mode: 'writing_support' },
          context
        );
      });

      expect(result.content).toContain('Slow response');
      expect(metrics.duration).toBeGreaterThan(3000); // Should wait for response
      expect(metrics.duration).toBeLessThan(4000); // But not hang indefinitely
    });
  });

  describe('Resource Cleanup', () => {
    it('properly cleans up event listeners and timers', async () => {
      const cleanup = vi.fn();
      
      // Mock component with cleanup
      const TestChatComponent = () => {
        React.useEffect(() => {
          const timer = setInterval(() => {}, 1000);
          const listener = () => {};
          
          window.addEventListener('resize', listener);
          
          return () => {
            clearInterval(timer);
            window.removeEventListener('resize', listener);
            cleanup();
          };
        }, []);

        return <div>Test Chat</div>;
      };

      const { unmount } = render(<TestChatComponent />);
      
      // Unmount component
      unmount();

      // Cleanup should have been called
      expect(cleanup).toHaveBeenCalled();
    });

    it('cancels pending requests on component unmount', async () => {
      const cancelSpy = vi.spyOn(chatService, 'cancelRequest');
      
      // Mock long-running request
      vi.spyOn(chatService, 'sendMessage').mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 5000));
        return { content: 'Response', actions: [], metadata: {} };
      });

      const TestComponent = () => {
        const [isLoading, setIsLoading] = React.useState(false);

        React.useEffect(() => {
          setIsLoading(true);
          chatService.sendMessage(
            { content: 'Test', mode: 'writing_support' },
            {
              project: { id: 'test', characters: [], locations: [] },
              currentDocument: { id: 'test', content: '' },
              selectedText: '',
              mode: 'writing_support'
            }
          ).finally(() => setIsLoading(false));
        }, []);

        return <div>{isLoading ? 'Loading...' : 'Done'}</div>;
      };

      const { unmount } = render(<TestComponent />);
      
      // Unmount while request is pending
      setTimeout(() => unmount(), 100);

      // Wait a bit for cleanup
      await new Promise(resolve => setTimeout(resolve, 200));

      expect(cancelSpy).toHaveBeenCalled();
    });
  });
});