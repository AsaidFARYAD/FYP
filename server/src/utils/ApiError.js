// An error with an HTTP status that is safe to show to the client.
// Services throw these; middleware/errorHandler.js turns them into JSON responses.
export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors; // optional field-level errors: { fieldName: 'message' }
    this.expose = true;
  }

  static badRequest(message, errors) { return new ApiError(400, message, errors); }
  static unauthorized(message = 'Authentication required') { return new ApiError(401, message); }
  static forbidden(message = 'You do not have permission to do this') { return new ApiError(403, message); }
  static notFound(message = 'Not found') { return new ApiError(404, message); }
  static conflict(message, errors) { return new ApiError(409, message, errors); }
  static locked(message) { return new ApiError(423, message); }
  static unavailable(message) { return new ApiError(503, message); }
}
