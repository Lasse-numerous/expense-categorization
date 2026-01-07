import { defineConfig } from 'vitest/config';
import path from 'path';

/**
 * Configuration for E2E tests that spawn external processes.
 * These tests require full file system access and are run separately.
 * 
 * Run with: npm run test:e2e
 */
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/unit/*.e2e.test.ts'],
    // Run sequentially since tests modify shared database
    fileParallelism: false,
    // Longer timeout for E2E tests
    testTimeout: 30000,
    coverage: {
      reporter: ['text', 'json', 'html'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});



