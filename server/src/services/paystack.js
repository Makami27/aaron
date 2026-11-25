// Everything that knows how Paystack works: starting a payment and checking webhook signatures.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

const REQUEST_TIMEOUT_MS = 10_000;
const SIGNATURE_TOLERANCE_SECONDS = 300;

export async function initializeTransaction({ email, amountKobo, reference, callbackUrl }) {
  const response = await fetch(`${config.paystack.baseUrl}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.paystack.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      amount: amountKobo,
      currency: 'NGN',
      reference,
      callback_url: callbackUrl,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = await response.json();
  if (!response.ok || !body.status) throw new Error(`Paystack said: ${body.message}`);
  return body.data.authorization_url;
}

const hmacSha512 = (secret, ...parts) => {
  const hmac = createHmac('sha512', secret);
  for (const part of parts) hmac.update(part);
  return hmac.digest('hex');
};

// timingSafeEqual hides how many characters matched, so a signature can't be guessed bit by bit.
function isSameText(a, b) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
}

// The older header: HMAC of the raw body with the API secret key.
function matchesSecretKey(rawBody, header) {
  if (!header) return false;
  return isSameText(header, hmacSha512(config.paystack.secretKey, rawBody));
}

// The newer header looks like "t=1700000000,v1=abc…,v1=def…" and signs "<t>.<raw body>".
function matchesWebhookSecret(rawBody, header) {
  const fields = header.split(',').map((field) => field.trim().split('='));
  const timestamp = fields.find(([name]) => name === 't')?.[1];
  const signatures = fields.filter(([name]) => name === 'v1').map(([, value]) => value ?? '');
  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!timestamp || !(ageSeconds <= SIGNATURE_TOLERANCE_SECONDS)) return false;
  const expected = hmacSha512(config.paystack.webhookSecret, `${timestamp}.`, rawBody);
  return signatures.some((signature) => isSameText(signature, expected));
}

// rawBody must be the exact bytes Paystack sent. Parsing and re-encoding JSON changes the bytes.
export function isGenuineWebhook(rawBody, headers) {
  const newHeader = headers['paystack-signature'];
  if (newHeader && config.paystack.webhookSecret) return matchesWebhookSecret(rawBody, newHeader);
  return matchesSecretKey(rawBody, headers['x-paystack-signature']);
}
