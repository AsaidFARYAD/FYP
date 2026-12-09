// Increment 6 rules that need no database: the nightly backup timing and clean-up
// (REL-2, D-69) and the settings weights rule (AI-3, D-75).
import '../helpers/setupEnv.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { isBackupDue, backupFileName, pruneBackups, pakistanDay } from '../../src/modules/scheduler/backup.js';
import { validate } from '../../src/middleware/validate.js';
import { settingsRules } from '../../src/validators/admin.validators.js';
import { versionTime } from '../../src/modules/admin/model.service.js';

test('the backup is due once, in the hour after midnight Pakistan time', () => {
  const pkMidnight = new Date('2026-12-09T19:10:00Z'); // 00:10 on 10 Dec in Pakistan
  assert.deepEqual(pakistanDay(pkMidnight), { day: '2026-12-10', hour: 0 });
  assert.equal(isBackupDue(pkMidnight, '2026-12-09'), true);
  assert.equal(isBackupDue(pkMidnight, '2026-12-10'), false, 'already done tonight');
  assert.equal(isBackupDue(new Date('2026-12-10T07:00:00Z'), '2026-12-09'), false, 'noon is not midnight');
});

test('backup files are named by time, so they sort oldest first', () => {
  assert.equal(backupFileName(new Date('2026-12-09T19:05:07Z')), 'backup-20261209-190507.archive.gz');
});

test('only the newest 14 backups are kept; other files are left alone', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ch-backups-'));
  try {
    for (let d = 1; d <= 16; d += 1) {
      await fs.writeFile(path.join(dir, backupFileName(new Date(Date.UTC(2026, 11, d)))), 'x');
    }
    await fs.writeFile(path.join(dir, '.gitkeep'), '');
    const deleted = await pruneBackups(dir, 14);
    assert.deepEqual(deleted, ['backup-20261201-000000.archive.gz', 'backup-20261202-000000.archive.gz']);
    const left = await fs.readdir(dir);
    assert.equal(left.filter((f) => f.startsWith('backup-')).length, 14);
    assert.ok(left.includes('.gitkeep'));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

async function checkSettings(body) {
  const app = express();
  app.use(express.json());
  app.post('/', validate(settingsRules), (req, res) => res.json(req.valid));
  app.use((err, req, res, next) => res.status(err.status ?? 500).json({ errors: err.errors })); // eslint-disable-line no-unused-vars
  const server = app.listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

test('the five weights must all be given and add up to 1 (Equation 2.1)', async () => {
  const ok = await checkSettings({ weights: { w1: 0.35, w2: 0.25, w3: 0.2, w4: 0.1, w5: 0.1 } });
  assert.equal(ok.status, 200);
  assert.equal((await checkSettings({ weights: { w1: 0.4, w2: 0.25, w3: 0.2, w4: 0.1, w5: 0.1 } })).status, 400);
  assert.equal((await checkSettings({ weights: { w1: 1 } })).status, 400);
  const wrongValue = await checkSettings({ confidenceThreshold: 1.5, jobExpiryDays: 2.5 });
  assert.equal(wrongValue.status, 400);
  assert.ok(wrongValue.body.errors.confidenceThreshold && wrongValue.body.errors.jobExpiryDays);
});

test('a model version name gives its UTC training time', () => {
  assert.equal(versionTime('v20261209-024624').toISOString(), '2026-12-09T02:46:24.000Z');
  assert.equal(versionTime('model-1'), undefined);
});
