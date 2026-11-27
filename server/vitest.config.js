// Tests share one real database, so test files run one at a time.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    fileParallelism: false,
    globalSetup: './tests/globalSetup.js',
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? 'postgres://aaron:aaron@localhost:5432/aaron_test',
      APP_URL: 'http://localhost:3000',
      PAYSTACK_SECRET_KEY: 'sk_test_for_tests',
      PAYSTACK_WEBHOOK_SECRET: 'whsec_for_tests',
      PAYSTACK_BASE_URL: 'http://localhost:5051',
      ADMIN_PASSWORD: 'password-for-tests',
      HOLD_MINUTES: '15',
      // High enough that the tests never meet the limits.
      LOGINS_PER_15_MINUTES: '1000',
      CHECKOUTS_PER_MINUTE: '100000',
      CORS_ORIGINS: 'https://shop.example.test',
    },
  },
});
