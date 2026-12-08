// Every translation key written literally in the source (t('a.b') or 'auth.errors.x')
// must exist in en.json; locales.test.js then makes sure ur.json and hi.json match it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('../../src', import.meta.url));
const en = JSON.parse(readFileSync(join(srcDir, 'i18n/locales/en.json'), 'utf8'));
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(jsx?|mjs)$/.test(f) ? [p] : [];
});
const has = (key) => typeof key.split('.').reduce((o, k) => o?.[k], en) === 'string';

test('all literal translation keys in src exist in en.json', () => {
  const missing = new Set();
  for (const file of files(srcDir)) {
    const code = readFileSync(file, 'utf8');
    for (const [, key] of code.matchAll(/\bt\(\s*'([a-zA-Z]+(?:\.[a-zA-Z_]+)+)'/g)) if (!has(key)) missing.add(`${key} (${file})`);
    for (const [, key] of code.matchAll(/'(auth\.errors\.[a-zA-Z]+)'/g)) if (!has(key)) missing.add(`${key} (${file})`);
  }
  assert.deepEqual([...missing], []);
});
