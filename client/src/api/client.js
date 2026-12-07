// The one Axios instance the app uses to call the Express API (SDD Fig. 4.2).
// The JWT is attached here once logged in (added with AuthContext in Phase 6).
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Turns any API error into { status, message, errors } for forms and toasts.
export function toApiError(err) {
  if (err?.response) {
    return {
      status: err.response.status,
      message: err.response.data?.message ?? 'Something went wrong.',
      errors: err.response.data?.errors ?? {},
    };
  }
  return { status: 0, message: 'Cannot reach the server.', errors: {} };
}
