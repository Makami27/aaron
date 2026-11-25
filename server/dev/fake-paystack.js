// A stand-in for Paystack on your own machine. Paystack can't reach localhost with webhooks, and the
// tests must not use the internet. It copies the two things the shop relies on: the initialize call
// and signed charge.success webhooks. It is never used when PAYSTACK_BASE_URL points at Paystack.
import { createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';

// Any email starting with this makes the initialize call fail, so tests can check that path.
const BROKEN_EMAIL_PREFIX = 'paystack-down';
const DUPLICATE_DELIVERIES = 3;

export function chargeSuccessEvent({ reference, amount, transactionId }) {
  return {
    event: 'charge.success',
    data: { id: transactionId, status: 'success', reference, amount, currency: 'NGN' },
  };
}

export const signWithSecretKey = (rawBody, secretKey) =>
  createHmac('sha512', secretKey).update(rawBody).digest('hex');

async function sendWebhook(webhookUrl, secretKey, event) {
  const body = JSON.stringify(event);
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-paystack-signature': signWithSecretKey(body, secretKey),
    },
    body,
  });
  console.log(`webhook ${event.data.reference} -> ${response.status}`);
}

function payPage({ reference, amount, callbackUrl }) {
  return `<!doctype html><meta name="viewport" content="width=device-width">
    <title>Fake Paystack</title>
    <body style="font:18px/1.6 system-ui;max-width:26rem;margin:4rem auto;padding:0 1rem">
    <h1 style="font-size:1.5rem">Fake Paystack, for local use</h1>
    <p>Amount: NGN ${amount / 100}<br><small>${reference}</small></p>
    <form method="post"><button name="deliveries" value="1">Pay</button></form>
    <form method="post"><button name="deliveries" value="${DUPLICATE_DELIVERIES}">Pay, and send the webhook ${DUPLICATE_DELIVERIES} times at once</button></form>
    <p><a href="${callbackUrl}">Go back without paying</a></p>`;
}

export function createFakePaystack({ publicUrl, webhookUrl, secretKey }) {
  const transactions = new Map();
  const app = express();
  app.use(express.json(), express.urlencoded());

  app.post('/transaction/initialize', (req, res) => {
    const { email, amount, reference, callback_url: callbackUrl } = req.body;
    if (req.get('authorization') !== `Bearer ${secretKey}`) {
      return res.status(401).json({ status: false, message: 'Invalid key' });
    }
    if (email.startsWith(BROKEN_EMAIL_PREFIX)) {
      return res.status(500).json({ status: false, message: 'Something went wrong' });
    }
    if (transactions.has(reference)) {
      return res.status(400).json({ status: false, message: 'Duplicate Transaction Reference' });
    }
    const transactionId = Date.now() * 1000 + transactions.size;
    transactions.set(reference, { reference, amount, callbackUrl, transactionId });
    const authorization_url = `${publicUrl}/pay/${reference}`;
    res.json({ status: true, data: { authorization_url, access_code: 'fake', reference } });
  });

  app.get('/pay/:reference', (req, res) => {
    const transaction = transactions.get(req.params.reference);
    if (!transaction) return res.status(404).send('Unknown payment');
    res.send(payPage(transaction));
  });

  app.post('/pay/:reference', async (req, res) => {
    const transaction = transactions.get(req.params.reference);
    const event = chargeSuccessEvent(transaction);
    const deliveries = Array.from({ length: Number(req.body.deliveries) }, () =>
      sendWebhook(webhookUrl, secretKey, event),
    );
    await Promise.all(deliveries);
    res.redirect(`${transaction.callbackUrl}?reference=${transaction.reference}`);
  });

  return app;
}

const isRunDirectly = process.argv[1] === fileURLToPath(import.meta.url);
if (isRunDirectly) {
  const port = 5050;
  const app = createFakePaystack({
    publicUrl: `http://localhost:${port}`,
    webhookUrl:
      process.env.FAKE_PAYSTACK_WEBHOOK_URL ?? 'http://localhost:3000/api/webhooks/paystack',
    secretKey: process.env.PAYSTACK_SECRET_KEY,
  });
  app.listen(port, () => console.log(`Fake Paystack is running on http://localhost:${port}`));
}
