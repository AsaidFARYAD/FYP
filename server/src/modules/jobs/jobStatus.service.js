// Status changes after hiring, and cancellation (FR-3.5, FR-3.7, FR-4.3, BR-4, BR-6).
// PATCH /api/jobs/:id/status { action, reason, finalPrice }
//   start     assigned provider   Assigned   -> InProgress
//   complete  assigned provider   InProgress -> Completed (final price entered)
//   confirm   customer            Completed  -> confirmedAt set (or automatically after 48 h)
//   cancel    customer            Open or Assigned -> Cancelled (reason required)
//             assigned provider   Assigned -> Cancelled (reason required)
import { JobRequest } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { JOB_STATUS, NOTIFICATION_TYPE } from '../../constants/enums.js';
import { isJobOwner, isAssignedProvider } from '../../policies/jobPolicy.js';
import {
  moveJob, historyEntry, countAcceptedJob, countCompletedJob, countProviderCancellation,
} from './jobRules.js';
import { getJob } from './jobs.service.js';
import { rejectOtherOffers } from './offers.service.js';
import { notify } from '../notifications/notifications.service.js';

const jobLink = (job, forProvider) => (forProvider ? `/provider/jobs/${job._id}` : `/jobs/${job._id}`);

async function loadPartyJob(jobId, userId) {
  const job = await JobRequest.findById(jobId).lean();
  if (!job || !(isJobOwner(job, userId) || isAssignedProvider(job, userId))) throw ApiError.notFound('Job not found.');
  return job;
}

const notAllowed = () => ApiError.conflict('This change is not allowed in the job\'s current status.');

async function start(job, userId) {
  if (!isAssignedProvider(job, userId)) throw ApiError.forbidden('Only the hired provider can start the job.');
  const moved = await moveJob(job._id, {
    from: JOB_STATUS.ASSIGNED, to: JOB_STATUS.IN_PROGRESS, by: userId, extra: { assignedProviderId: userId },
  });
  if (!moved) throw notAllowed();
  await notify([job.customerId], {
    type: NOTIFICATION_TYPE.JOB_STARTED, title: 'Work started', message: 'The provider has started your job.', link: jobLink(job),
  });
}

async function complete(job, userId, finalPrice) {
  if (!isAssignedProvider(job, userId)) throw ApiError.forbidden('Only the hired provider can complete the job.');
  if (finalPrice == null) throw ApiError.badRequest('Enter the final agreed price.', { finalPrice: 'Enter the final agreed price.' });
  const moved = await moveJob(job._id, {
    from: JOB_STATUS.IN_PROGRESS, to: JOB_STATUS.COMPLETED, by: userId,
    extra: { assignedProviderId: userId },
    set: { finalPrice, completedAt: new Date() },
  });
  if (!moved) throw notAllowed();
  await notify([job.customerId], {
    type: NOTIFICATION_TYPE.JOB_COMPLETED,
    title: 'Job completed',
    message: `The provider marked the job done (Rs ${finalPrice}). Please confirm.`,
    link: jobLink(job),
    email: true, // FR-8.2 job completion
  });
}

// Confirms a completed job once: by the customer, or by the scheduler after 48 hours
// (BR-6). Returns false if it was already confirmed. Confirmation counts the job as
// completed for the provider's reliability (BR-4).
export async function confirmCompletion(jobId, { by, extra = {} } = {}) {
  const job = await JobRequest.findOneAndUpdate(
    { _id: jobId, status: JOB_STATUS.COMPLETED, confirmedAt: { $exists: false }, ...extra },
    {
      $set: { confirmedAt: new Date() },
      $push: { statusHistory: historyEntry(JOB_STATUS.COMPLETED, by, by ? 'Confirmed by customer' : 'Confirmed automatically after 48 hours') },
    },
    { new: true }
  );
  if (!job) return false;
  await countCompletedJob(job.assignedProviderId);
  await notify([job.assignedProviderId], {
    type: NOTIFICATION_TYPE.JOB_CONFIRMED, title: 'Job confirmed', message: 'The job was confirmed as completed.', link: jobLink(job, true),
  });
  return true;
}

async function confirm(job, userId) {
  if (!isJobOwner(job, userId)) throw ApiError.forbidden('Only the customer can confirm the job.');
  if (!(await confirmCompletion(job._id, { by: userId, extra: { customerId: userId } }))) throw notAllowed();
}

// FR-3.7: before work starts, with a reason. A customer may cancel an open job; either
// party may cancel an assigned one.
async function cancel(job, userId, reason) {
  if (!reason) throw ApiError.badRequest('Give a reason for cancelling.', { reason: 'Give a reason for cancelling.' });
  const byOwner = isJobOwner(job, userId);
  if (job.status === JOB_STATUS.OPEN && !byOwner) throw notAllowed();
  if (![JOB_STATUS.OPEN, JOB_STATUS.ASSIGNED].includes(job.status)) throw notAllowed();

  const moved = await moveJob(job._id, {
    from: job.status,
    to: JOB_STATUS.CANCELLED,
    by: userId,
    reason,
    extra: byOwner ? { customerId: userId } : { assignedProviderId: userId },
    set: { cancellation: { by: userId, reason } },
    unset: { directProviderId: 1, directRequestedAt: 1 },
  });
  if (!moved) throw notAllowed();

  if (job.status === JOB_STATUS.OPEN) {
    await rejectOtherOffers(job._id, null); // pending offers are closed
    if (job.directProviderId) {
      await notify([job.directProviderId], {
        type: NOTIFICATION_TYPE.DIRECT_WITHDRAWN, title: 'Request withdrawn', message: 'The customer cancelled the job request.', link: jobLink(job, true),
      });
    }
    return;
  }

  // Assigned job. BR-4, D-44: a customer's cancellation does not lower the provider's
  // reliability, so the accepted job is taken back. A provider's cancellation stays
  // counted as accepted (so reliability drops) and is recorded in providerCancellations.
  if (byOwner) await countAcceptedJob(job.assignedProviderId, -1);
  else await countProviderCancellation(job.assignedProviderId);
  await notify([byOwner ? job.assignedProviderId : job.customerId], {
    type: NOTIFICATION_TYPE.JOB_CANCELLED,
    title: 'Job cancelled',
    message: `The job was cancelled. Reason: ${reason}`.slice(0, 500),
    link: jobLink(job, byOwner),
  });
}

export async function changeStatus(userId, jobId, { action, reason, finalPrice }) {
  const job = await loadPartyJob(jobId, userId);
  if (action === 'start') await start(job, userId);
  else if (action === 'complete') await complete(job, userId, finalPrice);
  else if (action === 'confirm') await confirm(job, userId);
  else await cancel(job, userId, reason);
  return getJob(jobId, userId);
}
