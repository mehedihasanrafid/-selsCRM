import { defineConfig } from 'vitest/config';

export default defineConfig({
  cacheDir: process.env.VITEST_CACHE_DIR || '/tmp/salesdesk-vitest-cache',
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 120_000,
    hookTimeout: 600_000,
    fileParallelism: false,
    pool: 'forks',
  },
});
