// Last two middleware: unknown routes, then one place that turns every error into a
// safe JSON response. Stack traces and internal details never reach the client.
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res) {
  res.status(404).json({ message: 'Not found' });
}

// Express recognises an error handler by its four parameters, so `next` must stay.
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, ...(err.errors && { errors: err.errors }) });
  }
  // Unique index violation (duplicate email/phone, second offer, second review).
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern ?? err.keyValue ?? {})[0] ?? 'value';
    return res.status(409).json({ message: 'Already exists.', errors: { [field]: 'Already in use.' } });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: 'Please correct the highlighted fields.', errors });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: 'Invalid identifier.' });
  }
  // Malformed JSON body, body too large, and similar client errors from Express.
  const status = Number.isInteger(err?.status) ? err.status : 500;
  if (status < 500) {
    return res.status(status).json({ message: 'Bad request' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
}
