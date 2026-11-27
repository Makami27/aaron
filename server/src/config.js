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

// "a.com, b.com" → ['a.com', 'b.com']. Empty or unset → no cross-origin access at all.
function list(name) {
  return (process.env[name] ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

// Express's `trust proxy`: a hop count ("2"), or a value like "loopback". Unset → trust no proxy.
function trustProxy() {
  const value = process.env.TRUST_PROXY?.trim();
  if (!value) return false;
  return /^\d+$/.test(value) ? Number(value) : value;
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
  // Only needed when the client calls the API on another origin (VITE_API_URL). The recommended
  // deployment proxies /api through the frontend host instead, so this stays empty.
  corsOrigins: list('CORS_ORIGINS'),
  // Behind hosting proxies every request comes from the proxy's address; without this, all
  // buyers share one rate limit. Set to the number of proxies in front of the server.
  trustProxy: trustProxy(),
  paystack: {
    secretKey: requiredSecret('PAYSTACK_SECRET_KEY'),
    baseUrl: process.env.PAYSTACK_BASE_URL || 'https://api.paystack.co',
    webhookSecret: process.env.PAYSTACK_WEBHOOK_SECRET || null,
  },
};
