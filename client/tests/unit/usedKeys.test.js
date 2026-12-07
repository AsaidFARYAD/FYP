// Every literal t('some.key') used in src/ must exist in en.json (or as a plural
// pair some.key_one / some.key_other). Catches raw keys appearing on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('../../src', import.meta.url));
const en = JSON.parse(readFileSync(join(srcDir, 'i18n/locales/en.json'), 'utf8'));

const has = (key) => key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), en) !== undefined;

const files = (dir) => readdirSync(dir).flatMap((name) => {
  const full = join(dir, name);
  return statSync(full).isDirectory() ? files(full) : /\.(jsx?|tsx?)$/.test(name) ? [full] : [];
});

test('all literal translation keys used in src exist in en.json', () => {
  const missing = [];
  for (const file of files(srcDir)) {
    const code = readFileSync(file, 'utf8');
    for (const [, key] of code.matchAll(/\bt\(\s*'([a-zA-Z][\w]*(?:\.[\w]+)+)'/g)) {
      if (!has(key) && !(has(`${key}_one`) && has(`${key}_other`))) missing.push(`${key} (${file.slice(srcDir.length + 1)})`);
    }
  }
  assert.deepEqual(missing, []);
});
