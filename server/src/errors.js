// The one error type that services throw on purpose. The error handler turns it into JSON.
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const notFound = (what) => new AppError(404, 'NOT_FOUND', `${what} was not found.`);
