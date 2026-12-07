import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from '../helpers/testServer.js';

let server;
before(async () => { server = await startTestServer(); });
after(async () => { await server.close(); });

test('GET /api/health responds with status ok', async () => {
  const res = await fetch(`${server.baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'api');
});

test('unknown routes return a JSON 404', async () => {
  const res = await fetch(`${server.baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { message: 'Not found' });
});
