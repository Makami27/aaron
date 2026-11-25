// Admin sign-in: one shared password, random session tokens.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { deleteSession, insertSession, sessionExists } from '../db/queries/adminSessions.js';
import { AppError } from '../errors.js';

export const SESSION_HOURS = 8;
const TOKEN_BYTES = 32;

const sha256 = (text) => createHash('sha256').update(text).digest();
const hashToken = (token) => sha256(token).toString('hex');

export async function signIn(password) {
  // Hashing first makes both sides the same length, which timingSafeEqual requires.
  if (!timingSafeEqual(sha256(password), sha256(config.adminPassword))) {
    throw new AppError(401, 'WRONG_PASSWORD', 'That password is not right.');
  }
  const token = randomBytes(TOKEN_BYTES).toString('hex');
  await insertSession(pool, hashToken(token), SESSION_HOURS);
  return token;
}

export async function isSignedIn(token) {
  return Boolean(token) && sessionExists(pool, hashToken(token));
}

export async function signOut(token) {
  if (token) await deleteSession(pool, hashToken(token));
}
