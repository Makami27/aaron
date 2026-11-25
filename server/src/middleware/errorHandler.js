// Turns every error into the same JSON shape: { error: { code, message } }.
import { AppError } from '../errors.js';

export function routeNotFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'This address does not exist.' } });
}

// Express recognises an error handler by its four arguments.
export function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    return res.status(error.status).json({ error: { code: error.code, message: error.message } });
  }
  if (error.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } });
  }
  console.error(`${req.method} ${req.originalUrl} failed:`, error);
  res
    .status(500)
    .json({ error: { code: 'SERVER_ERROR', message: 'Something broke on our side. Try again.' } });
}
