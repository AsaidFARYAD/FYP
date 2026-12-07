// Baseline security checks. Auth, role, ownership, private-file and message-access
// tests are added here as those features are built.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from '../helpers/testServer.js';

let server;
before(async () => { server = await startTestServer(); });
after(async () => { await server.close(); });

test('the API does not reveal it runs on Express', async () => {
  const res = await fetch(`${server.baseUrl}/api/health`);
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('malformed JSON does not leak a stack trace', async () => {
  const res = await fetch(`${server.baseUrl}/api/health`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"broken": ',
  });
  const text = await res.text();
  assert.ok(res.status >= 400);
  assert.ok(!text.includes('at '), 'response must not contain a stack trace');
  assert.ok(!text.includes('node_modules'), 'response must not contain file paths');
});
