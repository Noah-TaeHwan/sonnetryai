import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    name: 'AI Chat Performance Tests',
    include: [
      'app/lib/__tests__/ai-chat-performance.test.ts',
      'app/lib/__tests__/chat-performance.test.ts',
      'app/lib/__tests__/virtualized-chat-integration.test.tsx'
    ],
    environment: 'jsdom',
    setupFiles: ['app/lib/__tests__/setup.ts'],
    globals: true,
    testTimeout: 30000, // 30 seconds for performance tests
    hookTimeout: 10000,
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: true, // Performance tests should run in isolation
        maxThreads: 1,
        minThreads: 1
      }
    },
    reporter: ['verbose'],
    benchmark: {
      include: ['**/*.bench.ts'],
      exclude: ['node_modules/**'],
      reporter: ['verbose']
    }
  },
  resolve: {
    alias: {
      '~': resolve(__dirname, './app'),
      '@': resolve(__dirname, './app')
    }
  },
  define: {
    'process.env.NODE_ENV': '"test"',
    'process.env.PERFORMANCE_TEST': '"true"'
  }
});