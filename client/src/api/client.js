// The one Axios instance for the Express API. Vite sends /api to port 5000 in development.
// The React app never calls the AI service directly (SDD 4.3).
import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 10000 });

// ---- The login token (JWT, SEC-2) -------------------------------------------------
// Kept in localStorage so a page reload keeps the member signed in (D-27).
const TOKEN_KEY = 'ch.token';

export function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // storage can be blocked in private browsing
  }
}

export function saveToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage blocked: the member stays signed in for this visit only
  }
}

// Before every request: if we have a token, send it in the Authorization header.
api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// After every response: a 401 on a request that carried a token means the session
// has ended (expired, or a password reset ended all sessions, D-19). AuthContext
// gives us the function to call then (it signs the member out).
let onSessionEnded = null;
export function whenSessionEnds(callback) {
  onSessionEnded = callback;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadToken && onSessionEnded) onSessionEnded();
    return Promise.reject(error);
  }
);

// ---- Errors for the UI ----------------------------------------------------------
// Turns an Axios error into:
//   key:    a translation key for a general message (or null)
//   status: the HTTP status, so a page can choose its own message
//   fields: the server's message for each field, shown under the field (UI-4)
const MESSAGE_FOR_STATUS = {
  429: 'auth.errors.tooMany',
  500: 'auth.errors.server',
  502: 'auth.errors.network', // the API is not running or is restarting
  503: 'auth.errors.network',
  504: 'auth.errors.network',
};

export function describeError(error) {
  if (!error?.response) return { key: 'auth.errors.network', status: null, fields: {} };
  const { status, data } = error.response;
  return { key: MESSAGE_FOR_STATUS[status] ?? null, status, fields: data?.errors ?? {} };
}
