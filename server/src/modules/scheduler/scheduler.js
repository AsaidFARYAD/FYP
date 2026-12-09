// Starts the Scheduler of SDD 4.3 inside the API process (D-45): a plain timer that
// runs the job rules every few minutes. It is started by server.js only, never by the
// tests (they call the tasks in jobTasks.js directly). It also runs the nightly backup
// after midnight Pakistan time when BACKUP_ENABLED=true (REL-2, D-69).
import { runJobTasks } from './jobTasks.js';
import { isBackupDue, pakistanDay, runBackup } from './backup.js';
import { env } from '../../config/env.js';

const EVERY_MS = 5 * 60 * 1000; // 5 minutes: a 2-hour time-out ends at most 5 minutes late

export function startScheduler() {
  let running = false; // never start a run while the previous one is still going
  let lastBackupDay = null;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runJobTasks();
      const total = result.expired + result.autoConfirmed + result.directTimedOut;
      if (total > 0) console.log('Scheduler:', result);
      const now = new Date();
      if (env.backupEnabled && isBackupDue(now, lastBackupDay)) {
        lastBackupDay = pakistanDay(now).day; // one try per night, even if it fails
        try {
          const { file } = await runBackup({ now });
          console.log('Scheduler: backup saved', file);
        } catch (err) {
          console.error('Scheduler: backup skipped:', err.message);
        }
      }
    } catch (err) {
      console.error('Scheduler run failed:', err.message);
    } finally {
      running = false;
    }
  };
  const timer = setInterval(tick, EVERY_MS);
  timer.unref(); // the timer alone does not keep the process running
  tick();
  return () => clearInterval(timer);
}
