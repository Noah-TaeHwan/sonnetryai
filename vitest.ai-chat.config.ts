import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    name: 'AI Chat Tests',
    include: [
      'app/components/editor/__tests__/AIChat.test.tsx',
      'app/lib/__tests__/ai-chat-*.test.ts',
      'app/lib/__tests__/chat-*.test.ts'
    ],
    exclude: [
      'node_modules/**',
      'dist/**',
      '.git/**'
    ],
    environment: 'jsdom',
    setupFiles: ['app/lib/__tests__/setup.ts'],
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage/ai-chat',
      include: [
        'app/components/editor/AIChat.tsx',
        'app/components/editor/VirtualizedAIChat.tsx',
        'app/lib/ai-chat-service.ts',
        'app/lib/chat-management-service.ts',
        'app/lib/smart-action-system.ts',
        'app/lib/ai-chat-error-handler.ts',
        'app/lib/chat-realtime-sync.ts'
      ],
      exclude: [
        'app/lib/__tests__/**',
        'app/components/editor/__tests__/**'
      ],
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80
        }
      }
    },
    testTimeout: 10000, // 10 seconds for AI-related tests
    hookTimeout: 5000,
    teardownTimeout: 5000,
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: false,
        maxThreads: 4,
        minThreads: 1
      }
    },
    reporter: ['verbose', 'json'],
    outputFile: {
      json: './test-results/ai-chat-results.json'
    }
  },
  resolve: {
    alias: {
      '~': resolve(__dirname, './app'),
      '@': resolve(__dirname, './app')
    }
  },
  define: {
    'process.env.NODE_ENV': '"test"'
  }
});