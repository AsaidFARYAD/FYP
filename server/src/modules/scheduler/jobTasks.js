// The time-based job rules of the Scheduler (SDD 4.3, D-43, D-45):
//   expireOpenJobs         Open jobs older than 7 days become Expired (BR-5)
//   autoConfirmJobs        Completed jobs are confirmed after 48 hours (BR-6)
//   timeOutDirectRequests  a direct request with no answer in 2 hours ends (UC-08, D-39)
//
// Every change is a conditional update that only matches jobs still in the old state,
// so running a task twice, or on two servers at once, changes nothing extra (D-41).
// Each task returns how many jobs it changed, which the tests check.
import { JobRequest } from '../../models/index.js';
import { JOB_STATUS, NOTIFICATION_TYPE } from '../../constants/enums.js';
import { moveJob, historyEntry, jobSettings } from '../jobs/jobRules.js';
import { rejectOtherOffers } from '../jobs/offers.service.js';
import { confirmCompletion } from '../jobs/jobStatus.service.js';
import { notify } from '../notifications/notifications.service.js';

const HOUR_MS = 60 * 60 * 1000;
const BATCH = 200; // jobs handled per run; the rest are picked up by the next run

export async function expireOpenJobs(now = new Date()) {
  const due = await JobRequest.find({ status: JOB_STATUS.OPEN, expiresAt: { $lte: now } })
    .select('_id customerId directProviderId').limit(BATCH).lean();
  let changed = 0;
  for (const job of due) {
    const moved = await moveJob(job._id, {
      from: JOB_STATUS.OPEN,
      to: JOB_STATUS.EXPIRED,
      reason: 'No one was hired within 7 days',
      extra: { expiresAt: { $lte: now } },
      unset: { directProviderId: 1, directRequestedAt: 1 },
    });
    if (!moved) continue; // already changed by someone else
    changed += 1;
    await rejectOtherOffers(job._id, null);
    await notify([job.customerId], {
      type: NOTIFICATION_TYPE.JOB_EXPIRED,
      title: 'Job expired',
      message: 'Your job request expired because no one was hired within 7 days.',
      link: `/jobs/${job._id}`,
    });
  }
  return changed;
}

export async function autoConfirmJobs(now = new Date()) {
  const { autoConfirmHours } = await jobSettings();
  const cutoff = new Date(now.getTime() - autoConfirmHours * HOUR_MS);
  const due = await JobRequest.find({
    status: JOB_STATUS.COMPLETED, confirmedAt: { $exists: false }, completedAt: { $lte: cutoff },
  }).select('_id customerId').limit(BATCH).lean();
  let changed = 0;
  for (const job of due) {
    if (!(await confirmCompletion(job._id, { extra: { completedAt: { $lte: cutoff } } }))) continue;
    changed += 1;
    await notify([job.customerId], {
      type: NOTIFICATION_TYPE.JOB_CONFIRMED,
      title: 'Job confirmed',
      message: 'Your completed job was confirmed automatically after 48 hours.',
      link: `/jobs/${job._id}`,
    });
  }
  return changed;
}

export async function timeOutDirectRequests(now = new Date()) {
  const { directTimeoutHours } = await jobSettings();
  const cutoff = new Date(now.getTime() - directTimeoutHours * HOUR_MS);
  const due = await JobRequest.find({
    status: JOB_STATUS.OPEN, directProviderId: { $exists: true }, directRequestedAt: { $lte: cutoff },
  }).select('_id customerId directProviderId').limit(BATCH).lean();
  let changed = 0;
  for (const job of due) {
    const result = await JobRequest.updateOne(
      { _id: job._id, status: JOB_STATUS.OPEN, directProviderId: job.directProviderId, directRequestedAt: { $lte: cutoff } },
      {
        $unset: { directProviderId: 1, directRequestedAt: 1 },
        $push: { statusHistory: historyEntry(JOB_STATUS.OPEN, null, 'Direct request not answered in time') },
      }
    );
    if (result.modifiedCount === 0) continue;
    changed += 1;
    await notify([job.customerId], {
      type: NOTIFICATION_TYPE.DIRECT_TIMED_OUT,
      title: 'No reply from provider',
      message: 'The provider did not answer in time. Choose another provider or make the job public.',
      link: `/jobs/${job._id}`,
    });
    await notify([job.directProviderId], {
      type: NOTIFICATION_TYPE.DIRECT_TIMED_OUT,
      title: 'Request timed out',
      message: 'A job request to you ended because it was not answered in time.',
      link: `/provider/jobs/${job._id}`,
    });
  }
  return changed;
}

export async function runJobTasks(now = new Date()) {
  return {
    expired: await expireOpenJobs(now),
    autoConfirmed: await autoConfirmJobs(now),
    directTimedOut: await timeOutDirectRequests(now),
  };
}
