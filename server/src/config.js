// The only file that reads environment variables.

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

const isProduction = process.env.NODE_ENV === 'production';

// Anyone can read these in .env.example, so a real deployment must never run with them.
const PUBLISHED_EXAMPLE_SECRETS = ['sk_test_local_only', 'aaron-admin-local'];

function requiredSecret(name) {
  const value = required(name);
  if (isProduction && PUBLISHED_EXAMPLE_SECRETS.includes(value)) {
    throw new Error(`${name} still has its example value. Set a real one.`);
  }
  return value;
}

export const config = {
  isProduction,
  port: Number(process.env.PORT ?? 3000),
  appUrl: required('APP_URL'),
  databaseUrl: required('DATABASE_URL'),
  holdMinutes: Number(process.env.HOLD_MINUTES ?? 15),
  adminPassword: requiredSecret('ADMIN_PASSWORD'),
  loginsPer15Minutes: Number(process.env.LOGINS_PER_15_MINUTES ?? 10),
  checkoutsPerMinute: Number(process.env.CHECKOUTS_PER_MINUTE ?? 10),
  paystack: {
    secretKey: requiredSecret('PAYSTACK_SECRET_KEY'),
    baseUrl: process.env.PAYSTACK_BASE_URL || 'https://api.paystack.co',
    webhookSecret: process.env.PAYSTACK_WEBHOOK_SECRET || null,
  },
};
