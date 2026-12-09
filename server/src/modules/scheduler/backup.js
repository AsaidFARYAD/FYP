// Nightly database backup (REL-2, Table 3.6 "midnight", SDD 4.4.4, D-69).
// Runs mongodump into BACKUP_DIR as one compressed archive per run and keeps only the
// newest BACKUP_KEEP (14) copies. The database address is passed to mongodump but
// never printed, because it can contain the password.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';

const PK_OFFSET_MS = 5 * 60 * 60 * 1000; // Pakistan time, UTC+5 (as for shop hours)
const FILE = /^backup-\d{8}-\d{6}\.archive\.gz$/;

// "2026-12-09" in Pakistan time, and the hour there.
export function pakistanDay(now) {
  const local = new Date(now.getTime() + PK_OFFSET_MS);
  return { day: local.toISOString().slice(0, 10), hour: local.getUTCHours() };
}

// Due once per Pakistan day, in the hour after midnight.
export function isBackupDue(now, lastBackupDay) {
  const { day, hour } = pakistanDay(now);
  return hour === 0 && day !== lastBackupDay;
}

export function backupFileName(now) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  return `backup-${stamp}.archive.gz`;
}

// Deletes the oldest archives so that only `keep` remain. Returns the deleted names.
export async function pruneBackups(dir, keep) {
  const files = (await fs.readdir(dir)).filter((f) => FILE.test(f)).sort(); // names sort by time
  const old = files.slice(0, Math.max(0, files.length - keep));
  for (const f of old) await fs.rm(path.join(dir, f), { force: true });
  return old;
}

function runMongodump(uri, archive) {
  return new Promise((resolve, reject) => {
    const child = spawn('mongodump', [`--uri=${uri}`, `--archive=${archive}`, '--gzip', '--quiet'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let errorText = '';
    child.stderr.on('data', (chunk) => { errorText += chunk; });
    child.on('error', (err) => reject(err.code === 'ENOENT'
      ? new Error('mongodump is not installed (MongoDB Database Tools)')
      : err));
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`mongodump failed (${code}): ${errorText.trim().slice(0, 300)}`))));
  });
}

// One backup now. Returns { file, deleted }.
export async function runBackup({ now = new Date(), uri = env.mongodbUri, dir = env.backupDir, keep = env.backupKeep } = {}) {
  await fs.mkdir(dir, { recursive: true });
  const file = backupFileName(now);
  const archive = path.join(dir, file);
  try {
    await runMongodump(uri, archive);
  } catch (err) {
    await fs.rm(archive, { force: true }); // no half-written archive is kept
    throw err;
  }
  return { file, deleted: await pruneBackups(dir, keep) };
}
