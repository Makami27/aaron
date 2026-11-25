// Lets a request through only if it carries a valid admin session cookie.
import { AppError } from '../errors.js';
import { isSignedIn } from '../services/adminAuth.js';

export const SESSION_COOKIE = 'admin_session';

export async function requireAdmin(req, res, next) {
  if (!(await isSignedIn(req.cookies[SESSION_COOKIE]))) {
    throw new AppError(401, 'SIGNED_OUT', 'Sign in to continue.');
  }
  next();
}
