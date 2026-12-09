// Production (D-78): the API serves the built React app from CLIENT_DIST_DIR, and the
// security headers allow exactly the images the app needs. No database is needed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import '../helpers/setupEnv.js';

// A tiny stand-in for client/dist, made before the app is created.
const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'community-hub-dist-'));
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><div id="root"></div>');
fs.mkdirSync(path.join(dist, 'assets'));
fs.writeFileSync(path.join(dist, 'assets', 'app.js'), 'console.log("app");');
process.env.CLIENT_DIST_DIR = dist;

const { startTestServer } = await import('../helpers/testServer.js');

let server;
before(async () => { server = await startTestServer(); });
after(async () => {
  await server.close();
  fs.rmSync(dist, { recursive: true, force: true });
});

test('the home page and any page path get index.html, so React Router can show the page', async () => {
  for (const pagePath of ['/', '/search?q=plumber', '/admin/settings']) {
    const res = await server.api('GET', pagePath);
    assert.equal(res.status, 200, pagePath);
    assert.ok(res.text.includes('id="root"'), pagePath);
  }
});

test('built files are served as they are', async () => {
  const res = await server.api('GET', '/assets/app.js');
  assert.equal(res.status, 200);
  assert.ok(res.text.includes('console.log'));
});

test('unknown /api and /uploads paths still answer 404, not the page', async () => {
  const api = await server.api('GET', '/api/does-not-exist');
  assert.equal(api.status, 404);
  assert.equal(api.body.message, 'Not found');
  const upload = await server.api('GET', '/uploads/missing.jpg');
  assert.equal(upload.status, 404);
  assert.ok(!upload.text.includes('id="root"'));
});

test('images are allowed only from the app itself, data:, blob: and OpenStreetMap tiles', async () => {
  const res = await server.api('GET', '/');
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /img-src 'self' data: blob: https:\/\/tile\.openstreetmap\.org;/);
  assert.match(csp, /script-src 'self';/);
});
