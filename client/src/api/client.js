// The one Axios instance for the Express API. Vite proxies /api to port 5000 in development.
// The React app never calls the AI service directly (SDD 4.3).
import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 10000 });

// The JWT is attached to every request (SEC-2). AuthContext sets it after login.
let authToken = null;
let onUnauthorized = null;

export function setAuthToken(token) {
  authToken = token;
}
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

// A 401 on a request that carried a token means the session has ended (expired, or
// a password reset ended all sessions, D-19), so the app signs out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization && onUnauthorized) onUnauthorized();
    return Promise.reject(error);
  }
);

// Turns an Axios error into { key, fields } for the UI: a translation key for the
// general message, and the server's per-field messages (shown beside the fields, UI-4).
export function describeError(error) {
  const status = error?.response?.status;
  const fields = error?.response?.data?.errors ?? {};
  if (!error?.response) return { key: 'auth.errors.network', fields: {} };
  const byStatus = { 429: 'auth.errors.tooMany', 500: 'auth.errors.server', 502: 'auth.errors.network', 503: 'auth.errors.network', 504: 'auth.errors.network' };
  return { key: byStatus[status] ?? null, status, message: error.response.data?.message, fields };
}
