// Offers and hiring (FR-3.2, FR-3.3, FR-3.4, BR-1, BR-7, Figure 4.5).
import { JobRequest, Offer, ProviderProfile, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { distanceKm } from '../../utils/geo.js';
import { publicUrl } from '../../utils/fileStorage.js';
import {
  ACCOUNT_STATUS, JOB_STATUS, JOB_VISIBILITY, NOTIFICATION_TYPE, OFFER_STATUS, VERIFICATION_STATUS,
} from '../../constants/enums.js';
import { isJobOwner } from '../../policies/jobPolicy.js';
import { moveJob, countAcceptedJob } from './jobRules.js';
import { offerView, getJob } from './jobs.service.js';
import { notify } from '../notifications/notifications.service.js';

// POST /api/jobs/:id/offers: send an offer, or edit it while the job is still Open
// (BR-7: one offer per provider per job, editable until any offer is accepted).
export async function sendOrEditOffer(providerId, jobId, { price, estimatedTime, message }) {
  const job = await JobRequest.findById(jobId).lean();
  if (!job) throw ApiError.notFound('Job not found.');
  if (job.status !== JOB_STATUS.OPEN || job.visibility !== JOB_VISIBILITY.PUBLIC || job.isHidden) {
    throw ApiError.conflict('This job is no longer taking offers.');
  }

  // BR-1: only verified providers send offers. The job must also be one of their
  // services and inside their service radius (the same rule as the matching list).
  const profile = await ProviderProfile.findOne({ userId: providerId })
    .select('categoryIds serviceLocation serviceRadiusKm verification.status').lean();
  if (profile?.verification?.status !== VERIFICATION_STATUS.VERIFIED) {
    throw ApiError.forbidden('Only verified providers can send offers. Upload your CNIC from My profile.');
  }
  const offersService = profile.categoryIds.some((id) => String(id) === String(job.categoryId));
  const distance = distanceKm(profile.serviceLocation, job.location);
  if (!offersService || distance == null || distance > profile.serviceRadiusKm) {
    throw ApiError.forbidden('This job is outside your services or service area.');
  }

  const existing = await Offer.findOne({ jobId, providerId });
  if (existing && existing.status !== OFFER_STATUS.PENDING) {
    throw ApiError.conflict('This offer can no longer be changed.');
  }
  const offer = existing ?? new Offer({ jobId, providerId });
  Object.assign(offer, { price, estimatedTime, message: message || undefined });
  try {
    await offer.save();
  } catch (err) {
    // Two offers sent at the same moment: the unique index keeps only one (BR-7).
    if (err.code === 11000) throw ApiError.conflict('You have already sent an offer on this job.');
    throw err;
  }

  if (!existing) {
    await notify([job.customerId], {
      type: NOTIFICATION_TYPE.OFFER_RECEIVED,
      title: 'New offer',
      message: `New offer of Rs ${price} on your job.`,
      link: `/jobs/${job._id}`,
    });
  }
  return { offer: offerView(offer), created: !existing };
}

// GET /api/jobs/:id/offers. The job owner sees every offer with what is needed to
// compare them: price, time, rating, distance (FR-3.3). A provider sees only their own.
export async function listOffers(viewerId, jobId) {
  const job = await JobRequest.findById(jobId).lean();
  if (!job) throw ApiError.notFound('Job not found.');

  if (!isJobOwner(job, viewerId)) {
    const mine = await Offer.findOne({ jobId, providerId: viewerId }).lean();
    if (!mine) throw ApiError.notFound('Job not found.');
    return { offers: [offerView(mine)] };
  }

  const offers = await Offer.find({ jobId }).sort({ createdAt: 1 }).lean();
  const providerIds = offers.map((o) => o.providerId);
  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: providerIds } }).select('name area').lean(),
    ProviderProfile.find({ userId: { $in: providerIds } })
      .select('userId serviceLocation profilePhoto ratingAvg ratingCount acceptedJobs completedJobs verification.status').lean(),
  ]);
  const userOf = new Map(users.map((u) => [String(u._id), u]));
  const profileOf = new Map(profiles.map((p) => [String(p.userId), p]));

  return {
    offers: offers.map((o) => {
      const user = userOf.get(String(o.providerId));
      const p = profileOf.get(String(o.providerId));
      return {
        ...offerView(o),
        provider: {
          profileId: p ? String(p._id) : null,
          name: user?.name ?? '',
          area: user?.area ?? '',
          profilePhoto: publicUrl(p?.profilePhoto),
          ratingAvg: p?.ratingAvg ?? 0,
          ratingCount: p?.ratingCount ?? 0,
          completedJobs: p?.completedJobs ?? 0,
          reliability: p?.acceptedJobs ? Math.round((p.completedJobs / p.acceptedJobs) * 100) / 100 : null, // BR-4
          verified: p?.verification?.status === VERIFICATION_STATUS.VERIFIED,
          distanceKm: distanceKm(p?.serviceLocation, job.location),
        },
      };
    }),
  };
}

// Closes every other offer on a job and tells those providers (UC-08 step 4).
export async function rejectOtherOffers(jobId, keepOfferId) {
  const others = await Offer.find({ jobId, status: OFFER_STATUS.PENDING, _id: { $ne: keepOfferId } })
    .select('providerId').lean();
  if (others.length === 0) return;
  await Offer.updateMany({ _id: { $in: others.map((o) => o._id) } }, { $set: { status: OFFER_STATUS.REJECTED } });
  await notify(others.map((o) => o.providerId), {
    type: NOTIFICATION_TYPE.OFFER_REJECTED,
    title: 'Job closed',
    message: 'The customer chose another offer, or the job was closed.',
    link: `/provider/jobs/${jobId}`,
  });
}

// PATCH /api/offers/:id/accept (FR-3.4). The job owner hires the provider of one
// pending offer. The job moves Open -> Assigned in a single conditional update, so
// if two offers are accepted at the same moment only the first one wins.
export async function acceptOffer(customerId, offerId) {
  const offer = await Offer.findById(offerId).lean();
  if (!offer) throw ApiError.notFound('Offer not found.');
  const job = await JobRequest.findById(offer.jobId).select('customerId').lean();
  if (!job || !isJobOwner(job, customerId)) throw ApiError.notFound('Offer not found.');
  if (offer.status !== OFFER_STATUS.PENDING) throw ApiError.conflict('This offer can no longer be accepted.');

  const provider = await User.findById(offer.providerId).select('status').lean();
  if (provider?.status !== ACCOUNT_STATUS.ACTIVE) throw ApiError.conflict('This provider is no longer available.');

  const assigned = await moveJob(offer.jobId, {
    from: JOB_STATUS.OPEN,
    to: JOB_STATUS.ASSIGNED,
    by: customerId,
    reason: 'Offer accepted',
    extra: { customerId },
    set: { assignedProviderId: offer.providerId, acceptedOfferId: offer._id },
  });
  if (!assigned) throw ApiError.conflict('This job is no longer open.');

  await Offer.updateOne({ _id: offer._id }, { $set: { status: OFFER_STATUS.ACCEPTED } });
  await rejectOtherOffers(offer.jobId, offer._id);
  await countAcceptedJob(offer.providerId); // BR-4, D-44
  await notify([offer.providerId], {
    type: NOTIFICATION_TYPE.OFFER_ACCEPTED,
    title: 'You are hired',
    message: `Your offer of Rs ${offer.price} was accepted.`,
    link: `/provider/jobs/${offer.jobId}`,
    email: true, // FR-8.2 hiring
  });
  return getJob(offer.jobId, customerId);
}
