// Direct requests (FR-3.4, UC-08, D-39, D-40, D-42, D-46).
// A job posted as "direct" is sent to one chosen provider, who sees it alone and
// accepts or declines it. With no answer in 2 hours the request times out (the
// scheduler does this). After a decline or a time-out the job stays Open and the
// customer either asks another provider or makes the job public.
import { JobRequest, ProviderProfile, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { ACCOUNT_STATUS, JOB_STATUS, JOB_VISIBILITY, NOTIFICATION_TYPE, ROLES } from '../../constants/enums.js';
import { moveJob, historyEntry, jobSettings, countAcceptedJob } from './jobRules.js';
import { getJob, notifyMatchingProviders } from './jobs.service.js';
import { notify } from '../notifications/notifications.service.js';

const HOUR_MS = 60 * 60 * 1000;

// POST /api/jobs/:id/direct-request { profileId }: the customer chooses a provider
// (from the provider's public profile page, D-46).
export async function sendDirectRequest(customerId, jobId, profileId) {
  const profile = await ProviderProfile.findById(profileId).select('userId').lean();
  const provider = profile && await User.findById(profile.userId).select('role status').lean();
  if (!provider || provider.role !== ROLES.PROVIDER || provider.status !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.badRequest('This provider is not available.', { profileId: 'Provider not available.' });
  }
  if (String(profile.userId) === String(customerId)) {
    throw ApiError.badRequest('You cannot hire yourself.', { profileId: 'Provider not available.' });
  }

  // Only an open direct job that is not already waiting for another provider.
  const result = await JobRequest.updateOne(
    {
      _id: jobId, customerId, status: JOB_STATUS.OPEN, visibility: JOB_VISIBILITY.DIRECT,
      directProviderId: { $exists: false }, isHidden: { $ne: true }, // D-70
    },
    { $set: { directProviderId: profile.userId, directRequestedAt: new Date() } }
  );
  if (result.matchedCount === 0) {
    const job = await JobRequest.findOne({ _id: jobId, customerId }).select('_id').lean();
    if (!job) throw ApiError.notFound('Job not found.');
    throw ApiError.conflict('A direct request can only be sent for an open direct job with no request waiting.');
  }

  await notify([profile.userId], {
    type: NOTIFICATION_TYPE.DIRECT_REQUEST,
    title: 'Job request for you',
    message: 'A customer has asked you to do a job. Please answer within 2 hours.',
    link: `/provider/jobs/${jobId}`,
  });
  return getJob(jobId, customerId);
}

// PATCH /api/jobs/:id/direct-request { action: 'accept' } by the chosen provider.
async function accept(providerId, jobId) {
  const { directTimeoutHours } = await jobSettings();
  const cutoff = new Date(Date.now() - directTimeoutHours * HOUR_MS);
  const assigned = await moveJob(jobId, {
    from: JOB_STATUS.OPEN,
    to: JOB_STATUS.ASSIGNED,
    by: providerId,
    reason: 'Direct request accepted', // D-40: hired without an offer
    extra: { directProviderId: providerId, directRequestedAt: { $gt: cutoff } },
    set: { assignedProviderId: providerId },
    unset: { directProviderId: 1, directRequestedAt: 1 },
  });
  if (!assigned) throw ApiError.conflict('This request is no longer waiting for you (it may have timed out).');

  await countAcceptedJob(providerId); // BR-4, D-44
  await notify([assigned.customerId], {
    type: NOTIFICATION_TYPE.DIRECT_ACCEPTED,
    title: 'Request accepted',
    message: 'The provider accepted your job request.',
    link: `/jobs/${jobId}`,
    email: true, // FR-8.2 hiring
  });
  return getJob(jobId, providerId);
}

// PATCH ... { action: 'decline' } by the chosen provider. The job stays Open (D-39).
async function decline(providerId, jobId) {
  const job = await JobRequest.findOneAndUpdate(
    { _id: jobId, status: JOB_STATUS.OPEN, directProviderId: providerId },
    {
      $unset: { directProviderId: 1, directRequestedAt: 1 },
      $push: { statusHistory: historyEntry(JOB_STATUS.OPEN, providerId, 'Direct request declined') },
    },
    { new: true }
  );
  if (!job) throw ApiError.conflict('This request is no longer waiting for you.');

  await notify([job.customerId], {
    type: NOTIFICATION_TYPE.DIRECT_DECLINED,
    title: 'Request declined',
    message: 'The provider declined your job request. Choose another provider or make the job public.',
    link: `/jobs/${jobId}`,
  });
  return { declined: true };
}

// PATCH ... { action: 'makePublic' } by the customer (D-39): matching providers are
// told about the job and can send offers.
async function makePublic(customerId, jobId) {
  const job = await JobRequest.findOneAndUpdate(
    {
      _id: jobId, customerId, status: JOB_STATUS.OPEN, visibility: JOB_VISIBILITY.DIRECT,
      directProviderId: { $exists: false },
    },
    { $set: { visibility: JOB_VISIBILITY.PUBLIC } },
    { new: true }
  );
  if (!job) {
    const exists = await JobRequest.exists({ _id: jobId, customerId });
    if (!exists) throw ApiError.notFound('Job not found.');
    throw ApiError.conflict('Only an open direct job with no request waiting can be made public.');
  }
  await notifyMatchingProviders(job);
  return getJob(jobId, customerId);
}

export function answerDirectRequest(user, jobId, action) {
  if (action === 'makePublic') {
    if (user.role !== ROLES.USER) throw ApiError.forbidden();
    return makePublic(user.id, jobId);
  }
  if (user.role !== ROLES.PROVIDER) throw ApiError.forbidden();
  return action === 'accept' ? accept(user.id, jobId) : decline(user.id, jobId);
}
