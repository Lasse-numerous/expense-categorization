import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // Exclude E2E tests from main test run (they spawn external processes)
    exclude: ['tests/unit/*.e2e.test.ts', 'node_modules/**'],
    // Run tests sequentially to avoid database contention (vitest 4 syntax)
    fileParallelism: false,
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

