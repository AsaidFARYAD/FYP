// Starts the Express app on a random free port, using Node's built-in fetch.
import './setupEnv.js';
import { createApp } from '../../src/app.js';

export async function startTestServer() {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Small helper: api('POST', '/api/auth/login', { body, token })
  // For file uploads pass `form` (a FormData) instead of `body`.
  async function api(method, path, { body, form, token, headers = {} } = {}) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const text = await res.text();
    let json;
    try { json = text ? JSON.parse(text) : undefined; } catch { json = undefined; }
    return { status: res.status, headers: res.headers, body: json, text };
  }

  return {
    baseUrl,
    api,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
