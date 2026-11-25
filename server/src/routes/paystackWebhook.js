// Receives Paystack's webhooks. The only way an order can become paid.
import express, { Router } from 'express';
import { AppError } from '../errors.js';
import { handlePaystackEvent } from '../services/payments.js';
import { isGenuineWebhook } from '../services/paystack.js';

export const paystackWebhookRouter = Router();

// express.raw keeps the exact bytes, which the signature check needs.
paystackWebhookRouter.post('/', express.raw({ type: '*/*', limit: '200kb' }), async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !isGenuineWebhook(req.body, req.headers)) {
    console.warn('Refused a webhook with a bad signature');
    throw new AppError(401, 'BAD_SIGNATURE', 'The signature does not match.');
  }
  await handlePaystackEvent(JSON.parse(req.body));
  // Anything but 200 makes Paystack send the event again, so errors above must reach it as 500.
  res.sendStatus(200);
});
