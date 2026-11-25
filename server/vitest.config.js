// Tests share one real database, so test files run one at a time.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    fileParallelism: false,
    globalSetup: './tests/globalSetup.js',
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? 'postgres://aaron:aaron@localhost:5432/aaron_test',
    },
  },
});
