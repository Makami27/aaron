// Slows down password guessing and buyers who try to hold the whole shelf.
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';

const MINUTE_MS = 60_000;

const tooMany = {
  error: { code: 'TOO_MANY_REQUESTS', message: 'Too many tries. Wait a minute and try again.' },
};

export const loginLimit = rateLimit({
  windowMs: 15 * MINUTE_MS,
  limit: config.loginsPer15Minutes,
  message: tooMany,
});

export const checkoutLimit = rateLimit({
  windowMs: MINUTE_MS,
  limit: config.checkoutsPerMinute,
  message: tooMany,
});
