// Rules shared by the job, offer, direct request and scheduler code.
//
// State machine of SDD Figure 4.15 (FR-3.5). The service layer allows only these
// moves; every other status change is refused.
//
//   Open ──offer or direct request accepted──> Assigned ──provider starts──> InProgress
//    │  └─7 days without hiring──> Expired      │                              │
//    └─user cancels──> Cancelled <──either party cancels before start─┘   provider marks done
//                                                                              v
//                                                Completed ──user confirms or 48 h──> (confirmedAt set)
import { JobRequest, ProviderProfile, Setting } from '../../models/index.js';
import { JOB_STATUS } from '../../constants/enums.js';

export const ALLOWED_MOVES = Object.freeze({
  [JOB_STATUS.OPEN]: [JOB_STATUS.ASSIGNED, JOB_STATUS.CANCELLED, JOB_STATUS.EXPIRED],
  [JOB_STATUS.ASSIGNED]: [JOB_STATUS.IN_PROGRESS, JOB_STATUS.CANCELLED],
  [JOB_STATUS.IN_PROGRESS]: [JOB_STATUS.COMPLETED],
  [JOB_STATUS.COMPLETED]: [],
  [JOB_STATUS.CANCELLED]: [],
  [JOB_STATUS.EXPIRED]: [],
});

export const canMove = (from, to) => ALLOWED_MOVES[from]?.includes(to) ?? false;

// One entry of the append-only statusHistory (FR-3.5). `by` is empty for the scheduler.
export const historyEntry = (status, by, reason) => ({
  status, ...(by && { by }), ...(reason && { reason }), at: new Date(),
});

// Moves a job from one status to another in one conditional update: it only
// succeeds if the job is still in `from` (and matches `extra`). If two requests
// race, or the scheduler runs twice, only one of them changes the job (D-41).
// Returns the updated job, or null if nothing matched.
export function moveJob(jobId, { from, to, by, reason, extra = {}, set = {}, unset = {} }) {
  if (!canMove(from, to)) throw new Error(`Job status cannot move from ${from} to ${to}`);
  return JobRequest.findOneAndUpdate(
    { _id: jobId, status: from, ...extra },
    {
      $set: { status: to, ...set },
      $push: { statusHistory: historyEntry(to, by, reason) },
      ...(Object.keys(unset).length && { $unset: unset }),
    },
    { new: true }
  );
}

// Business-rule values (BR-5, BR-6, UC-08) from the settings document, or the SDD
// defaults when the document has not been seeded.
export async function jobSettings() {
  const s = await Setting.findOne().select('jobExpiryDays autoConfirmHours directTimeoutHours').lean();
  return {
    jobExpiryDays: s?.jobExpiryDays ?? 7,
    autoConfirmHours: s?.autoConfirmHours ?? 48,
    directTimeoutHours: s?.directTimeoutHours ?? 2,
  };
}

// Reliability counters (BR-4, D-44).
// change is +1 when hired, -1 when the user cancels a hired job (never below 0).
export const countAcceptedJob = (providerId, change = 1) =>
  ProviderProfile.updateOne(
    { userId: providerId, ...(change < 0 && { acceptedJobs: { $gt: 0 } }) },
    { $inc: { acceptedJobs: change } }
  );
export const countCompletedJob = (providerId) =>
  ProviderProfile.updateOne({ userId: providerId }, { $inc: { completedJobs: 1 } });
export const countProviderCancellation = (providerId) =>
  ProviderProfile.updateOne({ userId: providerId }, { $inc: { providerCancellations: 1 } });
