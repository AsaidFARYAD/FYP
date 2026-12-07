// Keeps the centralised English, Urdu and Hindi files in step: same keys, no empty text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (code) =>
  JSON.parse(readFileSync(new URL(`../../src/i18n/locales/${code}.json`, import.meta.url), 'utf8'));

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value]]
  );

const en = new Map(flatten(load('en')));

for (const code of ['ur', 'hi']) {
  test(`${code}.json has exactly the same keys as en.json`, () => {
    const other = new Map(flatten(load(code)));
    assert.deepEqual([...other.keys()].sort(), [...en.keys()].sort());
  });

  test(`${code}.json has no empty translations`, () => {
    for (const [key, value] of flatten(load(code))) {
      assert.ok(typeof value === 'string' && value.trim() !== '', `${code}: ${key} is empty`);
    }
  });
}
