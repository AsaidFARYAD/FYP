// Database backup by hand (REL-2, D-69): npm run backup
// The same export the scheduler makes at midnight when BACKUP_ENABLED=true.
// Restore: mongorestore --uri="<database address>" --gzip --archive=storage/backups/<file>
import { runBackup } from '../src/modules/scheduler/backup.js';
import { env } from '../src/config/env.js';

try {
  const { file, deleted } = await runBackup();
  console.log(`Backup saved: ${env.backupDir}/${file}`);
  if (deleted.length) console.log(`Removed ${deleted.length} old backup(s); the newest ${env.backupKeep} are kept.`);
} catch (err) {
  console.error('Backup failed:', err.message);
  process.exit(1);
}
