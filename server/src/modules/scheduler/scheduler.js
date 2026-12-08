// Starts the Scheduler of SDD 4.3 inside the API process (D-45): a plain timer that
// runs the job rules every few minutes. It is started by server.js only, never by the
// tests (they call the tasks in jobTasks.js directly). The nightly backup comes in
// Increment 6 (D-43).
import { runJobTasks } from './jobTasks.js';

const EVERY_MS = 5 * 60 * 1000; // 5 minutes: a 2-hour time-out ends at most 5 minutes late

export function startScheduler() {
  let running = false; // never start a run while the previous one is still going
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runJobTasks();
      const total = result.expired + result.autoConfirmed + result.directTimedOut;
      if (total > 0) console.log('Scheduler:', result);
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
