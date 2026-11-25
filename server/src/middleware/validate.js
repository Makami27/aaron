// Checks request data against a zod schema before a route uses it.
import { AppError } from '../errors.js';

export function parseOrThrow(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const { path, message } = result.error.issues[0];
  const field = path.join('.');
  throw new AppError(400, 'INVALID_INPUT', field ? `${field}: ${message}` : message);
}
